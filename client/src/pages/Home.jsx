// ============================================================
// pages/Home.jsx -- Minimal Phone-First Homepage
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import SearchBar from "../components/SearchBar";
import { getApiErrorMessage, itemService } from "../services/api";
import "./Home.css";

function Home() {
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
        <p className="hero-eyebrow">Campus Lost &amp; Found</p>
        <h1>Lost something? Found something?</h1>
        <p className="hero-lead">
          Post a quick report with location and photo, or search active campus
          listings to contact the owner or finder.
        </p>

        <div className="hero-actions">
          <Link to="/report?type=lost" className="btn btn-secondary">
            Report Lost
          </Link>
          <Link to="/report?type=found" className="btn btn-primary">
            Report Found
          </Link>
        </div>
      </section>

      <section className="home-quick-search">
        <SearchBar
          value={quickSearch}
          onChange={setQuickSearch}
          onSubmit={handleQuickSearchSubmit}
          onClear={() => setQuickSearch("")}
          placeholder="Search items (e.g. keys, wallet, charger)..."
        />
      </section>

      <section>
        <div className="section-header">
          <h2>Recent Open Reports</h2>
          <Link to="/browse" className="btn btn-secondary btn-sm">
            See All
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
            <Link to="/report?type=lost" className="btn btn-primary">
              Post First Report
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

      <section className="card how-it-works-card">
        <h2>How It Works</h2>
        <div className="steps-grid">
          <div className="step-item">
            <span className="step-number">1</span>
            <div>
              <h3>Report</h3>
              <p>
                Post a Lost or Found item with location, date, and an optional
                photo.
              </p>
            </div>
          </div>
          <div className="step-item">
            <span className="step-number">2</span>
            <div>
              <h3>Connect</h3>
              <p>
                Tap I Found This or This Is Mine on any card to message or email
                directly.
              </p>
            </div>
          </div>
          <div className="step-item">
            <span className="step-number">3</span>
            <div>
              <h3>Resolve</h3>
              <p>
                Mark your report as resolved once the item has been returned.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
