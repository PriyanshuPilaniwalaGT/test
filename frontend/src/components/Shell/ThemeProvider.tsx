import { ReactNode, useLayoutEffect, useState } from "react";
import { Theme, ThemeContext } from "../../hooks/useTheme";

const STORAGE_KEY = "queue-agent:theme";

function getInitialTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "dark" || stored === "light") return stored;
  return "light";
}

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * Wraps the whole app (see App.tsx) and supplies the theme value useTheme
 * reads. Persists the chosen theme to localStorage — deliberately, not
 * sessionStorage, since a light/dark preference is meant to survive a
 * browser restart, unlike the investigation data cleared on logout.
 */
export default function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
