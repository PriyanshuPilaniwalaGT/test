import { useTheme } from "../../hooks/useTheme";
import Icon from "./Icon";
import "./styles/ThemeToggle.css";

/** Light/dark switch rendered in the topbar (see Topbar.tsx). The login screen
 * does not render this component and has no theme toggle of its own. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button className="theme-toggle" type="button" role="switch" aria-checked={isDark} aria-label="Dark mode" onClick={toggleTheme}>
      <span className="theme-toggle-track">
        <Icon name={isDark ? "sun" : "moon"} size="sm" />
      </span>
    </button>
  );
}
