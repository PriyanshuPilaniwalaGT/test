/**
 * Session handling for the dashboard API. Sign-in is SSO only: Microsoft
 * Entra ID through MSAL (VITE_AUTH_MODE=entra), whose ID token the backend
 * verifies and swaps for its own short-lived bearer token
 * (POST /api/v1/auth/sso). In demo mode the same button signs in a demo
 * analyst without the Entra round-trip. The token lives in sessionStorage,
 * so a refresh keeps the analyst signed in but closing the tab doesn't.
 */
import { authMode, dataSource } from "../features/flags";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_STORAGE_KEY = "queue-agent:authToken";
const DEMO_EMAIL = "demo.analyst@us.gt.com";

/** Fired on window when the backend rejects the token (expired / invalid),
 * so App can drop back to the login screen. */
export const UNAUTHORIZED_EVENT = "queue-agent:unauthorized";

export function getAuthToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string) {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // storage unavailable — the token just won't survive a refresh
  }
}

export function clearAuthToken() {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // nothing to clear
  }
}

function base64Url(value: string): string {
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The signed-in analyst's email, read from the token for display only; the
 * backend is what actually verifies the token. */
export function getSignedInEmail(): string | null {
  const payload = getAuthToken()?.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof claims?.sub === "string" ? claims.sub : null;
  } catch {
    return null;
  }
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
  } catch {
    // not JSON — keep the generic message
  }
  return `HTTP ${response.status}`;
}

async function exchange(path: string, body: unknown): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Sign-in failed: ${await readErrorDetail(response)}`);
  const { access_token } = await response.json();
  setAuthToken(access_token);
}

/** The one sign-in path the login screen offers. */
export async function signInWithSso(): Promise<void> {
  if (authMode === "entra") {
    const { acquireEntraIdToken } = await import("./msal");
    const idToken = await acquireEntraIdToken();
    await exchange("/api/v1/auth/sso", { id_token: idToken });
    return;
  }
  if (dataSource === "api") {
    // Backend issues a real token for the demo analyst; only enabled when
    // the backend runs with AUTH_DEV_LOGIN_ENABLED=true.
    await exchange("/api/v1/auth/dev-login", {});
    return;
  }
  // Mock data, no backend: an unsigned placeholder token, display-only.
  const claims = { sub: DEMO_EMAIL, exp: Math.floor(Date.now() / 1000) + 3600 };
  setAuthToken(`${base64Url('{"alg":"none"}')}.${base64Url(JSON.stringify(claims))}.`);
}

/** Revokes the current token on the backend (POST /api/v1/auth/logout), so a
 * copy of it stops working immediately instead of at expiry. Best-effort:
 * the caller clears the local token either way. */
export async function revokeAuthToken(): Promise<void> {
  const token = getAuthToken();
  if (!token || dataSource !== "api") return;
  try {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    // backend unreachable — the token still expires on its own
  }
}

/** fetch() with the bearer token attached. A 401 clears the token and
 * notifies App; the caller still gets the response and reports its error. */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(input, { ...init, headers });
  if (response.status === 401) {
    clearAuthToken();
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  return response;
}

export { readErrorDetail };
