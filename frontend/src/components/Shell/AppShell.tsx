import { ReactNode } from "react";
import { useSessionState } from "../../hooks/useSessionState";
import type { WorkspaceView } from "../../types/workspace";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import "./styles/AppShell.css";

interface AppShellProps {
  active: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  onLogout: () => void;
  children: ReactNode;
}

/** The chrome around every screen behind the login: left navigation, top bar
 * and the one ruled canvas the screen renders into. Knows nothing about what
 * the screen inside it shows. */
export default function AppShell({ active, onNavigate, onLogout, children }: AppShellProps) {
  const [navOpen, setNavOpen] = useSessionState("queue-agent:navOpen", true);

  return (
    <div className="app-shell" data-nav-open={navOpen}>
      <Sidebar active={active} onNavigate={onNavigate} navOpen={navOpen} onToggleNav={() => setNavOpen((open) => !open)} />
      <div className="app-shell-main">
        <Topbar onLogout={onLogout} />
        <main className="app-canvas">{children}</main>
      </div>
    </div>
  );
}
