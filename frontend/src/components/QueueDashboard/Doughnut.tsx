import { useCountUp } from "../../hooks/useCountUp";
import { pct } from "../../utils/format";

export interface DoughnutSlice {
  key: string;
  label: string;
  value: number;
  /** CSS colour for the slice, e.g. "var(--outcome-ack)". */
  fill: string;
  /** CSS colour for the % label printed on the slice. */
  ink: string;
}

const C = 100;
const OUTER = 92;
const OUTER_ACTIVE = 97;
const INNER = 62;
/** Slices narrower than this (radians) get no printed label — the legend carries them. */
const LABEL_MIN_SWEEP = 0.32;

function point(radius: number, angle: number): string {
  return `${(C + radius * Math.cos(angle)).toFixed(2)} ${(C + radius * Math.sin(angle)).toFixed(2)}`;
}

function sectorPath(start: number, end: number, outer: number): string {
  const large = end - start > Math.PI ? 1 : 0;
  return `M${point(outer, start)}A${outer} ${outer} 0 ${large} 1 ${point(outer, end)}L${point(INNER, end)}A${INNER} ${INNER} 0 ${large} 0 ${point(INNER, start)}Z`;
}

interface DoughnutProps {
  slices: DoughnutSlice[];
  /** What the centre total counts, e.g. "call-outs". */
  unit: string;
  active: string | null;
  onActive: (key: string | null) => void;
  label: string;
}

/** A part-to-whole ring: 2px surface gaps between slices, % printed on every
 * slice wide enough, the total in the centre — or the hovered slice's count. */
export default function Doughnut({ slices, unit, active, onActive, label }: DoughnutProps) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const shownTotal = useCountUp(total);
  const drawn = slices.filter((s) => s.value > 0);
  const focus = slices.find((s) => s.key === active);

  let angle = -Math.PI / 2;
  const sectors = drawn.map((s) => {
    const sweep = (s.value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    const mid = start + sweep / 2;
    const r = (INNER + OUTER) / 2;
    return { ...s, start, end: angle, sweep, lx: C + r * Math.cos(mid), ly: C + r * Math.sin(mid) };
  });

  return (
    <div className="doughnut">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${label}: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`} onMouseLeave={() => onActive(null)}>
        {drawn.length === 0 && <circle cx={C} cy={C} r={(OUTER + INNER) / 2} className="metric-ring-empty" strokeWidth={OUTER - INNER} />}
        {drawn.length === 1 && (
          <circle cx={C} cy={C} r={(OUTER + INNER) / 2} fill="none" style={{ stroke: drawn[0].fill }} strokeWidth={OUTER - INNER} onMouseEnter={() => onActive(drawn[0].key)} />
        )}
        {drawn.length > 1 &&
          sectors.map((s) => (
            <path
              key={s.key}
              className="doughnut-sector"
              style={{ fill: s.fill }}
              d={sectorPath(s.start, s.end, s.key === active ? OUTER_ACTIVE : OUTER)}
              data-dim={active !== null && active !== s.key}
              onMouseEnter={() => onActive(s.key)}
            >
              <title>{`${s.label}: ${s.value} (${pct(s.value, total)})`}</title>
            </path>
          ))}
        {drawn.length > 1 &&
          sectors
            .filter((s) => s.sweep > LABEL_MIN_SWEEP)
            .map((s) => (
              <text key={`l-${s.key}`} x={s.lx} y={s.ly} className="doughnut-label" style={{ fill: s.ink }} textAnchor="middle" dominantBaseline="central">
                {pct(s.value, total)}
              </text>
            ))}
      </svg>
      <div className="metric-centre" aria-live="polite">
        {focus ? (
          <>
            <span className="metric-centre-value">{focus.value.toLocaleString()}</span>
            <span className="caption-text">{focus.label}</span>
          </>
        ) : (
          <>
            <span className="metric-centre-value">{shownTotal.toLocaleString()}</span>
            <span className="caption-text">{unit}</span>
          </>
        )}
      </div>
    </div>
  );
}
