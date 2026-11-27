import { useEffect, useRef } from "react";

/**
 * The login backdrop: a quiet field of people (dots) and, every so often, a
 * call-out cascading through it — an incident appears, a call travels to the
 * nearest person, their dot rings, and either they accept (teal) or the call
 * moves on to the next person up the hierarchy. Purely decorative; with
 * reduced motion it draws the still field once.
 */

const LILAC = "214,200,245";
const TEAL = "124,207,215";
const WHITE = "255,255,255";

const CELL = 96; // one person per jittered grid cell, at most
const REACH = 300; // a call only travels to someone within this distance
const MAX_CASCADES = 4;
const MAX_LEVELS = 4;

// Seconds per stage of one hop.
const TRAVEL = 0.6;
const RING = 1.15;
const RESOLVE = 0.35;
const HOLD = 1.4;
const FADE = 1.0;

type Outcome = "accepted" | "missed";

interface Person {
  x: number;
  y: number;
  phase: number;
  busy: boolean;
  /** 0..1 — how lit the dot is from its last call, decays back to idle. */
  glow: number;
  tint: string;
}

interface Hop {
  from: Person;
  to: Person;
  outcome: Outcome;
}

interface Cascade {
  origin: Person;
  hops: Hop[];
  /** Index of the hop in progress; hops.length once all have played. */
  step: number;
  stage: "travel" | "ring" | "resolve" | "hold" | "fade";
  t: number;
  alpha: number;
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function distance(a: Person, b: Person): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export default function LoginBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let people: Person[] = [];
    let cascades: Cascade[] = [];
    let nextCascade = 0.4;
    let clock = 0;
    let last = 0;
    let raf = 0;

    function layout() {
      people = [];
      for (let y = CELL / 2; y < height + CELL / 2; y += CELL) {
        for (let x = CELL / 2; x < width + CELL / 2; x += CELL) {
          if (Math.random() < 0.42) continue;
          people.push({
            x: x + between(-CELL * 0.38, CELL * 0.38),
            y: y + between(-CELL * 0.38, CELL * 0.38),
            phase: between(0, Math.PI * 2),
            busy: false,
            glow: 0,
            tint: LILAC,
          });
        }
      }
    }

    /** An incident at a free person, then up to four calls, each to the
     * nearest free person not yet called — stopping at the first accept. */
    function startCascade(): Cascade | null {
      const free = people.filter((p) => !p.busy);
      if (free.length < 6) return null;
      const origin = free[Math.floor(Math.random() * free.length)];
      origin.busy = true;
      const hops: Hop[] = [];
      let from = origin;
      for (let level = 1; level <= MAX_LEVELS; level++) {
        const options = people
          .filter((p) => !p.busy && distance(p, from) < REACH && distance(p, from) > CELL * 0.5)
          .sort((a, b) => distance(a, from) - distance(b, from))
          .slice(0, 3);
        if (options.length === 0) break;
        const to = options[Math.floor(Math.random() * options.length)];
        to.busy = true;
        const accepted = Math.random() < (level === MAX_LEVELS ? 0.75 : 0.5);
        hops.push({ from, to, outcome: accepted ? "accepted" : "missed" });
        if (accepted) break;
        from = to;
      }
      if (hops.length === 0) {
        origin.busy = false;
        return null;
      }
      return { origin, hops, step: 0, stage: "travel", t: 0, alpha: 1 };
    }

    function release(c: Cascade) {
      c.origin.busy = false;
      c.hops.forEach((h) => (h.to.busy = false));
    }

    function advance(c: Cascade, dt: number) {
      c.t += dt;
      const hop = c.hops[c.step];
      switch (c.stage) {
        case "travel":
          if (c.t >= TRAVEL) [c.stage, c.t] = ["ring", 0];
          break;
        case "ring":
          if (c.t >= RING) {
            [c.stage, c.t] = ["resolve", 0];
            hop.to.glow = 1;
            hop.to.tint = hop.outcome === "accepted" ? TEAL : WHITE;
          }
          break;
        case "resolve":
          if (c.t >= RESOLVE) {
            c.step += 1;
            [c.stage, c.t] = [c.step < c.hops.length ? "travel" : "hold", 0];
          }
          break;
        case "hold":
          if (c.t >= HOLD) [c.stage, c.t] = ["fade", 0];
          break;
        case "fade":
          c.alpha = Math.max(0, 1 - c.t / FADE);
          break;
      }
    }

    function drawPeople(c: CanvasRenderingContext2D, dt: number) {
      for (const p of people) {
        p.glow = Math.max(0, p.glow - dt * 0.25);
        if (p.glow === 0) p.tint = LILAC;
        const breathe = still ? 0.3 : 0.26 + 0.12 * Math.sin(clock * 0.9 + p.phase);
        c.fillStyle = `rgba(${p.tint},${(breathe + p.glow * 0.5).toFixed(3)})`;
        c.beginPath();
        c.arc(p.x, p.y, 1.6 + p.glow * 1.2, 0, Math.PI * 2);
        c.fill();
      }
    }

    function line(c: CanvasRenderingContext2D, a: Person, bx: number, by: number, rgba: string) {
      c.strokeStyle = rgba;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(bx, by);
      c.stroke();
    }

    function drawCascade(c: CanvasRenderingContext2D, cas: Cascade) {
      const a = cas.alpha;
      c.lineWidth = 1;

      // The incident: a small diamond with a slow pulse.
      const pulse = 0.5 + 0.5 * Math.sin(clock * 3);
      c.save();
      c.translate(cas.origin.x, cas.origin.y);
      c.rotate(Math.PI / 4);
      c.shadowColor = `rgba(${WHITE},${0.7 * a})`;
      c.shadowBlur = 10 + pulse * 6;
      c.fillStyle = `rgba(${WHITE},${0.85 * a})`;
      c.fillRect(-3.5, -3.5, 7, 7);
      c.restore();

      cas.hops.forEach((hop, i) => {
        const done = i < cas.step;
        const current = i === cas.step && cas.stage !== "hold" && cas.stage !== "fade";
        if (!done && !current) return;
        const accepted = hop.outcome === "accepted";

        if (done) {
          // The path the call-out took, the accepting leg brightest.
          line(c, hop.from, hop.to.x, hop.to.y, accepted ? `rgba(${TEAL},${0.55 * a})` : `rgba(${LILAC},${0.2 * a})`);
          if (accepted) {
            c.shadowColor = `rgba(${TEAL},${0.9 * a})`;
            c.shadowBlur = 14;
            c.fillStyle = `rgba(${TEAL},${a})`;
            c.beginPath();
            c.arc(hop.to.x, hop.to.y, 4.2, 0, Math.PI * 2);
            c.fill();
            c.shadowBlur = 0;
            // One slow ring that keeps going while the cascade holds.
            const r = 6 + ((clock * 14) % 22);
            c.strokeStyle = `rgba(${TEAL},${(1 - (r - 6) / 22) * 0.6 * a})`;
            c.beginPath();
            c.arc(hop.to.x, hop.to.y, r, 0, Math.PI * 2);
            c.stroke();
          } else {
            // Unanswered: a hollow, dimmed ring where the call went unpicked.
            c.strokeStyle = `rgba(${WHITE},${0.35 * a})`;
            c.beginPath();
            c.arc(hop.to.x, hop.to.y, 3.6, 0, Math.PI * 2);
            c.stroke();
          }
          return;
        }

        // Current hop.
        if (cas.stage === "travel") {
          const k = 1 - Math.pow(1 - cas.t / TRAVEL, 3);
          const hx = hop.from.x + (hop.to.x - hop.from.x) * k;
          const hy = hop.from.y + (hop.to.y - hop.from.y) * k;
          const g = c.createLinearGradient(hop.from.x, hop.from.y, hx, hy);
          g.addColorStop(0, `rgba(${LILAC},0)`);
          g.addColorStop(1, `rgba(${LILAC},${0.6 * a})`);
          c.strokeStyle = g;
          c.beginPath();
          c.moveTo(hop.from.x, hop.from.y);
          c.lineTo(hx, hy);
          c.stroke();
          c.shadowColor = `rgba(${LILAC},0.8)`;
          c.shadowBlur = 8;
          c.fillStyle = `rgba(${WHITE},${0.9 * a})`;
          c.beginPath();
          c.arc(hx, hy, 1.8, 0, Math.PI * 2);
          c.fill();
          c.shadowBlur = 0;
        } else {
          line(c, hop.from, hop.to.x, hop.to.y, `rgba(${LILAC},${0.3 * a})`);
          // Ringing: three staggered rings spreading out from the callee.
          if (cas.stage === "ring") {
            for (let k = 0; k < 3; k++) {
              const p = (cas.t / RING + k / 3) % 1;
              c.strokeStyle = `rgba(${LILAC},${(1 - p) * 0.55 * a})`;
              c.beginPath();
              c.arc(hop.to.x, hop.to.y, 4 + p * 20, 0, Math.PI * 2);
              c.stroke();
            }
          }
          c.fillStyle = `rgba(${accepted && cas.stage === "resolve" ? TEAL : LILAC},${0.9 * a})`;
          c.beginPath();
          c.arc(hop.to.x, hop.to.y, 3, 0, Math.PI * 2);
          c.fill();
        }
      });
    }

    function resize() {
      const box = canvas!.parentElement!.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      cascades = [];
      layout();
      if (still) {
        ctx!.clearRect(0, 0, width, height);
        drawPeople(ctx!, 0);
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      clock += dt;
      const c = ctx!;
      c.clearRect(0, 0, width, height);

      nextCascade -= dt;
      if (nextCascade <= 0 && cascades.length < MAX_CASCADES) {
        const cas = startCascade();
        if (cas) cascades.push(cas);
        nextCascade = between(0.9, 1.8);
      }

      drawPeople(c, dt);
      cascades = cascades.filter((cas) => {
        advance(cas, dt);
        if (cas.stage === "fade" && cas.alpha === 0) {
          release(cas);
          return false;
        }
        drawCascade(c, cas);
        return true;
      });
    }

    window.addEventListener("resize", resize);
    resize();
    if (!still) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas className="login-network" ref={canvasRef} aria-hidden="true" />;
}
