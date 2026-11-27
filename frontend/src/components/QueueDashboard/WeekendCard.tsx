import { useState } from "react";
import type { WeekendMonth, WeekendPriority, WeekendSummary } from "../../types/dashboard";
import { formatMonth } from "../../utils/dates";
import Icon from "../Shell/Icon";
import { pct } from "../../utils/format";
import Doughnut, { type DoughnutSlice } from "./Doughnut";

const PRIORITIES: { key: WeekendPriority; label: string; fill: string; ink: string }[] = [
  { key: "p1", label: "P1", fill: "var(--prio-p1)", ink: "var(--prio-p1-ink)" },
  { key: "p2", label: "P2", fill: "var(--prio-p2)", ink: "var(--prio-p2-ink)" },
];

/** At most this many month rows; older months fold into one "Earlier" row. */
const MAX_ROWS = 12;

function foldMonths(rows: WeekendMonth[]): (WeekendMonth & { label: string })[] {
  const labelled = rows.map((r) => ({ ...r, label: formatMonth(r.month) }));
  if (labelled.length <= MAX_ROWS) return labelled;
  const older = labelled.slice(0, labelled.length - (MAX_ROWS - 1));
  return [
    {
      month: "earlier",
      label: `Earlier (${formatMonth(older[0].month, true)}–${formatMonth(older[older.length - 1].month)})`,
      p1: older.reduce((s, r) => s + r.p1, 0),
      p2: older.reduce((s, r) => s + r.p2, 0),
    },
    ...labelled.slice(labelled.length - (MAX_ROWS - 1)),
  ];
}

interface WeekendCardProps {
  data: WeekendSummary | undefined;
  callOuts: number;
  loading: boolean;
}

/** P1/P2 incidents opened on a weekend: the P1 vs P2 split as a doughnut,
 * then each month's P1, P2 and total. */
export default function WeekendCard({ data, callOuts, loading }: WeekendCardProps) {
  const [active, setActive] = useState<string | null>(null);
  const total = data ? data.p1 + data.p2 : 0;
  const slices: DoughnutSlice[] = data ? PRIORITIES.map((p) => ({ key: p.key, label: p.label, value: data[p.key], fill: p.fill, ink: p.ink })) : [];

  return (
    <section className="metric-card weekend-card" aria-labelledby="weekend-title">
      <header className="metric-head">
        <span className="metric-icon"><Icon name="calendar" size="sm" /></span>
        <div className="stack">
          <h2 className="panel-title" id="weekend-title">P1/P2 tickets on weekends</h2>
          <p className="caption-text">Priority 1 and 2 incidents opened on a Saturday or Sunday</p>
        </div>
      </header>

      {loading && !data ? (
        <div className="stack-12 weekend-body" role="status" aria-label="Loading weekend tickets">
          <div className="metric-ring-skeleton" />
          <span className="skeleton" style={{ width: "80%" }} />
        </div>
      ) : data ? (
        <div className="stack-16 weekend-body" data-loading={loading}>
          <Doughnut slices={slices} unit="tickets" active={active} onActive={setActive} label="Weekend P1/P2 tickets" />

          <ul className="weekend-legend">
            {PRIORITIES.map((p) => (
              <li key={p.key}>
                <button
                  type="button"
                  className="weekend-legend-row"
                  data-active={active === p.key}
                  onMouseEnter={() => setActive(p.key)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(p.key)}
                  onBlur={() => setActive(null)}
                >
                  <span className="outcome-swatch" style={{ background: p.fill }} />
                  <span className="strong-text">{p.label}</span>
                  <span className="weekend-legend-count">{data[p.key].toLocaleString()}</span>
                  <span className="caption-text">{pct(data[p.key], total)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="caption-text weekend-context">
            {callOuts ? Math.round((total / callOuts) * 100) : 0}% of {callOuts.toLocaleString()} call-outs in range
          </p>

          <div className="weekend-months" role="table" aria-label="Weekend P1/P2 tickets by month">
            <div className="weekend-month-row weekend-month-head caption-text" role="row">
              <span role="columnheader">Month</span>
              <span role="columnheader" className="align-right">P1</span>
              <span role="columnheader" className="align-right">P2</span>
              <span role="columnheader" className="align-right">Total</span>
            </div>
            {foldMonths(data.by_month).map((m) => (
              <div key={m.month} className="weekend-month-row" role="row">
                <span role="cell" className="truncate">{m.label}</span>
                <span role="cell" className="align-right">{m.p1}</span>
                <span role="cell" className="align-right">{m.p2}</span>
                <span role="cell" className="align-right strong-text">{m.p1 + m.p2}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
