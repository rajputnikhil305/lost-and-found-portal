// ============================================================
// components/FilterPanel.jsx -- Filter & Sort Controls
// ============================================================

import {
  ITEM_CATEGORIES,
  ITEM_TYPES,
  SORT_OPTIONS,
} from "../constants/itemOptions";
import "./SearchAndFilter.css";

function FilterPanel({
  filters,
  onFilterChange,
  onReset,
  showStatusFilter = false,
}) {
  function handleChange(event) {
    const { name, value } = event.target;
    onFilterChange(name, value);
  }

  const hasActiveFilters =
    filters.type !== "" ||
    filters.category !== "" ||
    filters.location !== "" ||
    filters.sort !== "newest" ||
    (showStatusFilter && filters.status !== "all");

  return (
    <div className="filter-panel">
      <div className="filter-grid">
        <div className="form-group">
          <label htmlFor="filter-type">Report Type</label>
          <select
            id="filter-type"
            name="type"
            value={filters.type}
            onChange={handleChange}
          >
            <option value="">All Types</option>
            {ITEM_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-category">Category</label>
          <select
            id="filter-category"
            name="category"
            value={filters.category}
            onChange={handleChange}
          >
            <option value="">All Categories</option>
            {ITEM_CATEGORIES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-location">Location</label>
          <input
            id="filter-location"
            type="text"
            name="location"
            value={filters.location}
            onChange={handleChange}
            placeholder="e.g. Central Library"
            maxLength={120}
          />
        </div>

        {showStatusFilter && (
          <div className="form-group">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              name="status"
              value={filters.status}
              onChange={handleChange}
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="filter-sort">Sort By</label>
          <select
            id="filter-sort"
            name="sort"
            value={filters.sort}
            onChange={handleChange}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="filter-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onReset}
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

export default FilterPanel;

