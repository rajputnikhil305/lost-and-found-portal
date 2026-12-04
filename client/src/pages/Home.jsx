// ============================================================
// pages/Home.jsx -- Welcoming Homepage & Recent Campus Reports
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import SearchBar from "../components/SearchBar";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage, itemService } from "../services/api";
import "./Home.css";

function Home() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [quickSearch, setQuickSearch] = useState("");
  const [recentItems, setRecentItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadRecentReports = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await itemService.getItems({
        sort: "newest",
        page: 1,
        limit: 6,
      });
      setRecentItems(data.items || []);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Could not load recent reports.")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecentReports();
  }, [loadRecentReports]);

  function handleQuickSearchSubmit() {
    const trimmed = quickSearch.trim();
    if (!trimmed) {
      navigate("/browse");
      return;
    }
    navigate(`/browse?search=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="container page-section">
      <section className="card hero-card">
        <p className="hero-eyebrow">Campus Community Lost &amp; Found</p>
        <h1>Reunite with misplaced belongings across campus</h1>
        <p className="hero-lead">
          Post a report when you misplace an item or turn something in, search
          active listings by keyword or building, and coordinate directly with
          the reporter.
        </p>

        <div className="hero-actions">
          <Link to="/browse" className="btn btn-primary">
            Browse All Reports
          </Link>
          <Link to="/report?type=lost" className="btn btn-secondary">
            Report Lost Item
          </Link>
          <Link to="/report?type=found" className="btn btn-secondary">
            Report Found Item
          </Link>
          {!isAuthenticated && (
            <Link to="/register" className="btn btn-secondary">
              Create an Account
            </Link>
          )}
        </div>

        <div className="steps-grid">
          <div className="step-item">
            <span className="step-number">Step 1</span>
            <h2>Post a Lost or Found Report</h2>
            <p>
              Describe the item, where it was last seen or found, and attach a
              clear photo to help verify ownership.
            </p>
          </div>
          <div className="step-item">
            <span className="step-number">Step 2</span>
            <h2>Search and Filter Listings</h2>
            <p>
              Filter open reports by Lost or Found, item category, and campus
              location without scrolling through irrelevant posts.
            </p>
          </div>
          <div className="step-item">
            <span className="step-number">Step 3</span>
            <h2>Contact &amp; Mark Resolved</h2>
            <p>
              Reach out using the reporter email on the detail page and mark
              your own listing as resolved once returned.
            </p>
          </div>
        </div>
      </section>

      <section className="home-quick-search">
        <SearchBar
          value={quickSearch}
          onChange={setQuickSearch}
          onSubmit={handleQuickSearchSubmit}
          onClear={() => setQuickSearch("")}
          placeholder="Search recent lost or found items (e.g. calculator, keys, library)..."
        />
      </section>

      <section>
        <div className="section-header">
          <h2>Recent Open Reports</h2>
          <Link to="/browse" className="btn btn-secondary btn-sm">
            View All &amp; Filter
          </Link>
        </div>

        <ErrorMessage message={errorMessage} onRetry={loadRecentReports} />

        {isLoading ? (
          <ItemGridSkeleton count={6} />
        ) : recentItems.length === 0 ? (
          <div className="card empty-state">
            <h3>No open reports yet</h3>
            <p className="muted-text">
              When campus members report lost or found belongings, the latest
              open reports appear here.
            </p>
            <Link to="/report" className="btn btn-primary">
              Report an Item
            </Link>
          </div>
        ) : (
          <div className="items-grid">
            {recentItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Home;
