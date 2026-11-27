import { useEffect } from "react";
import IncidentsScreen from "./components/Incidents/IncidentsScreen";
import LoginScreen from "./components/Login/LoginScreen";
import QueueDashboardScreen from "./components/QueueDashboard/QueueDashboardScreen";
import AppShell from "./components/Shell/AppShell";
import ThemeProvider from "./components/Shell/ThemeProvider";
import { isQueueDashboardEnabled } from "./features/flags";
import { useSessionState } from "./hooks/useSessionState";
import type { WorkspaceView } from "./types/workspace";
import { clearAuthToken, getAuthToken, revokeAuthToken, UNAUTHORIZED_EVENT } from "./utils/auth";

/** Everything behind the login. Its own component so the state it holds is
 * discarded on logout. */
function Workspace({ onLogout }: { onLogout: () => void }) {
  const [view, setView] = useSessionState<WorkspaceView>("queue-agent:view", "queue-dashboard");

  return (
    // The shell is rendered once here rather than inside the screen — the
    // feature flag only controls whether the dashboard content is mounted
    // below, never the shared chrome around it.
    <AppShell active={view} onNavigate={setView} onLogout={onLogout}>
      {isQueueDashboardEnabled && view === "queue-dashboard" && <QueueDashboardScreen onNavigate={setView} />}
      {isQueueDashboardEnabled && view === "incidents" && <IncidentsScreen />}
    </AppShell>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useSessionState("queue-agent:loggedIn", false);

  function endSession() {
    clearAuthToken();
    setLoggedIn(false);
  }

  // Analyst clicked logout: revoke the token server-side first, so a copy of
  // it stops working now rather than at expiry, then end the local session.
  async function logout() {
    await revokeAuthToken();
    endSession();
  }

  // authFetch fires this when the backend rejects the token (expired /
  // invalid / revoked) — nothing left to revoke, so just end the session.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, endSession);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, endSession);
  });

  // A stored "logged in" flag without a token (e.g. storage cleared) is not a session.
  const signedIn = loggedIn && getAuthToken() !== null;

  return (
    <ThemeProvider>
      {signedIn ? <Workspace onLogout={logout} /> : <LoginScreen onLogin={() => setLoggedIn(true)} />}
    </ThemeProvider>
  );
}
