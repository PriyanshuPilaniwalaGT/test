import { type ReactNode, useState } from "react";
import type { DateRange } from "../../types/dashboard";
import { PRESETS, fromInputValue, presetRange, toInputValue, type PresetKey, type RangePreset } from "../../utils/dates";

interface DateRangeBarProps {
  range: DateRange;
  preset: RangePreset;
  onChange: (range: DateRange, preset: RangePreset) => void;
  /** Quick ranges to offer; defaults to the dashboard's. */
  presets?: { key: PresetKey; label: string }[];
  /** Extra controls placed right after Apply (e.g. the assignment-group filter). */
  children?: ReactNode;
}

/** Start/end date-time pickers (UTC) plus quick presets. Presets apply at
 * once; typed dates wait for Apply, so half-typed values never fire a fetch.
 * The parent keys this component by the applied range, so the inputs reset
 * whenever a new range lands. */
export default function DateRangeBar({ range, preset, onChange, presets = PRESETS, children }: DateRangeBarProps) {
  const [draftStart, setDraftStart] = useState(toInputValue(range.start));
  const [draftEnd, setDraftEnd] = useState(toInputValue(range.end));

  const start = fromInputValue(draftStart);
  const end = fromInputValue(draftEnd);
  const problem = !start || !end ? "Enter both a start and an end." : start >= end ? "Start must be before end." : null;
  const dirty = draftStart !== toInputValue(range.start) || draftEnd !== toInputValue(range.end);

  function apply() {
    if (problem || !start || !end) return;
    onChange({ start, end }, "custom");
  }

  return (
    <form
      className="range-bar"
      aria-label="Date range"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <div className="segmented" role="group" aria-label="Quick ranges">
        {presets.map((p) => (
          <button key={p.key} type="button" aria-pressed={preset === p.key} onClick={() => onChange(presetRange(p.key), p.key)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="range-fields">
        <label className="range-field">
          <span className="caption-text">Start (UTC)</span>
          <span className="range-input">
            <input type="datetime-local" value={draftStart} max={draftEnd || undefined} aria-invalid={!!problem && dirty} onChange={(e) => setDraftStart(e.target.value)} />
          </span>
        </label>
        <span className="range-to caption-text" aria-hidden="true">to</span>
        <label className="range-field">
          <span className="caption-text">End (UTC)</span>
          <span className="range-input">
            <input type="datetime-local" value={draftEnd} min={draftStart || undefined} aria-invalid={!!problem && dirty} onChange={(e) => setDraftEnd(e.target.value)} />
          </span>
        </label>
        <button className="btn btn-primary range-apply" type="submit" disabled={!dirty || !!problem}>Apply</button>
        {children && <span className="range-divider" aria-hidden="true" />}
        {children}
      </div>
      {dirty && problem && <span className="range-problem" role="alert">{problem}</span>}
    </form>
  );
}
