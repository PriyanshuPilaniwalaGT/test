import { useState } from "react";
import Icon from "../Shell/Icon";

interface GroupFilterProps {
  /** Every assignment group that has incidents. */
  groups: string[];
  /** Chosen groups; empty = all groups. */
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** The dashboard's assignment-group filter — sits next to Apply in the date
 * range bar and narrows every number and row on the page. Multi-select;
 * each tick applies straight away. */
export default function GroupFilter({ groups, selected, onChange }: GroupFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const visible = groups.filter((g) => !term || g.toLowerCase().includes(term));

  function toggle(group: string) {
    onChange(selected.includes(group) ? selected.filter((g) => g !== group) : [...selected, group]);
  }

  return (
    <div className="range-field group-filter">
      <span className="caption-text">Assignment group</span>
      <div className="menu-anchor" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
        {open && <button type="button" className="menu-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
        <button
          type="button"
          className="group-filter-trigger"
          aria-haspopup="true"
          aria-expanded={open}
          data-active={selected.length > 0}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="filter" size="sm" />
          <span className="truncate">
            {selected.length === 0 ? "All groups" : selected.length === 1 ? selected[0] : `${selected.length} groups`}
          </span>
          <Icon name="chevronDown" size="xs" />
        </button>
        {open && (
          <div className="popup-menu filter-menu group-filter-menu" role="menu" aria-label="Assignment group">
            {groups.length > 6 && (
              <input
                className="text-input filter-search"
                type="search"
                placeholder="Search groups"
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            {visible.length === 0 && <div className="caption-text filter-empty">No groups match</div>}
            {visible.map((g) => {
              const checked = selected.includes(g);
              return (
                <button key={g} type="button" role="menuitemcheckbox" aria-checked={checked} onClick={() => toggle(g)}>
                  <span className="menu-tick">{checked && <Icon name="check" size="sm" />}</span>
                  <span className="truncate">{g}</span>
                </button>
              );
            })}
            <div className="filter-menu-foot">
              <button type="button" className="btn btn-ghost btn-small" disabled={selected.length === 0} onClick={() => onChange([])}>
                Show all groups
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
