// ============================================================
// components/Navbar.jsx -- Minimal Top Header + Mobile Bottom Nav
// ============================================================

import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="navbar-brand">
            <span className="navbar-brand-mark" aria-hidden="true">
              LF
            </span>
            <span>Lost &amp; Found</span>
          </Link>

          {/* Desktop navigation */}
          <nav className="navbar-desktop-links" aria-label="Main navigation">
            <NavLink to="/" end className="nav-link">
              Home
            </NavLink>
            <NavLink to="/browse" className="nav-link">
              Browse Items
            </NavLink>
            <NavLink to="/report" className="nav-link">
              Report Item
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink to="/my-reports" className="nav-link">
                  My Reports
                </NavLink>
                <NavLink to="/account" className="nav-link">
                  Profile ({user.name})
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-secondary btn-sm nav-cta"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-link">
                  Login
                </NavLink>
                <Link to="/register" className="btn btn-primary btn-sm nav-cta">
                  Register
                </Link>
              </>
            )}
          </nav>

          {/* Compact mobile top-right auth action */}
          <div className="navbar-mobile-auth">
            {isAuthenticated ? (
              <Link to="/account" className="btn btn-secondary btn-sm">
                Profile
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Thumb-friendly bottom navigation bar for phones */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/" end className="mobile-nav-item">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
          </svg>
          <span>Home</span>
        </NavLink>

        <NavLink to="/browse" className="mobile-nav-item">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 4a7 7 0 1 0 4.4 12.45l4.07 4.08 1.41-1.42-4.07-4.07A7 7 0 0 0 11 4Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" />
          </svg>
          <span>Browse</span>
        </NavLink>

        <NavLink to="/report" className="mobile-nav-item">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z" />
          </svg>
          <span>Report</span>
        </NavLink>

        {isAuthenticated ? (
          <NavLink to="/my-reports" className="mobile-nav-item">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm2 4v2h10V8H7Zm0 4v2h10v-2H7Zm0 4v2h7v-2H7Z" />
            </svg>
            <span>Mine</span>
          </NavLink>
        ) : (
          <NavLink to="/register" className="mobile-nav-item">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.87 0-7 2.01-7 4.5V20h14v-1.5c0-2.49-3.13-4.5-7-4.5Z" />
            </svg>
            <span>Join</span>
          </NavLink>
        )}
      </nav>
    </>
  );
}

export default Navbar;
