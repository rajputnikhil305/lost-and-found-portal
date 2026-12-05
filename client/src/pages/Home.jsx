// ============================================================
// pages/Home.jsx -- Findly Editorial Homepage
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import heroBelongingsImg from "../assets/hero-belongings.jpg";
import heroDetailImg from "../assets/hero-detail.jpg";
import CategoryIcon from "../components/CategoryIcon";
import ErrorMessage from "../components/ErrorMessage";
import ItemCard from "../components/ItemCard";
import { ItemGridSkeleton } from "../components/LoadingSkeleton";
import { ITEM_CATEGORIES } from "../constants/itemOptions";
import { getApiErrorMessage, itemService } from "../services/api";
import "./Home.css";

const FEATURED_CATEGORIES = [
  {
    value: "electronics",
    label: "Electronics",
    hint: "Chargers, laptops, headphones",
  },
  {
    value: "bags",
    label: "Bags & Backpacks",
    hint: "Backpacks, totes, laptop sleeves",
  },
  {
    value: "documents",
    label: "Documents",
    hint: "Student IDs, cards, folders",
  },
  {
    value: "accessories",
    label: "Accessories",
    hint: "Glasses, watches, jewelry",
  },
  {
    value: "books",
    label: "Books & Stationery",
    hint: "Notebooks, textbooks, cases",
  },
  {
    value: "other",
    label: "Other",
    hint: "Keys, bottles, everyday items",
  },
];

function Home() {
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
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
        limit: 5,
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

  function handleHeroSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) {
      params.set("search", searchTerm.trim());
    }
    if (selectedCategory) {
      params.set("category", selectedCategory);
    }
    const qs = params.toString();
    navigate(qs ? `/browse?${qs}` : "/browse");
  }

  return (
    <div className="home-page">
      {/* SECTION 2: HERO */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">Findly Campus Community</p>
            <h1 className="hero-title">
              Lost something?
              <br />
              Let&apos;s bring it home.
            </h1>
            <p className="hero-subtitle">
              From forgotten essentials to misplaced memories, help your campus
              community reconnect with what matters.
            </p>

            <form
              className="hero-search-bar"
              onSubmit={handleHeroSearch}
              role="search"
              aria-label="Search lost and found items"
            >
              <div className="hero-search-field">
                <label htmlFor="hero-search-input" className="sr-only">
                  Search by item name
                </label>
                <input
                  id="hero-search-input"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by item name (e.g. wallet, keys, headphones)"
                  maxLength={100}
                />
              </div>

              <div className="hero-category-field">
                <label htmlFor="hero-category-select" className="sr-only">
                  Category
                </label>
                <select
                  id="hero-category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary hero-search-btn">
                Search
              </button>
            </form>

            <div className="hero-quick-links">
              <Link to="/report?type=lost" className="btn btn-secondary">
                Report Lost Item
              </Link>
              <Link to="/report?type=found" className="btn btn-coral">
                Report Found Item
              </Link>
            </div>
          </div>

          <div className="hero-visual" aria-label="Everyday campus belongings">
            <div className="hero-photo-primary">
              <img
                src={heroBelongingsImg}
                alt="Everyday belongings including a leather wallet, brass keys, water bottle, headphones, and canvas backpack"
              />
            </div>

            <div className="hero-photo-secondary">
              <img
                src={heroDetailImg}
                alt="Olive canvas backpack beside a hardcover notebook and glasses on a wooden study table"
              />
            </div>

            <aside className="hero-community-note">
              <span className="hero-note-dot" aria-hidden="true" />
              <div>
                <strong>A little help finding what matters.</strong>
                <p>
                  Every returned item starts with a classmate taking a moment to
                  post what they spotted.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION 3: CATEGORY EXPLORER */}
      <section className="home-band home-categories-band">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <p className="page-eyebrow">Browse by Category</p>
              <h2>Explore campus belongings</h2>
            </div>
            <Link to="/browse" className="section-text-link">
              View all open listings &rarr;
            </Link>
          </div>

          <div className="category-tiles-grid">
            {FEATURED_CATEGORIES.map((cat) => (
              <Link
                key={cat.value}
                to={`/browse?category=${cat.value}`}
                className="category-tile"
              >
                <span className="category-tile-icon">
                  <CategoryIcon category={cat.value} size={22} />
                </span>
                <div className="category-tile-text">
                  <h3>{cat.label}</h3>
                  <p>{cat.hint}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: RECENTLY REPORTED ITEMS */}
      <section className="home-band">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <p className="page-eyebrow">Live Campus Feed</p>
              <h2>Recently reported items</h2>
            </div>
            <div className="section-heading-actions">
              <Link to="/browse?type=lost" className="btn btn-secondary btn-sm">
                Lost Items
              </Link>
              <Link
                to="/browse?type=found"
                className="btn btn-secondary btn-sm"
              >
                Found Items
              </Link>
            </div>
          </div>

          <ErrorMessage message={errorMessage} onRetry={loadRecentReports} />

          {isLoading ? (
            <ItemGridSkeleton count={5} />
          ) : recentItems.length === 0 ? (
            <div className="card empty-state">
              <span className="empty-state-icon">
                <CategoryIcon category="other" size={24} />
              </span>
              <h3>No open reports yet</h3>
              <p className="muted-text">
                When campus members post lost or found items, the latest open
                reports will appear here automatically.
              </p>
              <Link to="/report" className="btn btn-primary">
                Post the First Report
              </Link>
            </div>
          ) : (
            <div className="items-grid">
              {recentItems.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  variant={index === 0 ? "featured" : "default"}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: HOW IT WORKS */}
      <section className="home-band home-steps-band">
        <div className="container">
          <div className="steps-header">
            <p className="page-eyebrow">Simple by Design</p>
            <h2>How Findly works</h2>
          </div>

          <div className="editorial-steps-grid">
            <article className="editorial-step-card">
              <span className="editorial-step-num">01</span>
              <h3>Report it</h3>
              <p>
                Tell the community what you lost or found with the location,
                date, and a clear photo.
              </p>
            </article>

            <article className="editorial-step-card">
              <span className="editorial-step-num">02</span>
              <h3>Discover it</h3>
              <p>
                Search reports by keyword and filter by category, report type,
                or campus building.
              </p>
            </article>

            <article className="editorial-step-card">
              <span className="editorial-step-num">03</span>
              <h3>Reunite</h3>
              <p>
                Connect with the owner or finder directly to return the item and
                mark the report resolved.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* SECTION 6: COMMUNITY MESSAGE */}
      <section className="home-band home-community-band">
        <div className="container">
          <div className="community-editorial-box">
            <p className="page-eyebrow">Built for Campus Neighbors</p>
            <h2>Small acts of kindness. Big moments of relief.</h2>
            <p className="community-editorial-copy">
              A misplaced laptop charger before an exam, a set of dorm keys left
              in a study lounge, or a wallet dropped along the walkway can turn
              an entire week upside down. Taking a minute to post what you found
              gives someone a clear place to look first.
            </p>
            <div className="hero-quick-links">
              <Link to="/report?type=found" className="btn btn-primary">
                Share a Found Item
              </Link>
              <Link to="/browse" className="btn btn-secondary">
                Browse Open Reports
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
