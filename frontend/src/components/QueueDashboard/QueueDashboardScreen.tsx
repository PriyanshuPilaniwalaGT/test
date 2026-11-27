import { useState } from "react";
import { dataSource } from "../../features/flags";
import { useDashboardSummary, useFilterOptions, useIncidentPage } from "../../hooks/useDashboard";
import { useSessionState } from "../../hooks/useSessionState";
import { DEFAULT_SORT, NO_FILTERS, type DashboardFilters, type DateRange, type IncidentSort } from "../../types/dashboard";
import type { WorkspaceView } from "../../types/workspace";
import { formatUtcDate, presetRange, type RangePreset } from "../../utils/dates";
import Icon from "../Shell/Icon";
import DateRangeBar from "./DateRangeBar";
import GroupFilter from "./FilterBar";
import IncidentTable from "./IncidentTable";
import OutcomeCard from "./OutcomeCard";
import WeekendCard from "./WeekendCard";
import "./styles/QueueDashboard.css";

interface QueueDashboardScreenProps {
  onNavigate: (view: WorkspaceView) => void;
}

/** The Queue agent's dashboard: date range and assignment-group filter on
 * top, the weekend P1/P2 split and the call-out outcomes, then the last 30
 * days of incidents with their own Excel-style column filters. */
export default function QueueDashboardScreen({ onNavigate }: QueueDashboardScreenProps) {
  const [range, setRange] = useSessionState<DateRange>("queue-agent:range", presetRange("6m"));
  const [preset, setPreset] = useSessionState<RangePreset>("queue-agent:rangePreset", "6m");
  const [groups, setGroups] = useSessionState<string[]>("queue-agent:groups", []);

  // Recent incidents: always the last 30 days, fixed when the page opens.
  const [recentRange] = useState<DateRange>(() => presetRange("30d"));
  const [tableFilters, setTableFilters] = useSessionState<DashboardFilters>("queue-agent:recentFilters", NO_FILTERS);
  const [sort, setSort] = useSessionState<IncidentSort>("queue-agent:recentSort", DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSessionState("queue-agent:pageSize", 10);

  const options = useFilterOptions();
  const allGroups = options.data?.assignment_groups ?? [];
  const summary = useDashboardSummary(range, { ...NO_FILTERS, groups });
  // The column filter narrows within the top filter, never past it.
  const tableGroups = tableFilters.groups.length ? tableFilters.groups : groups;
  const incidents = useIncidentPage(recentRange, { ...tableFilters, groups: tableGroups }, page, pageSize, sort);
  const s = summary.data;

  function changeRange(next: DateRange, nextPreset: RangePreset) {
    setRange(next);
    setPreset(nextPreset);
  }

  function changeGroups(next: string[]) {
    setGroups(next);
    // Drop column-filter groups the top filter no longer includes.
    if (next.length) setTableFilters((f) => ({ ...f, groups: f.groups.filter((g) => next.includes(g)) }));
    setPage(1);
  }

  return (
    <>
      <div className="page-head">
        <div className="page-head-text">
          <span className="ai-label">Twilio IVR call-out</span>
          <h1 className="page-title">Queue management dashboard</h1>
          <p className="meta-text">
            New incidents trigger IVR calls down the group hierarchy until someone accepts · {formatUtcDate(range.start)} – {formatUtcDate(range.end)} (UTC)
          </p>
        </div>
        {dataSource === "mock" && <span className="caption-text demo-chip" title="VITE_DATA_SOURCE=mock — numbers are generated in the browser">Sample data</span>}
      </div>

      <DateRangeBar key={`${range.start}|${range.end}`} range={range} preset={preset} onChange={changeRange}>
        <GroupFilter groups={allGroups} selected={groups} onChange={changeGroups} />
      </DateRangeBar>

      {summary.error && <div className="notice critical" role="alert">Couldn&apos;t load the summary: {summary.error}</div>}
      {groups.length > 0 && s && (
        <div className="notice" role="status">
          <span>
            Showing {s.incidents_in_range.toLocaleString()} {s.incidents_in_range === 1 ? "call-out" : "call-outs"} for {groups.length === 1 ? groups[0] : `${groups.length} assignment groups`}.
          </span>
          <button type="button" className="btn btn-ghost btn-small push-end" onClick={() => changeGroups([])}>Show all groups</button>
        </div>
      )}

      <div className="metric-grid">
        <WeekendCard data={s?.weekend_p1_p2} callOuts={s?.incidents_in_range ?? 0} loading={summary.loading} />
        <OutcomeCard data={s?.outcomes} loading={summary.loading} />
      </div>

      <div className="section-head cluster-wrap">
        <div className="stack">
          <h2 className="section-title">Recent incidents</h2>
          <p className="meta-text">Opened in the last 30 days{groups.length ? ", in the selected groups" : ""}. Filter and sort from the column headings.</p>
        </div>
        <button type="button" className="btn push-end" onClick={() => onNavigate("incidents")}>
          All incidents
          <Icon name="chevronRight" size="sm" />
        </button>
      </div>
      {incidents.error && <div className="notice critical" role="alert">Couldn&apos;t load incidents: {incidents.error}</div>}
      <IncidentTable
        data={incidents.data}
        loading={incidents.loading}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        filters={tableFilters}
        onFiltersChange={(f) => {
          setTableFilters(f);
          setPage(1);
        }}
        groupOptions={groups.length ? groups : allGroups}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        emptyHint="No call-outs in the last 30 days."
      />
    </>
  );
}
