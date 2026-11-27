/** "37%" — whole percent, "<1%" for a non-zero sliver, "0%" when there's no whole. */
export function pct(part: number, whole: number): string {
  if (!whole) return "0%";
  const p = (part / whole) * 100;
  return p > 0 && p < 1 ? "<1%" : `${Math.round(p)}%`;
}
