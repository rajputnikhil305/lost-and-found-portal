// ============================================================
// pages/BrowseItems.jsx -- Full Search, Filter & Paginated List
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import FilterPanel from "../components/FilterPanel";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import SearchBar from "../components/SearchBar";
import { getApiErrorMessage, itemService } from "../services/api";

function BrowseItems() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchDraft, setSearchDraft] = useState(
    () => searchParams.get("search") || ""
  );
  const [appliedSearch, setAppliedSearch] = useState(
    () => searchParams.get("search") || ""
  );
  const [filters, setFilters] = useState(() => ({
    type: searchParams.get("type") || "",
    category: searchParams.get("category") || "",
    location: searchParams.get("location") || "",
    sort: searchParams.get("sort") || "newest",
  }));
  const [debouncedLocation, setDebouncedLocation] = useState(
    () => searchParams.get("location") || ""
  );
  const [page, setPage] = useState(() => {
    const raw = Number.parseInt(searchParams.get("page") || "1", 10);
    return Number.isNaN(raw) || raw < 1 ? 1 : raw;
  });

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 0,
    currentPage: 1,
    limit: 9,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedLocation(filters.location.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [filters.location]);

  // Keep URL query string synced with active filters
  useEffect(() => {
    const nextParams = {};
    if (appliedSearch) nextParams.search = appliedSearch;
    if (filters.type) nextParams.type = filters.type;
    if (filters.category) nextParams.category = filters.category;
    if (debouncedLocation) nextParams.location = debouncedLocation;
    if (filters.sort && filters.sort !== "newest") nextParams.sort = filters.sort;
    if (page > 1) nextParams.page = String(page);
    setSearchParams(nextParams, { replace: true });
  }, [
    appliedSearch,
    filters.type,
    filters.category,
    debouncedLocation,
    filters.sort,
    page,
    setSearchParams,
  ]);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await itemService.getItems({
        search: appliedSearch,
        type: filters.type,
        category: filters.category,
        location: debouncedLocation,
        sort: filters.sort,
        page,
        limit: 9,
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
  }, [
    appliedSearch,
    filters.type,
    filters.category,
    debouncedLocation,
    filters.sort,
    page,
  ]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  function handleSearchSubmit() {
    setPage(1);
    setAppliedSearch(searchDraft.trim());
  }

  function handleSearchClear() {
    setSearchDraft("");
    setAppliedSearch("");
    setPage(1);
  }

  function handleFilterChange(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  }

  function handleResetFilters() {
    setSearchDraft("");
    setAppliedSearch("");
    setFilters({ type: "", category: "", location: "", sort: "newest" });
    setDebouncedLocation("");
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    appliedSearch || filters.type || filters.category || debouncedLocation
  );

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Browse Lost and Found Items</h1>
          <p className="muted-text">
            Search open campus reports by keyword, type, category, or location.
          </p>
        </div>
        <div className="hero-actions page-header-actions">
          <Link to="/report?type=lost" className="btn btn-secondary btn-sm">
            Report Lost
          </Link>
          <Link to="/report?type=found" className="btn btn-primary btn-sm">
            Report Found
          </Link>
        </div>
      </div>

      <section className="card controls-card">
        <SearchBar
          value={searchDraft}
          onChange={setSearchDraft}
          onSubmit={handleSearchSubmit}
          onClear={handleSearchClear}
        />

        <FilterPanel
          filters={filters}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />
      </section>

      <ErrorMessage message={errorMessage} onRetry={fetchItems} />

      {isLoading ? (
        <ItemGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <h2>No matching reports found</h2>
          <p className="muted-text">
            {hasActiveFilters
              ? "Try broadening your search terms or clearing active filters."
              : "There are no open lost or found reports right now."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetFilters}
            >
              Clear All Filters
            </button>
          ) : (
            <Link to="/report" className="btn btn-primary">
              Report an Item
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="results-summary">
            Showing page {pagination.currentPage} of{" "}
            {Math.max(pagination.totalPages, 1)} ({pagination.totalItems} open{" "}
            {pagination.totalItems === 1 ? "report" : "reports"})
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
                onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default BrowseItems;

