import agentMarkDark from "../../assets/favicon_teal.png";
import agentMarkLight from "../../assets/favicon_purple.png";
import { isQueueDashboardEnabled } from "../../features/flags";
import { useSessionState } from "../../hooks/useSessionState";
import { useTheme } from "../../hooks/useTheme";
import type { WorkspaceView } from "../../types/workspace";
import Icon from "./Icon";
import "./styles/Sidebar.css";

interface SidebarProps {
  active: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  navOpen: boolean;
  onToggleNav: () => void;
}

/**
 * The left navigation shown on every screen behind the login — one group per
 * agent (here the Queue management agent), each with its own pages. A group
 * is disabled rather than hidden when its feature flag is off, so its
 * existence stays visible even while unusable.
 */
export default function Sidebar({ active, onNavigate, navOpen, onToggleNav }: SidebarProps) {
  const [groupOpen, setGroupOpen] = useSessionState("queue-agent:agentNavOpen", true);
  const { theme } = useTheme();
  const disabled = !isQueueDashboardEnabled;
  const showPages = navOpen && groupOpen && !disabled;

  function openAgent() {
    if (disabled) return;
    if (!navOpen) onToggleNav();
    setGroupOpen(true);
    onNavigate("queue-dashboard");
  }

  return (
    <nav className="sidebar" aria-label="Primary">
      <div className="sidebar-logo" title="Approved Grant Thornton logo asset goes here">Logo</div>

      <div className="sidebar-group">
        <button
          type="button"
          className="sidebar-link"
          data-tip={disabled ? "Queue agent is currently unavailable" : "Queue agent"}
          data-ancestor={showPages}
          disabled={disabled}
          onClick={openAgent}
        >
          {/* The agent's own mark: purple on light, teal on dark. Decorative, the label names it. */}
          <img className="icon icon-lg sidebar-agent-mark" src={theme === "dark" ? agentMarkDark : agentMarkLight} alt="" />
          <span className="sidebar-label">Queue agent</span>
        </button>
        <button
          type="button"
          className="sidebar-group-toggle"
          aria-label="Show or hide Queue agent pages"
          aria-expanded={groupOpen}
          disabled={disabled}
          onClick={() => setGroupOpen((open) => !open)}
        >
          <Icon name="chevronUp" size="sm" />
        </button>
      </div>

      {showPages && (
        <div className="sidebar-tree">
          <button
            type="button"
            className="sidebar-link"
            aria-current={active === "queue-dashboard" ? "page" : undefined}
            onClick={() => onNavigate("queue-dashboard")}
          >
            <span className="truncate">Dashboard</span>
          </button>
          <button
            type="button"
            className="sidebar-link"
            aria-current={active === "incidents" ? "page" : undefined}
            onClick={() => onNavigate("incidents")}
          >
            <span className="truncate">Incidents</span>
          </button>
        </div>
      )}

      <button type="button" className="sidebar-link sidebar-collapse" onClick={onToggleNav} aria-expanded={navOpen} aria-label="Toggle navigation labels">
        <Icon name="panel" size="lg" />
        <span className="sidebar-label">Collapse</span>
      </button>
    </nav>
  );
}
