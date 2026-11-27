import { useEffect, useState } from "react";
import type { DashboardFilters, DashboardSummary, DateRange, FilterOptions, IncidentPage, IncidentSort } from "../types/dashboard";
import { getDashboardSummary, getFilterOptions, listIncidents } from "../utils/api";

interface Loadable<T> {
  /** The latest data that arrived — kept on screen (dimmed) while the next request runs. */
  data: T | null;
  loading: boolean;
  error: string | null;
}

/** Re-fetches whenever `key` changes. Loading is derived (the stored result
 * belongs to an older key), and a response that lands after the key moved on
 * is dropped, so a slow old range can't overwrite a new one. */
function useLoad<T>(key: string, load: () => Promise<T>): Loadable<T> {
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });

  useEffect(() => {
    let current = true;
    load()
      .then((data) => current && setState({ key, data, error: null }))
      .catch((err: Error) => current && setState((s) => ({ key, data: s.data, error: err.message })));
    return () => {
      current = false;
    };
    // `load` is rebuilt every render; `key` captures everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data: state.data, loading: state.key !== key, error: state.key === key ? state.error : null };
}

function filterKey(f: DashboardFilters): string {
  return JSON.stringify([f.groups, f.ackLevels, f.calls]);
}

export function useDashboardSummary(range: DateRange, filters: DashboardFilters) {
  return useLoad<DashboardSummary>(`${range.start}|${range.end}|${filterKey(filters)}`, () => getDashboardSummary(range, filters));
}

export function useIncidentPage(range: DateRange, filters: DashboardFilters, page: number, pageSize: number, sort: IncidentSort) {
  return useLoad<IncidentPage>(
    `${range.start}|${range.end}|${filterKey(filters)}|${page}|${pageSize}|${sort.key}|${sort.dir}`,
    () => listIncidents(range, filters, page, pageSize, sort),
  );
}

export function useFilterOptions() {
  return useLoad<FilterOptions>("filter-options", getFilterOptions);
}
