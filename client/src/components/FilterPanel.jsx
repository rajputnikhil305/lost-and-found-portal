// ============================================================
// components/FilterPanel.jsx -- Compact Mobile-Friendly Filters
// ============================================================

import { useState } from "react";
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
  const [showAdvanced, setShowAdvanced] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    onFilterChange(name, value);
  }

  const advancedCount =
    (filters.category ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.sort !== "newest" ? 1 : 0) +
    (showStatusFilter && filters.status !== "all" ? 1 : 0);

  const hasAnyFilter = Boolean(filters.type || advancedCount > 0);

  return (
    <div className="filter-panel">
      {/* One-tap All / Lost / Found tabs + mobile Filters toggle */}
      <div className="filter-quick-row">
        <div
          className="quick-type-tabs"
          role="group"
          aria-label="Filter by report type"
        >
          <button
            type="button"
            className={`quick-tab${filters.type === "" ? " is-active" : ""}`}
            onClick={() => onFilterChange("type", "")}
          >
            All
          </button>
          {ITEM_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`quick-tab${
                filters.type === opt.value ? ` is-active is-${opt.value}` : ""
              }`}
              onClick={() => onFilterChange("type", opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm filter-toggle-btn"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced((prev) => !prev)}
        >
          {showAdvanced
            ? "Hide Filters"
            : advancedCount > 0
              ? `Filters (${advancedCount})`
              : "Filters"}
        </button>
      </div>

      {/* Category, Location, Status, Sort (always shown on desktop, toggleable on phone) */}
      <div
        className={`filter-advanced${showAdvanced ? " is-open" : ""}`}
      >
        <div className="filter-grid">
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
              placeholder="e.g. Library"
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

        {hasAnyFilter && (
          <div className="filter-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onReset}
            >
              Reset All
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default FilterPanel;
