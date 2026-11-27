import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { IncidentSort, SortKey } from "../../types/dashboard";
import Icon from "../Shell/Icon";

export interface ColumnOption<T> {
  value: T;
  label: string;
}

interface ColumnFilterProps<T extends string | number> {
  /** Column heading text. */
  label: string;
  options: ColumnOption<T>[];
  /** Ticked values; empty = no filter (everything shown). */
  selected: T[];
  onApply: (selected: T[]) => void;
  sortKey: SortKey;
  sort: IncidentSort;
  onSort: (sort: IncidentSort) => void;
  /** e.g. ["Sort A → Z", "Sort Z → A"] or ["Smallest to largest", "Largest to smallest"]. */
  sortLabels: [string, string];
  align?: "start" | "end";
}

const MENU_WIDTH = 272;
/** Roughly the menu's natural height; below this much room it opens upwards instead. */
const MENU_HEIGHT = 440;
const GAP = 4;
const EDGE = 8;

/**
 * An Excel-style column filter: the heading opens a menu with sort
 * ascending / descending, a search box, "(Select all)" and one checkbox per
 * value. Ticks are a draft until OK, so Cancel leaves the table untouched.
 * The menu is portalled to <body> so the table's horizontal scroll can't clip it.
 */
export default function ColumnFilter<T extends string | number>({
  label,
  options,
  selected,
  onApply,
  sortKey,
  sort,
  onSort,
  sortLabels,
  align = "start",
}: ColumnFilterProps<T>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; maxHeight: number }>({ left: 0, top: 0, maxHeight: MENU_HEIGHT });
  const [draft, setDraft] = useState<Set<T>>(new Set());
  const [query, setQuery] = useState("");

  const filtered = selected.length > 0;
  const sorted = sort.key === sortKey;
  const term = query.trim().toLowerCase();
  const visible = options.filter((o) => !term || o.label.toLowerCase().includes(term));
  const visibleTicked = visible.filter((o) => draft.has(o.value)).length;
  const allVisible = visible.length > 0 && visibleTicked === visible.length;

  function openMenu() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const wanted = align === "end" ? rect.right - MENU_WIDTH : rect.left;
      const left = Math.max(EDGE, Math.min(wanted, window.innerWidth - MENU_WIDTH - EDGE));
      const below = window.innerHeight - rect.bottom - GAP - EDGE;
      const above = rect.top - GAP - EDGE;
      // Open downwards when it fits (or fits better); otherwise upwards. Either
      // way the menu never runs off-screen — it scrolls inside instead.
      setPos(
        below >= MENU_HEIGHT || below >= above
          ? { left, top: rect.bottom + GAP, maxHeight: below }
          : { left, bottom: window.innerHeight - rect.top + GAP, maxHeight: above },
      );
    }
    setDraft(new Set(filtered ? selected : options.map((o) => o.value)));
    setQuery("");
    setOpen(true);
  }

  // The menu is fixed to where the heading was; if the heading moves (page
  // scrolled or resized), close it rather than leave it floating detached.
  useLayoutEffect(() => {
    if (!open) return;
    const start = triggerRef.current?.getBoundingClientRect();
    const check = () => {
      const now = triggerRef.current?.getBoundingClientRect();
      if (!start || !now || Math.abs(now.top - start.top) > 2 || Math.abs(now.left - start.left) > 2) setOpen(false);
    };
    window.addEventListener("resize", check);
    window.addEventListener("scroll", check, true);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("scroll", check, true);
    };
  }, [open]);

  function toggle(value: T) {
    setDraft((d) => {
      const next = new Set(d);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  function toggleAll() {
    setDraft((d) => {
      const next = new Set(d);
      visible.forEach((o) => (allVisible ? next.delete(o.value) : next.add(o.value)));
      return next;
    });
  }

  function apply() {
    const everything = options.every((o) => draft.has(o.value));
    onApply(everything ? [] : options.filter((o) => draft.has(o.value)).map((o) => o.value));
    setOpen(false);
  }

  function chooseSort(dir: "asc" | "desc") {
    onSort({ key: sortKey, dir });
    setOpen(false);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="col-filter-trigger"
        data-align={align}
        data-active={filtered}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: filter and sort${filtered ? " (filtered)" : ""}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
      >
        <span>{label}</span>
        {sorted && <Icon name={sort.dir === "asc" ? "chevronUp" : "chevronDown"} size="xs" className="col-sort-mark" />}
        <span className="col-filter-icon" data-active={filtered}>
          <Icon name={filtered ? "filter" : "chevronDown"} size="xs" />
        </span>
      </button>

      {open &&
        createPortal(
          <>
            <button type="button" className="menu-scrim" aria-label="Close filter" onClick={() => setOpen(false)} />
            <div
              className="col-filter-menu"
              role="dialog"
              aria-label={`Filter ${label}`}
              style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: MENU_WIDTH, maxHeight: pos.maxHeight }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
                if (e.key === "Enter" && draft.size > 0) apply();
              }}
            >
              <button type="button" className="col-filter-sort" data-active={sorted && sort.dir === "asc"} onClick={() => chooseSort("asc")}>
                <Icon name="chevronUp" size="sm" />
                {sortLabels[0]}
              </button>
              <button type="button" className="col-filter-sort" data-active={sorted && sort.dir === "desc"} onClick={() => chooseSort("desc")}>
                <Icon name="chevronDown" size="sm" />
                {sortLabels[1]}
              </button>
              <div className="col-filter-rule" />
              <button
                type="button"
                className="col-filter-sort"
                disabled={!filtered}
                onClick={() => {
                  onApply([]);
                  setOpen(false);
                }}
              >
                <Icon name="close" size="sm" />
                Clear filter from “{label}”
              </button>
              <div className="col-filter-rule" />
              <input
                className="text-input col-filter-search"
                type="search"
                placeholder="Search"
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
                aria-label={`Search ${label} values`}
              />
              <div className="col-filter-list" role="group" aria-label={`${label} values`}>
                {visible.length > 0 && (
                  <label className="col-filter-option">
                    <input
                      type="checkbox"
                      checked={allVisible}
                      ref={(el) => {
                        if (el) el.indeterminate = visibleTicked > 0 && !allVisible;
                      }}
                      onChange={toggleAll}
                    />
                    <span>{term ? "(Select all search results)" : "(Select all)"}</span>
                  </label>
                )}
                {visible.map((o) => (
                  <label key={String(o.value)} className="col-filter-option">
                    <input type="checkbox" checked={draft.has(o.value)} onChange={() => toggle(o.value)} />
                    <span className="truncate">{o.label}</span>
                  </label>
                ))}
                {visible.length === 0 && <span className="caption-text col-filter-empty">No matches</span>}
              </div>
              <div className="col-filter-foot">
                <button type="button" className="btn btn-small" onClick={() => setOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-primary btn-small" disabled={draft.size === 0} onClick={apply}>OK</button>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
