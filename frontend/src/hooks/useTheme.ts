import { createContext, useContext } from "react";

export type Theme = "dark" | "light";

/** Exported so ThemeProvider (see components/Shell/ThemeProvider.tsx) can supply
 * the value this hook reads. Not meant to be consumed directly anywhere
 * else — call useTheme() instead. */
export const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
