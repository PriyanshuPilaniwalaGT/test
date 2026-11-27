import { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Eases a displayed integer from its previous value to `target` whenever
 * `target` changes, instead of snapping straight to it — used on the
 * operations summary tiles (see OperationsSummary.tsx) so a queue refresh reads as a live counter ticking
 * up/down rather than a static number replacing itself.
 *
 * The very first render shows the real value immediately (no animating in
 * from 0 on mount), and `prefers-reduced-motion: reduce` skips the tween
 * entirely for the same reason.
 */
export function useCountUp(target: number, duration = 600): number {
  const [display, setDisplay] = useState(target);
  // The value currently on screen — a new target eases on from *here*, so a
  // change landing mid-tween continues smoothly instead of jumping back to
  // the previous tween's starting value.
  const shownRef = useRef(target);
  const mountedRef = useRef(false);

  useEffect(() => {
    const show = (value: number) => {
      shownRef.current = value;
      setDisplay(value);
    };

    if (!mountedRef.current) {
      mountedRef.current = true;
      show(target);
      return;
    }
    const from = shownRef.current;
    if (from === target || prefersReducedMotion()) {
      show(target);
      return;
    }

    let raf = 0;
    const start = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic — fast start, settles gently
      show(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}
