import type { DashboardFilters, DashboardSummary, DateRange, EscalationLevel, FilterOptions, IncidentPage, IncidentRow, IncidentSort, Outcome, OutcomeMonth, WeekendMonth } from "../types/dashboard";
import { isWeekendUtc, monthKey, monthsInRange } from "./dates";
import { ESCALATION_LEVELS } from "./escalation";

/**
 * In-browser stand-in for the backend (VITE_DATA_SOURCE=mock), so the UI can
 * be reviewed with no API running. Generates a fixed, seeded set of incidents
 * and their IVR call attempts, then answers the same two questions the
 * backend does — with the same metric definitions as
 * backend/app/services/dashboard_service.py.
 */

type CallOutcome = "accepted" | "declined" | "no_answer";

interface MockCall {
  level: EscalationLevel;
  outcome: CallOutcome;
}

interface MockIncident extends IncidentRow {
  calls: MockCall[];
}

export const ASSIGNMENT_GROUPS = [
  "SN_AG_SOC-L1",
  "SN_AG_IAM-Operations",
  "SN_AG_Network-Security",
  "SN_AG_Cloud-Infrastructure",
  "SN_AG_AI-Security-Development",
  "SN_AG_Endpoint-Engineering",
];

const DESCRIPTIONS = [
  "Multiple failed MFA attempts for privileged account",
  "Firewall cluster failover triggered on primary data centre",
  "Suspicious outbound traffic from finance subnet",
  "Azure AD Connect sync failing for 2+ hours",
  "EDR agent offline on critical servers",
  "VPN gateway latency above threshold",
  "Phishing campaign reported by multiple users",
  "Key Vault secret nearing expiry in production",
  "Sentinel analytic rule: impossible travel sign-in",
  "SharePoint site permissions changed outside change window",
  "Ransomware indicator detected on file server",
  "Certificate expired on customer-facing load balancer",
  "Privileged role assigned without approval",
  "Defender alert: credential dumping attempt",
  "Database CPU saturation on reporting cluster",
];

/** Small, fast, seedable PRNG — the same seed always yields the same data. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Per hierarchy level: chance the member accepts, declines; the rest is no answer.
const ACCEPT_ODDS: Record<EscalationLevel, [number, number]> = { 1: [0.58, 0.14], 2: [0.55, 0.15], 3: [0.5, 0.15], 4: [0.45, 0.15] };

function pickPriority(r: number): number {
  if (r < 0.08) return 1;
  if (r < 0.3) return 2;
  if (r < 0.75) return 3;
  return 4;
}

let cache: MockIncident[] | null = null;

function incidents(): MockIncident[] {
  if (cache) return cache;
  const rand = mulberry32(20261117);
  const out: MockIncident[] = [];
  const start = Date.UTC(2026, 0, 1);
  const end = Date.now();
  let seq = 412_000;
  for (let day = start; day < end; day += 86_400_000) {
    const weekend = isWeekendUtc(new Date(day));
    const perDay = weekend ? 2 + Math.floor(rand() * 4) : 3 + Math.floor(rand() * 5);
    for (let i = 0; i < perDay; i++) {
      const opened = new Date(day + Math.floor(rand() * 86_400_000));
      if (opened.getTime() > end) continue;
      const calls: MockCall[] = [];
      let ack: EscalationLevel | null = null;
      for (const { level } of ESCALATION_LEVELS) {
        const [accept, decline] = ACCEPT_ODDS[level];
        const r = rand();
        const outcome: CallOutcome = r < accept ? "accepted" : r < accept + decline ? "declined" : "no_answer";
        calls.push({ level, outcome });
        if (outcome === "accepted") {
          ack = level;
          break;
        }
      }
      seq += 1;
      out.push({
        number: `INC${String(seq).padStart(7, "0")}`,
        short_description: DESCRIPTIONS[Math.floor(rand() * DESCRIPTIONS.length)],
        assignment_group: ASSIGNMENT_GROUPS[Math.floor(rand() * ASSIGNMENT_GROUPS.length)],
        priority: pickPriority(rand()),
        opened_at: opened.toISOString(),
        ack_level: ack,
        ack_role: ack ? ESCALATION_LEVELS[ack - 1].role : null,
        calls_needed: calls.length,
        calls,
      });
    }
  }
  // Newest first, as the incidents table lists them.
  out.sort((a, b) => b.opened_at.localeCompare(a.opened_at));
  cache = out;
  return out;
}

function matches(i: MockIncident, f: DashboardFilters): boolean {
  if (f.groups.length && !f.groups.includes(i.assignment_group)) return false;
  if (f.ackLevels.length && !f.ackLevels.includes(i.ack_level ?? "none")) return false;
  if (f.calls.length && !f.calls.includes(i.calls.length)) return false;
  return true;
}

function inRange(range: DateRange, filters: DashboardFilters): MockIncident[] {
  const start = Date.parse(range.start);
  const end = Date.parse(range.end);
  return incidents().filter((i) => {
    const t = Date.parse(i.opened_at);
    return t >= start && t <= end && matches(i, filters);
  });
}

/** Every call-out lands in exactly one outcome — shared with the backend. */
function outcomeOf(i: MockIncident): Outcome {
  if (i.ack_level === 1) return "ack_level1"; // accepted on the first call
  if (i.ack_level === null) return "not_answered"; // nobody in the hierarchy accepted
  return "escalated"; // accepted at level 2–4
}

export function mockSummary(range: DateRange, filters: DashboardFilters): DashboardSummary {
  const rows = inRange(range, filters);
  const months = monthsInRange(range);
  const weekend = new Map<string, WeekendMonth>(months.map((month) => [month, { month, p1: 0, p2: 0 }]));
  const weekendTotals = { p1: 0, p2: 0 };
  const byMonth = new Map<string, OutcomeMonth>(months.map((month) => [month, { month, ack_level1: 0, escalated: 0, not_answered: 0 }]));
  const totals: Record<Outcome, number> = { ack_level1: 0, escalated: 0, not_answered: 0 };
  let callsPlaced = 0;
  let callsUnanswered = 0;

  for (const i of rows) {
    const m = monthKey(new Date(i.opened_at));
    if (i.priority <= 2 && isWeekendUtc(new Date(i.opened_at))) {
      const key = i.priority === 1 ? "p1" : "p2";
      weekendTotals[key] += 1;
      const w = weekend.get(m);
      if (w) w[key] += 1;
    }
    const outcome = outcomeOf(i);
    totals[outcome] += 1;
    const bucket = byMonth.get(m);
    if (bucket) bucket[outcome] += 1;
    callsPlaced += i.calls.length;
    callsUnanswered += i.calls.filter((c) => c.outcome === "no_answer").length;
  }

  return {
    start: range.start,
    end: range.end,
    incidents_in_range: rows.length,
    weekend_p1_p2: { ...weekendTotals, by_month: [...weekend.values()] },
    outcomes: { ...totals, calls_placed: callsPlaced, calls_unanswered: callsUnanswered, by_month: [...byMonth.values()] },
  };
}

/** Same order as the backend: chosen column, "Not acknowledged" always last,
 * then newest first. */
function sortRows(rows: MockIncident[], sort: IncidentSort): MockIncident[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  const value = (i: MockIncident): string | number | null => {
    switch (sort.key) {
      case "opened_at":
        return i.opened_at;
      case "assignment_group":
        return i.assignment_group;
      case "ack_level":
        return i.ack_level;
      case "calls":
        return i.calls.length;
    }
  };
  return [...rows].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) {
      if (x !== y) return x === null ? 1 : -1;
    } else if (x !== y) {
      return (x < y ? -1 : 1) * dir;
    }
    return b.opened_at.localeCompare(a.opened_at);
  });
}

export function mockIncidentPage(range: DateRange, filters: DashboardFilters, page: number, pageSize: number, sort: IncidentSort): IncidentPage {
  const rows = sortRows(inRange(range, filters), sort);
  const startAt = (page - 1) * pageSize;
  const items: IncidentRow[] = rows.slice(startAt, startAt + pageSize).map((i) => ({
    number: i.number,
    short_description: i.short_description,
    assignment_group: i.assignment_group,
    priority: i.priority,
    opened_at: i.opened_at,
    ack_level: i.ack_level,
    ack_role: i.ack_role,
    calls_needed: i.calls_needed,
  }));
  return { items, page, page_size: pageSize, total: rows.length };
}

export function mockFilterOptions(): FilterOptions {
  return { assignment_groups: [...ASSIGNMENT_GROUPS].sort() };
}
