import { useState } from "react";
import { dataSource } from "../../features/flags";
import { useFilterOptions, useIncidentPage } from "../../hooks/useDashboard";
import { useSessionState } from "../../hooks/useSessionState";
import { DEFAULT_SORT, NO_FILTERS, type DashboardFilters, type DateRange, type IncidentSort } from "../../types/dashboard";
import { INCIDENT_PRESETS, formatUtcDate, presetRange, type RangePreset } from "../../utils/dates";
import DateRangeBar from "../QueueDashboard/DateRangeBar";
import IncidentTable from "../QueueDashboard/IncidentTable";
import "../QueueDashboard/styles/QueueDashboard.css";

/** Every incident the agent called out on, all time by default, narrowed by
 * a date range and Excel-style column filters. */
export default function IncidentsScreen() {
  const [range, setRange] = useSessionState<DateRange>("queue-agent:incidents:range", presetRange("all"));
  const [preset, setPreset] = useSessionState<RangePreset>("queue-agent:incidents:preset", "all");
  const [filters, setFilters] = useSessionState<DashboardFilters>("queue-agent:incidents:filters", NO_FILTERS);
  const [sort, setSort] = useSessionState<IncidentSort>("queue-agent:incidents:sort", DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSessionState("queue-agent:incidents:pageSize", 25);

  const options = useFilterOptions();
  const incidents = useIncidentPage(range, filters, page, pageSize, sort);

  return (
    <>
      <div className="page-head">
        <div className="page-head-text">
          <span className="ai-label">Twilio IVR call-out</span>
          <h1 className="page-title">Incidents</h1>
          <p className="meta-text">
            Every call-out the agent has made ·{" "}
            {preset === "all" ? "all time" : `${formatUtcDate(range.start)} – ${formatUtcDate(range.end)} (UTC)`}
          </p>
        </div>
        {dataSource === "mock" && <span className="caption-text demo-chip" title="VITE_DATA_SOURCE=mock — numbers are generated in the browser">Sample data</span>}
      </div>

      <DateRangeBar
        key={`${range.start}|${range.end}`}
        range={range}
        preset={preset}
        presets={INCIDENT_PRESETS}
        onChange={(next, nextPreset) => {
          setRange(next);
          setPreset(nextPreset);
          setPage(1);
        }}
      />

      {incidents.error && <div className="notice critical" role="alert">Couldn&apos;t load incidents: {incidents.error}</div>}
      <div className="rule-top">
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
          filters={filters}
          onFiltersChange={(f) => {
            setFilters(f);
            setPage(1);
          }}
          groupOptions={options.data?.assignment_groups ?? []}
          sort={sort}
          onSortChange={(next) => {
            setSort(next);
            setPage(1);
          }}
          emptyHint="Widen the date range to see more call-outs."
        />
      </div>
    </>
  );
}
