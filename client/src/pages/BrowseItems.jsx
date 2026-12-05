// ============================================================
// pages/BrowseItems.jsx -- Findly Search & Filter Marketplace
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

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Campus Marketplace</p>
          <h1>
            {urlType === "lost"
              ? "Lost Items"
              : urlType === "found"
                ? "Found Items"
                : "Browse All Reports"}
          </h1>
          <p className="muted-text">
            Search open reports across campus or narrow listings by type,
            category, and location.
          </p>
        </div>

        <div className="action-row" style={{ marginTop: 0 }}>
          <Link to="/report?type=lost" className="btn btn-secondary btn-sm">
            Report Lost
          </Link>
          <Link to="/report?type=found" className="btn btn-primary btn-sm">
            Report Found
          </Link>
        </div>
      </div>

      <div
        className={`filter-drawer-backdrop${isDrawerOpen ? " is-open" : ""}`}
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      />

      <div className="browse-layout">
        {/* Desktop Sidebar / Mobile Drawer */}
        <aside
          className={`browse-sidebar${isDrawerOpen ? " is-open" : ""}`}
          aria-label="Filter reports"
        >
          <div className="card filter-sidebar-card">
            <div className="filter-sidebar-header">
              <h2>Filters</h2>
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
              <input
                id="browse-location"
                type="text"
                value={locationDraft}
                onChange={(e) => setLocationDraft(e.target.value)}
                placeholder="e.g. Library, Hostel B"
                maxLength={120}
              />
            </div>

            <div className="form-group">
              <label htmlFor="browse-sort">Sort Order</label>
              <select
                id="browse-sort"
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

        {/* Main Search + Results Column */}
        <section className="browse-results">
          <div className="browse-toolbar">
            <form
              className="browse-search-form"
              onSubmit={handleSearchSubmit}
              role="search"
            >
              <label htmlFor="browse-search-input" className="sr-only">
                Search item title or description
              </label>
              <input
                id="browse-search-input"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search by item name or description..."
                maxLength={100}
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>

            <button
              type="button"
              className="btn btn-secondary browse-mobile-filter-btn"
              onClick={() => setIsDrawerOpen(true)}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </button>
          </div>

          {hasAnyFilter && (
            <div className="active-chips-row">
              {urlSearch && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setSearchDraft("");
                    updateUrlParams({ search: "" });
                  }}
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
                  Type: {urlType} &times;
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
            </div>
          )}

          <ErrorMessage message={errorMessage} onRetry={fetchItems} />

          {isLoading ? (
            <ItemGridSkeleton count={6} />
          ) : items.length === 0 ? (
            <div className="card empty-state">
              <span className="empty-state-icon">
                <CategoryIcon category={urlCategory || "other"} size={24} />
              </span>
              <h2>No matching reports found</h2>
              <p className="muted-text">
                {hasAnyFilter
                  ? "No open listings match your current search or filter choices."
                  : "There are no open lost or found reports right now."}
              </p>
              {hasAnyFilter ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleResetAll}
                >
                  Clear All Filters
                </button>
              ) : (
                <Link to="/report" className="btn btn-primary">
                  Post a Report
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="results-summary">
                Showing page {pagination.currentPage} of{" "}
                {Math.max(pagination.totalPages, 1)} ({pagination.totalItems}{" "}
                open {pagination.totalItems === 1 ? "report" : "reports"})
              </div>

              <div className="items-grid">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={!pagination.hasPrevPage}
                    onClick={() =>
                      updateUrlParams({ page: Math.max(1, urlPage - 1) }, false)
                    }
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={!pagination.hasNextPage}
                    onClick={() =>
                      updateUrlParams({ page: urlPage + 1 }, false)
                    }
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default BrowseItems;
