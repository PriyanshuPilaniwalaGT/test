import { useState } from "react";
import { getSignedInEmail } from "../../utils/auth";
import ThemeToggle from "./ThemeToggle";
import "./styles/Topbar.css";

interface TopbarProps {
  onLogout: () => void;
}

function initials(email: string | null): string {
  if (!email) return "?";
  const parts = email.split("@")[0].split(/[._-]/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** The top bar shown above every screen behind the login — product name,
 * theme switch and the signed-in analyst's menu. Rendered once by AppShell. */
export default function Topbar({ onLogout }: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const email = getSignedInEmail();

  return (
    <header className="topbar">
      <span className="topbar-crumb">FusionAI Hub · Queue management agent</span>

      <span className="push-end" />
      <ThemeToggle />

      <div className="menu-anchor" onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}>
        {menuOpen && <button type="button" className="menu-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
        <button
          type="button"
          className="topbar-avatar"
          aria-label={email ? `Signed in as ${email}` : "Signed-in analyst"}
          aria-haspopup="true"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {initials(email)}
        </button>
        {menuOpen && (
          <div className="popup-menu topbar-menu" role="menu" aria-label="Account">
            {email && <div className="topbar-menu-email caption-text truncate" title={email}>{email}</div>}
            <button type="button" role="menuitem" onClick={onLogout}>Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}
