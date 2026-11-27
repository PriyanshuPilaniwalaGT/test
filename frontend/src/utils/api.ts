import { dataSource } from "../features/flags";
import type { DashboardFilters, DashboardSummary, DateRange, FilterOptions, IncidentPage, IncidentSort } from "../types/dashboard";
import { authFetch, readErrorDetail } from "./auth";
import { mockFilterOptions, mockIncidentPage, mockSummary } from "./mockData";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

/** A short pause so mock mode exercises the same loading states as the API. */
function mockLatency<T>(value: () => T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value()), 220));
}

/** start/end plus every active filter, repeated keys for multi-select
 * (?assignment_group=A&assignment_group=B). */
function query(range: DateRange, filters: DashboardFilters, extra: Record<string, string | number> = {}): string {
  const params = new URLSearchParams({ start: range.start, end: range.end });
  filters.groups.forEach((g) => params.append("assignment_group", g));
  filters.ackLevels.forEach((a) => params.append("ack_level", String(a)));
  filters.calls.forEach((c) => params.append("calls", String(c)));
  Object.entries(extra).forEach(([k, v]) => params.set(k, String(v)));
  return params.toString();
}

/** Weekend P1/P2 count and call-out outcomes for a range
 * (backend: GET /api/v1/dashboard/summary). */
export async function getDashboardSummary(range: DateRange, filters: DashboardFilters): Promise<DashboardSummary> {
  if (dataSource === "mock") return mockLatency(() => mockSummary(range, filters));
  const response = await authFetch(`${API_BASE_URL}/api/v1/dashboard/summary?${query(range, filters)}`);
  if (!response.ok) throw new Error(`Failed to load summary: ${await readErrorDetail(response)}`);
  return response.json();
}

/** One page of matching incidents opened in the range, in the given order
 * (backend: GET /api/v1/dashboard/incidents). */
export async function listIncidents(range: DateRange, filters: DashboardFilters, page: number, pageSize: number, sort: IncidentSort): Promise<IncidentPage> {
  if (dataSource === "mock") return mockLatency(() => mockIncidentPage(range, filters, page, pageSize, sort));
  const extra = { page, page_size: pageSize, sort: sort.key, order: sort.dir };
  const response = await authFetch(`${API_BASE_URL}/api/v1/dashboard/incidents?${query(range, filters, extra)}`);
  if (!response.ok) throw new Error(`Failed to load incidents: ${await readErrorDetail(response)}`);
  return response.json();
}

/** Values for the filter menus (backend: GET /api/v1/dashboard/filters). */
export async function getFilterOptions(): Promise<FilterOptions> {
  if (dataSource === "mock") return mockLatency(mockFilterOptions);
  const response = await authFetch(`${API_BASE_URL}/api/v1/dashboard/filters`);
  if (!response.ok) throw new Error(`Failed to load filters: ${await readErrorDetail(response)}`);
  return response.json();
}
