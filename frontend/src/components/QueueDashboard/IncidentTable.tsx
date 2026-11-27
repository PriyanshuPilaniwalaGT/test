import type { AckFilter, DashboardFilters, IncidentPage, IncidentRow, IncidentSort } from "../../types/dashboard";
import { DEFAULT_SORT } from "../../types/dashboard";
import { formatUtcDateTime } from "../../utils/dates";
import { ESCALATION_LEVELS } from "../../utils/escalation";
import Icon from "../Shell/Icon";
import ColumnFilter, { type ColumnOption } from "./ColumnFilter";

const PAGE_SIZES = [10, 25, 50];

const COLUMNS = "136px minmax(240px,1fr) minmax(200px,250px) 204px 164px";

const ACK_OPTIONS: ColumnOption<AckFilter>[] = [
  ...ESCALATION_LEVELS.map(({ level, role }) => ({ value: level as AckFilter, label: `L${level} · ${role}` })),
  { value: "none", label: "Not acknowledged" },
];

const CALL_OPTIONS: ColumnOption<number>[] = [1, 2, 3, 4].map((n) => ({ value: n, label: n === 1 ? "1 call" : `${n} calls` }));

interface IncidentTableProps {
  data: IncidentPage | null;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  /** Column filters (Excel-style), applied server-side. */
  filters: DashboardFilters;
  onFiltersChange: (filters: DashboardFilters) => void;
  /** Values offered in the Assignment group column filter. */
  groupOptions: string[];
  sort: IncidentSort;
  onSortChange: (sort: IncidentSort) => void;
  /** Shown when nothing matches and no column filter is on. */
  emptyHint: string;
}

/** Page numbers to show: always first and last, a window around the
 * current page, and gaps marked with null. */
function pageList(current: number, count: number): (number | null)[] {
  const pages = new Set([1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
}

function AckLevel({ row }: { row: IncidentRow }) {
  if (row.ack_level === null) {
    return (
      <span className="status-mark failed">
        <Icon name="warning" size="xs" />
        Not acknowledged
      </span>
    );
  }
  return (
    <span className="cluster ack-level">
      <span className="ack-badge mono">L{row.ack_level}</span>
      <span className="secondary-text truncate">{row.ack_role}</span>
    </span>
  );
}

/** How far down the hierarchy the call-out went: one pip per call placed. */
function CallPips({ row }: { row: IncidentRow }) {
  return (
    <span className="cluster call-pips-cell">
      <span className="call-pips" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} data-state={n > row.calls_needed ? "none" : n === row.calls_needed ? (row.ack_level ? "accepted" : "exhausted") : "missed"} />
        ))}
      </span>
      <span className="strong-text">{row.calls_needed}</span>
    </span>
  );
}

/** Incidents a page at a time, with Excel-style filter-and-sort menus on the
 * Assignment group, Ack level and No. of calls needed headings. */
export default function IncidentTable({
  data,
  loading,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  filters,
  onFiltersChange,
  groupOptions,
  sort,
  onSortChange,
  emptyHint,
}: IncidentTableProps) {
  const total = data?.total ?? 0;
  // Columns with a filter on, not ticked values.
  const filterCount = [filters.groups, filters.ackLevels, filters.calls].filter((f) => f.length > 0).length;
  const customSort = sort.key !== DEFAULT_SORT.key || sort.dir !== DEFAULT_SORT.dir;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = total ? (page - 1) * pageSize + 1 : 0;
  const lastRow = Math.min(page * pageSize, total);

  return (
    <div className="incident-table" data-loading={loading}>
      <div className="table-scroll">
        <div className="data-table" role="table" aria-label="Incidents" aria-busy={loading} style={{ ["--cols" as string]: COLUMNS, ["--min" as string]: "920px" }}>
          <div className="list-row list-head" role="row">
            <div role="columnheader">Incident no.</div>
            <div role="columnheader">Short description</div>
            <div role="columnheader">
              <ColumnFilter
                label="Assignment group"
                options={groupOptions.map((g) => ({ value: g, label: g }))}
                selected={filters.groups}
                onApply={(groups) => onFiltersChange({ ...filters, groups })}
                sortKey="assignment_group"
                sort={sort}
                onSort={onSortChange}
                sortLabels={["Sort A → Z", "Sort Z → A"]}
              />
            </div>
            <div role="columnheader">
              <ColumnFilter
                label="Ack level"
                options={ACK_OPTIONS}
                selected={filters.ackLevels}
                onApply={(ackLevels) => onFiltersChange({ ...filters, ackLevels })}
                sortKey="ack_level"
                sort={sort}
                onSort={onSortChange}
                sortLabels={["Sort L1 → L4", "Sort L4 → L1"]}
              />
            </div>
            <div role="columnheader" className="align-right">
              <ColumnFilter
                label="No. of calls needed"
                options={CALL_OPTIONS}
                selected={filters.calls}
                onApply={(calls) => onFiltersChange({ ...filters, calls })}
                sortKey="calls"
                sort={sort}
                onSort={onSortChange}
                sortLabels={["Smallest to largest", "Largest to smallest"]}
                align="end"
              />
            </div>
          </div>
          <div className="list-body" role="rowgroup">
            {data?.items.map((row, i) => (
              <div key={row.number} className="list-row" role="row" style={{ ["--row-index" as string]: i }}>
                <div role="cell" className="stack">
                  <span className="incident-id">{row.number}</span>
                  <span className="caption-text">P{row.priority}</span>
                </div>
                <div role="cell" className="stack">
                  <span className="truncate" title={row.short_description}>{row.short_description}</span>
                  <span className="caption-text mono-time">{formatUtcDateTime(row.opened_at)}</span>
                </div>
                <div role="cell" className="truncate secondary-text" title={row.assignment_group}>{row.assignment_group}</div>
                <div role="cell"><AckLevel row={row} /></div>
                <div role="cell" className="align-right"><CallPips row={row} /></div>
              </div>
            ))}
          </div>
          {loading && !data && (
            <div className="queue-loading" role="status" aria-label="Loading incidents">
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-row" style={{ opacity: 1 - i * 0.2 }} />)}
            </div>
          )}
          {!loading && data && data.items.length === 0 && (
            <div className="queue-empty stack-8">
              <span className="panel-title">{filterCount ? "No incidents match these column filters" : "No incidents in this range"}</span>
              {filterCount ? (
                <button type="button" className="btn btn-small" onClick={() => onFiltersChange({ groups: [], ackLevels: [], calls: [] })}>Clear column filters</button>
              ) : (
                <span className="meta-text">{emptyHint}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="cluster-wrap meta-text rule-top table-foot">
        <span>Showing {firstRow.toLocaleString()}–{lastRow.toLocaleString()} of {total.toLocaleString()}</span>
        {(filterCount > 0 || customSort) && (
          <span className="cluster table-reset">
            {filterCount > 0 && (
              <button type="button" className="btn btn-ghost btn-small" onClick={() => onFiltersChange({ groups: [], ackLevels: [], calls: [] })}>
                <Icon name="filter" size="xs" />
                Clear {filterCount === 1 ? "filter" : `${filterCount} filters`}
              </button>
            )}
            {customSort && (
              <button type="button" className="btn btn-ghost btn-small" onClick={() => onSortChange(DEFAULT_SORT)}>
                Reset sort (newest first)
              </button>
            )}
          </span>
        )}
        <label className="cluster table-size">
          <span>Rows per page</span>
          <select className="text-input" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
            {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <nav className="cluster push-end pager" aria-label="Pagination">
          <button type="button" className="btn btn-ghost btn-icon btn-small" disabled={page <= 1} aria-label="Previous page" onClick={() => onPageChange(page - 1)}>
            <Icon name="chevronLeft" size="sm" />
          </button>
          {pageList(page, pageCount).map((p, i) =>
            p === null ? (
              <span key={`gap-${i}`} className="pager-gap" aria-hidden="true">…</span>
            ) : (
              <button
                key={p}
                type="button"
                className="btn btn-ghost btn-small pager-page"
                aria-current={p === page ? "page" : undefined}
                aria-label={`Page ${p}`}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            ),
          )}
          <button type="button" className="btn btn-ghost btn-icon btn-small" disabled={page >= pageCount} aria-label="Next page" onClick={() => onPageChange(page + 1)}>
            <Icon name="chevronRight" size="sm" />
          </button>
        </nav>
      </div>
    </div>
  );
}
