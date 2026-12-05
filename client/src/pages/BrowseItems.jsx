// ============================================================
// pages/BrowseItems.jsx -- Findly Marketplace Discovery Experience
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CategoryIcon from "../components/CategoryIcon";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import {
  formatCategoryLabel,
  ITEM_CATEGORIES,
  ITEM_TYPES,
  SORT_OPTIONS,
} from "../constants/itemOptions";
import { getApiErrorMessage, itemService } from "../services/api";
import "./BrowseItems.css";

function BrowseItems() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") || "";
  const urlType = searchParams.get("type") || "";
  const urlCategory = searchParams.get("category") || "";
  const urlLocation = searchParams.get("location") || "";
  const urlSort = searchParams.get("sort") || "newest";
  const urlPageRaw = Number.parseInt(searchParams.get("page") || "1", 10);
  const urlPage = Number.isNaN(urlPageRaw) || urlPageRaw < 1 ? 1 : urlPageRaw;

  const [searchDraft, setSearchDraft] = useState(urlSearch);
  const [locationDraft, setLocationDraft] = useState(urlLocation);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 0,
    currentPage: 1,
    limit: 8,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Sync draft inputs if user navigates via Navbar / Category links
  useEffect(() => {
    setSearchDraft(urlSearch);
    setLocationDraft(urlLocation);
  }, [urlSearch, urlLocation]);

  const updateUrlParams = useCallback(
    (updates, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value === "" || value === null || value === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      if (resetPage) {
        next.delete("page");
      }
      if (next.get("sort") === "newest") {
        next.delete("sort");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Debounce location typing into URL params
  useEffect(() => {
    const trimmed = locationDraft.trim();
    if (trimmed === urlLocation) return;
    const timer = setTimeout(() => {
      updateUrlParams({ location: trimmed });
    }, 350);
    return () => clearTimeout(timer);
  }, [locationDraft, urlLocation, updateUrlParams]);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await itemService.getItems({
        search: urlSearch,
        type: urlType,
        category: urlCategory,
        location: urlLocation,
        sort: urlSort,
        page: urlPage,
        limit: 8,
      });
      setItems(data.items || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Could not load item reports.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [urlSearch, urlType, urlCategory, urlLocation, urlSort, urlPage]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateUrlParams({ search: searchDraft.trim() });
  }

  function handleClearSearch() {
    setSearchDraft("");
    updateUrlParams({ search: "" });
  }

  function handleResetAll() {
    setSearchDraft("");
    setLocationDraft("");
    setSearchParams({}, { replace: true });
    setIsDrawerOpen(false);
  }

  const activeFilterCount =
    (urlType ? 1 : 0) +
    (urlCategory ? 1 : 0) +
    (urlLocation ? 1 : 0) +
    (urlSort !== "newest" ? 1 : 0);

  const hasAnyFilter = Boolean(urlSearch || activeFilterCount > 0);
  const startRange =
    pagination.totalItems === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.limit + 1;
  const endRange = Math.min(
    pagination.totalItems,
    startRange + Math.max(items.length - 1, 0)
  );

  return (
    <div className="container page-section">
      {/* Sophisticated Marketplace Search Header + Category Navigation */}
      <section className="card browse-search-header" aria-label="Marketplace search and categories">
        <div className="browse-header-top">
          <div>
            <p className="page-eyebrow">Findly Marketplace</p>
            <h1>
              {urlType === "lost"
                ? "Lost Items Across Campus"
                : urlType === "found"
                  ? "Found Items Ready to Claim"
                  : "Browse All Reports"}
            </h1>
            <p className="muted-text">
              Explore active community reports by keyword, category, type, or
              campus location.
            </p>
          </div>

          <div className="browse-header-actions">
            <Link to="/report?type=lost" className="btn btn-secondary btn-sm">
              Report Lost
            </Link>
            <Link to="/report?type=found" className="btn btn-primary btn-sm">
              Report Found
            </Link>
          </div>
        </div>

        <form
          className="browse-hero-search"
          onSubmit={handleSearchSubmit}
          role="search"
        >
          <div className="browse-search-field">
            <svg
              className="browse-search-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.2" y2="16.2" />
            </svg>
            <label htmlFor="browse-search-input" className="sr-only">
              Search item title or description
            </label>
            <input
              id="browse-search-input"
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search by item name, brand, color, or description..."
              maxLength={100}
            />
            {searchDraft && (
              <button
                type="button"
                className="browse-search-clear"
                onClick={handleClearSearch}
                aria-label="Clear search query"
              >
                &times;
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary">
            Search Reports
          </button>
        </form>

        {/* Horizontal Category Navigation */}
        <nav
          className="browse-category-nav"
          aria-label="Filter reports by category"
        >
          <button
            type="button"
            className={`category-nav-pill${urlCategory === "" ? " is-active" : ""}`}
            aria-pressed={urlCategory === ""}
            onClick={() => updateUrlParams({ category: "" })}
          >
            <span>All Categories</span>
          </button>
          {ITEM_CATEGORIES.map((cat) => {
            const active = urlCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                className={`category-nav-pill${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  updateUrlParams({ category: active ? "" : cat.value })
                }
              >
                <CategoryIcon category={cat.value} size={15} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      <div
        className={`filter-drawer-backdrop${isDrawerOpen ? " is-open" : ""}`}
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      />

      <div className="browse-layout">
        {/* Desktop Sticky Filter Sidebar / Mobile Filter Drawer */}
        <aside
          className={`browse-sidebar${isDrawerOpen ? " is-open" : ""}`}
          aria-label="Refine search filters"
        >
          <div className="card filter-sidebar-card">
            <div className="filter-sidebar-header">
              <h2>Refine Results</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm filter-drawer-close"
                onClick={() => setIsDrawerOpen(false)}
              >
                Done
              </button>
            </div>

            <div className="form-group">
              <label id="browse-type-label">Report Type</label>
              <div
                className="browse-type-pills"
                role="group"
                aria-labelledby="browse-type-label"
              >
                <button
                  type="button"
                  className={`browse-type-btn${urlType === "" ? " is-active" : ""}`}
                  onClick={() => updateUrlParams({ type: "" })}
                >
                  All
                </button>
                {ITEM_TYPES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`browse-type-btn${
                      urlType === opt.value
                        ? ` is-active is-${opt.value}`
                        : ""
                    }`}
                    onClick={() => updateUrlParams({ type: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="browse-category">Category</label>
              <select
                id="browse-category"
                value={urlCategory}
                onChange={(e) => updateUrlParams({ category: e.target.value })}
              >
                <option value="">All Categories</option>
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="browse-location">Location</label>
              <div className="browse-location-wrap">
                <input
                  id="browse-location"
                  type="text"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  placeholder="e.g. Library, Canteen, Hostel B"
                  maxLength={120}
                />
                {locationDraft && (
                  <button
                    type="button"
                    className="browse-location-clear"
                    onClick={() => {
                      setLocationDraft("");
                      updateUrlParams({ location: "" });
                    }}
                    aria-label="Clear location filter"
                  >
                    &times;
                  </button>
                )}
              </div>
              <span className="field-hint">
                Updates automatically as you type.
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="browse-sort-sidebar">Sort Order</label>
              <select
                id="browse-sort-sidebar"
                value={urlSort}
                onChange={(e) => updateUrlParams({ sort: e.target.value })}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasAnyFilter && (
              <button
                type="button"
                className="btn btn-secondary btn-full btn-sm"
                onClick={handleResetAll}
              >
                Reset All Filters
              </button>
            )}
          </div>
        </aside>

        {/* Main Results Column */}
        <section className="browse-results" aria-label="Search results">
          <div className="browse-results-bar">
            <div className="results-summary">
              {isLoading ? (
                <span>Updating campus listings...</span>
              ) : pagination.totalItems === 0 ? (
                <span>0 matching reports</span>
              ) : (
                <span>
                  Showing <strong>{startRange}</strong>&ndash;
                  <strong>{endRange}</strong> of{" "}
                  <strong>{pagination.totalItems}</strong> open{" "}
                  {pagination.totalItems === 1 ? "report" : "reports"}
                </span>
              )}
            </div>

            <div className="browse-results-controls">
              <div className="browse-inline-sort">
                <label htmlFor="browse-sort-inline">Sort</label>
                <select
                  id="browse-sort-inline"
                  value={urlSort}
                  onChange={(e) => updateUrlParams({ sort: e.target.value })}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm browse-mobile-filter-btn"
                onClick={() => setIsDrawerOpen(true)}
              >
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </div>

          {hasAnyFilter && (
            <div className="active-chips-row">
              {urlSearch && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={handleClearSearch}
                >
                  Search: &ldquo;{urlSearch}&rdquo; &times;
                </button>
              )}
              {urlType && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => updateUrlParams({ type: "" })}
                >
                  Type: {urlType === "lost" ? "Lost" : "Found"} &times;
                </button>
              )}
              {urlCategory && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => updateUrlParams({ category: "" })}
                >
                  Category: {formatCategoryLabel(urlCategory)} &times;
                </button>
              )}
              {urlLocation && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setLocationDraft("");
                    updateUrlParams({ location: "" });
                  }}
                >
                  Location: {urlLocation} &times;
                </button>
              )}
              {urlSort !== "newest" && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => updateUrlParams({ sort: "newest" })}
                >
                  Sort:{" "}
                  {SORT_OPTIONS.find((s) => s.value === urlSort)?.label ||
                    urlSort}{" "}
                  &times;
                </button>
              )}
            </div>
          )}

          <ErrorMessage message={errorMessage} onRetry={fetchItems} />

          {isLoading ? (
            <ItemGridSkeleton count={6} />
          ) : items.length === 0 ? (
            <div className="card empty-state browse-empty-state">
              <span className="empty-state-icon">
                <CategoryIcon category={urlCategory || "other"} size={26} />
              </span>
              <h2>No matching reports found</h2>
              <p className="muted-text">
                {hasAnyFilter
                  ? "No active listings match your current search or filter choices. Try broadening your filters or checking another category."
                  : "There are no open lost or found reports on campus right now."}
              </p>
              <div className="empty-state-actions">
                {hasAnyFilter && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleResetAll}
                  >
                    Clear All Filters
                  </button>
                )}
                <Link to="/report?type=lost" className="btn btn-primary">
                  Report Lost Item
                </Link>
                <Link to="/report?type=found" className="btn btn-coral">
                  Report Found Item
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="items-grid">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav className="pagination-bar" aria-label="Pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!pagination.hasPrevPage}
                    onClick={() =>
                      updateUrlParams({ page: Math.max(1, urlPage - 1) }, false)
                    }
                  >
                    &larr; Previous
                  </button>
                  <span className="pagination-info">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!pagination.hasNextPage}
                    onClick={() =>
                      updateUrlParams({ page: urlPage + 1 }, false)
                    }
                  >
                    Next &rarr;
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default BrowseItems;
