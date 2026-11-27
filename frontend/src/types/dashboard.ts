/** Shapes returned by the backend's /api/v1/dashboard routes (see
 * backend/app/models/dashboard.py) and produced by the in-browser mock
 * (utils/mockData.ts) — the two must stay in step. */

/** Weekend P1/P2 incidents, split by priority. */
export type WeekendPriority = "p1" | "p2";

export interface WeekendMonth extends Record<WeekendPriority, number> {
  /** Calendar month, "YYYY-MM" (UTC). */
  month: string;
}

export interface WeekendSummary extends Record<WeekendPriority, number> {
  /** One entry per month the range touches, oldest first, zero months included. */
  by_month: WeekendMonth[];
}

/** How a call-out ended. Every call-out is exactly one of these. */
export type Outcome = "ack_level1" | "escalated" | "not_answered";

export const OUTCOMES: Outcome[] = ["ack_level1", "escalated", "not_answered"];

export interface OutcomeMonth extends Record<Outcome, number> {
  month: string;
}

export interface OutcomeSummary extends Record<Outcome, number> {
  /** Every IVR call placed across all call-outs. */
  calls_placed: number;
  /** Individual calls that rang out with no keypad response. */
  calls_unanswered: number;
  by_month: OutcomeMonth[];
}

export interface DashboardSummary {
  start: string;
  end: string;
  /** Call-outs (incidents) opened in the range that match the filters. */
  incidents_in_range: number;
  weekend_p1_p2: WeekendSummary;
  outcomes: OutcomeSummary;
}

/** 1 = Primary engineer … 4 = Group manager. */
export type EscalationLevel = 1 | 2 | 3 | 4;

export interface IncidentRow {
  number: string;
  short_description: string;
  assignment_group: string;
  /** P1 … P4 as a number. */
  priority: number;
  opened_at: string;
  /** The hierarchy level whose member pressed the key to accept; null if nobody accepted. */
  ack_level: EscalationLevel | null;
  ack_role: string | null;
  /** IVR calls placed before someone accepted (or the hierarchy ran out). */
  calls_needed: number;
}

export interface IncidentPage {
  items: IncidentRow[];
  page: number;
  page_size: number;
  total: number;
}

/** A closed UTC range, both ends ISO-8601 with a trailing Z. */
export interface DateRange {
  start: string;
  end: string;
}

/** Ack level filter value: a hierarchy level, or "none" for not acknowledged. */
export type AckFilter = EscalationLevel | "none";

/** Narrow every number and row on the page. Empty list = no filter. */
export interface DashboardFilters {
  groups: string[];
  ackLevels: AckFilter[];
  calls: number[];
}

export const NO_FILTERS: DashboardFilters = { groups: [], ackLevels: [], calls: [] };

export interface FilterOptions {
  assignment_groups: string[];
}

/** Incident table sort — whitelisted server-side. */
export type SortKey = "opened_at" | "assignment_group" | "ack_level" | "calls";

export interface IncidentSort {
  key: SortKey;
  dir: "asc" | "desc";
}

/** Newest first. */
export const DEFAULT_SORT: IncidentSort = { key: "opened_at", dir: "desc" };
