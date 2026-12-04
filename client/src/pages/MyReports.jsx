// ============================================================
// pages/MyReports.jsx -- Current User's Reports Dashboard
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import ErrorMessage from "../components/ErrorMessage";
import FilterPanel from "../components/FilterPanel";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import SearchBar from "../components/SearchBar";
import { getApiErrorMessage, itemService } from "../services/api";

const INITIAL_FILTERS = {
    type: "",
    category: "",
    location: "",
    status: "all",
    sort: "newest",
};

function MyReports() {
    const [searchDraft, setSearchDraft] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [debouncedLocation, setDebouncedLocation] = useState("");
    const [page, setPage] = useState(1);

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
    const [actionMessage, setActionMessage] = useState("");
    const [actionError, setActionError] = useState("");
    const [busyItemId, setBusyItemId] = useState(null);
    const [itemPendingDelete, setItemPendingDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedLocation(filters.location.trim());
        }, 350);
        return () => clearTimeout(timer);
    }, [filters.location]);

    const fetchMyItems = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const data = await itemService.getMyItems({
                search: appliedSearch,
                type: filters.type,
                category: filters.category,
                location: debouncedLocation,
                status: filters.status,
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
                getApiErrorMessage(error, "Could not load your reports.")
            );
        } finally {
            setIsLoading(false);
        }
    }, [
        appliedSearch,
        filters.type,
        filters.category,
        debouncedLocation,
        filters.status,
        filters.sort,
        page,
    ]);

    useEffect(() => {
        fetchMyItems();
    }, [fetchMyItems]);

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
        setFilters(INITIAL_FILTERS);
        setDebouncedLocation("");
        setPage(1);
    }

    async function handleToggleStatus(item) {
        setActionMessage("");
        setActionError("");
        setBusyItemId(item.id);

        const nextStatus = item.status === "open" ? "resolved" : "open";
        try {
            const data = await itemService.updateItemStatus(item.id, nextStatus);
            setActionMessage(data.message || `Report marked as ${nextStatus}.`);
            await fetchMyItems();
        } catch (error) {
            setActionError(
                getApiErrorMessage(error, "Could not update report status.")
            );
        } finally {
            setBusyItemId(null);
        }
    }

    async function handleConfirmDelete() {
        if (!itemPendingDelete) return;
        setActionMessage("");
        setActionError("");
        setIsDeleting(true);

        try {
            const data = await itemService.deleteItem(itemPendingDelete.id);
            setActionMessage(data.message || "Report deleted successfully.");
            setItemPendingDelete(null);
            await fetchMyItems();
        } catch (error) {
            setActionError(getApiErrorMessage(error, "Could not delete report."));
            setItemPendingDelete(null);
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="container page-section">
            <div className="page-header">
                <div>
                    <h1>My Reports</h1>
                    <p className="muted-text">
                        Manage your lost and found listings or mark items resolved.
                    </p>
                </div>
                <div className="hero-actions">
                    <Link to="/report?type=lost" className="btn btn-secondary btn-sm">
                        Report Lost
                    </Link>
                    <Link to="/report?type=found" className="btn btn-primary btn-sm">
                        Report Found
                    </Link>
                </div>
            </div>

            <div
                className="quick-type-tabs"
                style={{ marginBottom: "0.85rem", maxWidth: "320px" }}
                role="group"
                aria-label="Filter your reports by status"
            >
                {[
                    { value: "all", label: "All" },
                    { value: "open", label: "Open" },
                    { value: "resolved", label: "Resolved" },
                ].map((tab) => (
                    <button
                        key={tab.value}
                        type="button"
                        className={`quick-tab${filters.status === tab.value ? " is-active" : ""}`}
                        onClick={() => handleFilterChange("status", tab.value)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <section className="card controls-card">
                <SearchBar
                    value={searchDraft}
                    onChange={setSearchDraft}
                    onSubmit={handleSearchSubmit}
                    onClear={handleSearchClear}
                    placeholder="Search your reports..."
                />

                <FilterPanel
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    onReset={handleResetFilters}
                    showStatusFilter
                />
            </section>

            <ErrorMessage message={errorMessage || actionError} onRetry={fetchMyItems} />

            {actionMessage && (
                <div className="success-message" role="status">
                    {actionMessage}
                </div>
            )}

            {isLoading ? (
                <ItemGridSkeleton count={6} />
            ) : items.length === 0 ? (
                <div className="card empty-state">
                    <h2>No reports found</h2>
                    <p className="muted-text">
                        {appliedSearch ||
                            filters.type ||
                            filters.category ||
                            debouncedLocation ||
                            filters.status !== "all"
                            ? "No reports match your current filters."
                            : "You have not posted any lost or found reports yet."}
                    </p>
                    <Link to="/report" className="btn btn-primary">
                        Post Your First Report
                    </Link>
                </div>
            ) : (
                <>
                    <div className="items-grid">
                        {items.map((item) => (
                            <ItemCard
                                key={item.id}
                                item={item}
                                showContactButton={false}
                                footerActions={
                                    <>
                                        <Link
                                            to={`/items/${item.id}/edit`}
                                            className="btn btn-secondary btn-sm"
                                        >
                                            Edit
                                        </Link>
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            disabled={busyItemId === item.id}
                                            onClick={() => handleToggleStatus(item)}
                                        >
                                            {busyItemId === item.id
                                                ? "Saving..."
                                                : item.status === "open"
                                                    ? "Resolve"
                                                    : "Reopen"}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            disabled={busyItemId === item.id}
                                            onClick={() => setItemPendingDelete(item)}
                                        >
                                            Delete
                                        </button>
                                    </>
                                }
                            />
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

            <ConfirmDialog
                isOpen={Boolean(itemPendingDelete)}
                title="Delete Report"
                message={
                    itemPendingDelete
                        ? `Are you sure you want to permanently delete "${itemPendingDelete.title}"? This action cannot be undone.`
                        : ""
                }
                confirmLabel="Delete Report"
                isLoading={isDeleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setItemPendingDelete(null)}
            />
        </div>
    );
}

export default MyReports;

