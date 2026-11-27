import type { PublicClientApplication } from "@azure/msal-browser";

/**
 * Microsoft Entra ID sign-in (VITE_AUTH_MODE=entra). Loaded on demand from
 * auth.ts, so demo builds never download MSAL. The Entra app registration
 * needs a "Single-page application" platform with
 * <origin>/redirect.html as a redirect URI (see public/redirect.html).
 */

const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID ?? "";
const tenantId = import.meta.env.VITE_ENTRA_TENANT_ID ?? "";

let instance: Promise<PublicClientApplication> | null = null;

function getMsal(): Promise<PublicClientApplication> {
  if (!clientId || !tenantId) {
    return Promise.reject(new Error("Entra ID sign-in is not configured (VITE_ENTRA_CLIENT_ID / VITE_ENTRA_TENANT_ID)."));
  }
  instance ??= (async () => {
    const { PublicClientApplication } = await import("@azure/msal-browser");
    const pca = new PublicClientApplication({
      auth: {
        clientId,
        authority: `https://login.microsoftonline.com/${tenantId}`,
        redirectUri: import.meta.env.VITE_ENTRA_REDIRECT_URI || `${window.location.origin}/redirect.html`,
      },
      cache: { cacheLocation: "sessionStorage" },
    });
    await pca.initialize();
    return pca;
  })();
  return instance;
}

/** Opens the Microsoft sign-in popup and returns the ID token for the backend to verify. */
export async function acquireEntraIdToken(): Promise<string> {
  const pca = await getMsal();
  const result = await pca.loginPopup({ scopes: ["openid", "profile", "email"], prompt: "select_account" });
  if (!result.idToken) throw new Error("Microsoft sign-in returned no ID token.");
  return result.idToken;
}
