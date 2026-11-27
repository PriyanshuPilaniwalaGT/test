import type { DateRange } from "../types/dashboard";

/** Every date on this dashboard is UTC: the range inputs, the month buckets
 * and what counts as a weekend. Keeps the browser, backend and ServiceNow in
 * agreement whatever timezone the analyst is in. */

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type RangePreset = "30d" | "90d" | "6m" | "ytd" | "all" | "custom";

export type PresetKey = Exclude<RangePreset, "custom">;

/** The dashboard's quick ranges. */
export const PRESETS: { key: PresetKey; label: string }[] = [
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "6m", label: "6 months" },
  { key: "ytd", label: "Year to date" },
];

/** The Incidents page's quick ranges — "All time" first, as its default. */
export const INCIDENT_PRESETS: { key: PresetKey; label: string }[] = [{ key: "all", label: "All time" }, ...PRESETS];

/** "All time" starts here — well before the agent existed. */
const ALL_TIME_START = Date.UTC(2020, 0, 1);

const DAY_MS = 86_400_000;

/** A preset as a concrete range ending now. "6m" starts on the 1st of the
 * month five months back, so it covers six whole calendar months. */
export function presetRange(preset: PresetKey, now = Date.now()): DateRange {
  const end = new Date(now);
  let start: Date;
  switch (preset) {
    case "30d":
      start = new Date(now - 30 * DAY_MS);
      break;
    case "90d":
      start = new Date(now - 90 * DAY_MS);
      break;
    case "6m":
      start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5, 1));
      break;
    case "ytd":
      start = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
      break;
    case "all":
      start = new Date(ALL_TIME_START);
      break;
  }
  return { start: start.toISOString(), end: end.toISOString() };
}

/** ISO string → value for an <input type="datetime-local"> read as UTC. */
export function toInputValue(iso: string): string {
  return iso.slice(0, 16);
}

/** <input type="datetime-local"> value read as UTC → ISO string, or null if blank/invalid. */
export function fromInputValue(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}:00Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** "YYYY-MM" for a timestamp, UTC. */
export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Every "YYYY-MM" from the range's start month to its end month, inclusive. */
export function monthsInRange(range: DateRange): string[] {
  const start = new Date(range.start);
  const end = new Date(range.end);
  const months: string[] = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor <= end) {
    months.push(monthKey(cursor));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return months;
}

/** "2026-06" → "Jun 2026"; `short` drops the year. */
export function formatMonth(key: string, short = false): string {
  const [year, month] = key.split("-");
  const name = MONTH_NAMES[Number(month) - 1] ?? key;
  return short ? name : `${name} ${year}`;
}

/** "17 Nov 2026, 07:18 UTC". */
export function formatUtcDateTime(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${day} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

/** "1 Jun 2026" — the range readout. */
export function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function isWeekendUtc(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}
