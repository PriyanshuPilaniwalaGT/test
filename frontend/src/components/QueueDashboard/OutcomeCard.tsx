import { useState } from "react";
import { OUTCOMES, type Outcome, type OutcomeMonth, type OutcomeSummary } from "../../types/dashboard";
import { formatMonth } from "../../utils/dates";
import Icon, { type IconName } from "../Shell/Icon";
import { pct } from "../../utils/format";
import Doughnut from "./Doughnut";

/** Colour, icon and words per outcome. Colours are CSS variables (see
 * QueueDashboard.css) so light and dark each get their own checked shade;
 * the icon and label always travel with the colour, never colour alone. */
const OUTCOME_META: Record<Outcome, { label: string; detail: string; icon: IconName; fill: string; ink: string }> = {
  ack_level1: { label: "Acknowledged at L1", detail: "Accepted by the primary engineer on the first call", icon: "ok", fill: "var(--outcome-ack)", ink: "var(--outcome-ink-ack)" },
  escalated: { label: "Escalated", detail: "Accepted further up the hierarchy (L2–L4)", icon: "escalate", fill: "var(--outcome-esc)", ink: "var(--outcome-ink-esc)" },
  not_answered: { label: "Not answered", detail: "Nobody in the hierarchy accepted", icon: "warning", fill: "var(--outcome-none)", ink: "var(--outcome-ink-none)" },
};

const MAX_GROUPS = 12;
/** Past this many months the per-bar numbers get too crowded; hover still shows them. */
const BAR_LABEL_MAX_GROUPS = 8;

function foldMonths(rows: OutcomeMonth[]): (OutcomeMonth & { label: string; title: string })[] {
  const labelled = rows.map((r) => ({ ...r, label: formatMonth(r.month, true), title: formatMonth(r.month) }));
  if (labelled.length <= MAX_GROUPS) return labelled;
  const older = labelled.slice(0, labelled.length - (MAX_GROUPS - 1));
  const sum = (k: Outcome) => older.reduce((s, r) => s + r[k], 0);
  return [
    { month: "earlier", label: "Earlier", title: `${older[0].title} – ${older[older.length - 1].title}`, ack_level1: sum("ack_level1"), escalated: sum("escalated"), not_answered: sum("not_answered") },
    ...labelled.slice(labelled.length - (MAX_GROUPS - 1)),
  ];
}

/** One group of three bars per month — first-call acks, escalations,
 * unanswered — on a shared scale, with the month's total underneath. */
function MonthlyBars({ rows, active, onActive }: { rows: OutcomeMonth[]; active: Outcome | null; onActive: (o: Outcome | null) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const groups = foldMonths(rows);
  const max = Math.max(1, ...groups.flatMap((g) => OUTCOMES.map((o) => g[o])));
  const showValues = groups.length <= BAR_LABEL_MAX_GROUPS;
  const focus = groups.find((g) => g.month === hover);

  return (
    <div className="outcome-trend">
      <div className="cluster-wrap outcome-trend-head">
        <h3 className="panel-title">By month</h3>
        <span className="cluster-wrap push-end outcome-trend-legend caption-text">
          {OUTCOMES.map((o) => (
            <span key={o} className="cluster">
              <span className="outcome-swatch" style={{ background: OUTCOME_META[o].fill }} />
              {OUTCOME_META[o].label}
            </span>
          ))}
        </span>
      </div>

      <div className="grouped-bars" style={{ ["--groups" as string]: groups.length }} onMouseLeave={() => setHover(null)}>
        {groups.map((g) => {
          const total = OUTCOMES.reduce((s, o) => s + g[o], 0);
          return (
            <div key={g.month} className="bar-group" data-hover={hover === g.month} onMouseEnter={() => setHover(g.month)}>
              <div className="bar-group-plot">
                {OUTCOMES.map((o) => (
                  <span
                    key={o}
                    className="bar-col"
                    data-dim={active !== null && active !== o}
                    onMouseEnter={() => onActive(o)}
                    onMouseLeave={() => onActive(null)}
                  >
                    {showValues && <span className="bar-value">{g[o]}</span>}
                    <i className="bar" style={{ height: `${(g[o] / max) * 100}%`, background: OUTCOME_META[o].fill }} />
                  </span>
                ))}
              </div>
              <span className="caption-text bar-group-month">{g.label}</span>
              <span className="bar-group-total">
                <span className="strong-text">{total.toLocaleString()}</span>
                <span className="caption-text"> total</span>
              </span>
            </div>
          );
        })}
        {focus && (
          <div className="outcome-tooltip" role="status">
            <div className="caption-text strong-text">{focus.title}</div>
            {OUTCOMES.map((o) => (
              <div key={o} className="outcome-tooltip-row">
                <span className="outcome-swatch" style={{ background: OUTCOME_META[o].fill }} />
                <span>{OUTCOME_META[o].label}</span>
                <span className="strong-text align-right">{focus[o]}</span>
              </div>
            ))}
            <div className="outcome-tooltip-row outcome-tooltip-total">
              <span />
              <span>Total call-outs</span>
              <span className="strong-text align-right">{OUTCOMES.reduce((s, o) => s + focus[o], 0)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface OutcomeCardProps {
  data: OutcomeSummary | undefined;
  loading: boolean;
}

/** Every call-out lands in exactly one outcome — first-call acknowledgement
 * (green), escalated and accepted higher up (amber), or not answered by
 * anyone (red). Doughnut for the split, grouped bars for the months. */
export default function OutcomeCard({ data, loading }: OutcomeCardProps) {
  const [active, setActive] = useState<Outcome | null>(null);
  const callOuts = data ? data.ack_level1 + data.escalated + data.not_answered : 0;

  return (
    <section className="metric-card outcome-card" aria-labelledby="outcome-title">
      <header className="metric-head">
        <span className="metric-icon"><Icon name="phone" size="sm" /></span>
        <div className="stack">
          <h2 className="panel-title" id="outcome-title">Call-out outcomes</h2>
          <p className="caption-text">How each call-out ended: accepted on the first call, escalated up the hierarchy, or not answered</p>
        </div>
      </header>

      {loading && !data ? (
        <div className="outcome-body" role="status" aria-label="Loading call-out outcomes">
          <div className="metric-ring-skeleton" />
          <div className="stack-8 outcome-legend">{[0, 1, 2].map((i) => <span key={i} className="skeleton" style={{ width: `${85 - i * 15}%` }} />)}</div>
        </div>
      ) : data ? (
        <div className="outcome-body" data-loading={loading}>
          <Doughnut
            slices={OUTCOMES.map((o) => ({ key: o, label: OUTCOME_META[o].label, value: data[o], fill: OUTCOME_META[o].fill, ink: OUTCOME_META[o].ink }))}
            unit="call-outs"
            active={active}
            onActive={(k) => setActive(k as Outcome | null)}
            label="Call-out outcomes"
          />

          <div className="stack-12 outcome-legend">
            <ul className="stack-4">
              {OUTCOMES.map((o) => (
                <li key={o}>
                  <button
                    type="button"
                    className="outcome-legend-row"
                    data-active={active === o}
                    onMouseEnter={() => setActive(o)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(o)}
                    onBlur={() => setActive(null)}
                    title={OUTCOME_META[o].detail}
                  >
                    <span className="outcome-swatch" style={{ background: OUTCOME_META[o].fill }} />
                    <Icon name={OUTCOME_META[o].icon} size="sm" className="secondary-text" />
                    <span className="stack outcome-legend-text">
                      <span className="strong-text">{OUTCOME_META[o].label}</span>
                      <span className="caption-text">{OUTCOME_META[o].detail}</span>
                    </span>
                    <span className="outcome-legend-count">{data[o].toLocaleString()}</span>
                    <span className="caption-text align-right">{pct(data[o], callOuts)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <dl className="outcome-stats">
              <div><dt className="caption-text">Calls placed</dt><dd className="strong-text">{data.calls_placed.toLocaleString()}</dd></div>
              <div><dt className="caption-text">Calls unanswered</dt><dd className="strong-text">{data.calls_unanswered.toLocaleString()}</dd></div>
              <div><dt className="caption-text">Calls per call-out</dt><dd className="strong-text">{callOuts ? (data.calls_placed / callOuts).toFixed(1) : "0"}</dd></div>
            </dl>
          </div>

          <MonthlyBars rows={data.by_month} active={active} onActive={setActive} />
        </div>
      ) : null}
    </section>
  );
}
