// ============================================================
// components/Navbar.jsx -- Findly Navigation & Mobile Menu
// ============================================================

import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import BrandLogo from "./BrandLogo";
import "./Navbar.css";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const activeType = searchParams.get("type");
  const isLostActive = location.pathname === "/browse" && activeType === "lost";
  const isFoundActive =
    location.pathname === "/browse" && activeType === "found";

  function closeMenu() {
    setIsDrawerOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
    showToast("You have been logged out.", "info");
    navigate("/login");
  }

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="navbar-brand" onClick={closeMenu}>
            <BrandLogo />
          </Link>

          <nav className="navbar-desktop-links" aria-label="Main navigation">
            <NavLink to="/" end className="nav-link">
              Discover
            </NavLink>

            <Link
              to="/browse?type=lost"
              className={`nav-link${isLostActive ? " active" : ""}`}
            >
              Lost Items
            </Link>

            <Link
              to="/browse?type=found"
              className={`nav-link${isFoundActive ? " active" : ""}`}
            >
              Found Items
            </Link>

            {isAuthenticated && (
              <NavLink to="/my-reports" className="nav-link">
                My Reports
              </NavLink>
            )}
          </nav>

          <div className="navbar-desktop-actions">
            <Link to="/report" className="btn btn-primary btn-sm">
              Report an Item
            </Link>

            {isAuthenticated ? (
              <>
                <NavLink to="/account" className="nav-link nav-profile-link">
                  {user.name}
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-secondary btn-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-link">
                  Login
                </NavLink>
                <Link to="/register" className="btn btn-secondary btn-sm">
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="navbar-menu-btn"
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
          >
            {isDrawerOpen ? "Close" : "Menu"}
          </button>
        </div>

        {isDrawerOpen && (
          <nav
            id="mobile-nav-drawer"
            className="mobile-nav-drawer"
            aria-label="Mobile menu"
          >
            <div className="container mobile-drawer-inner">
              <NavLink to="/" end className="mobile-drawer-link" onClick={closeMenu}>
                Discover
              </NavLink>
              <Link
                to="/browse?type=lost"
                className={`mobile-drawer-link${isLostActive ? " active" : ""}`}
                onClick={closeMenu}
              >
                Lost Items
              </Link>
              <Link
                to="/browse?type=found"
                className={`mobile-drawer-link${isFoundActive ? " active" : ""}`}
                onClick={closeMenu}
              >
                Found Items
              </Link>
              {isAuthenticated && (
                <NavLink
                  to="/my-reports"
                  className="mobile-drawer-link"
                  onClick={closeMenu}
                >
                  My Reports
                </NavLink>
              )}

              <div className="mobile-drawer-actions">
                <Link
                  to="/report"
                  className="btn btn-primary btn-full"
                  onClick={closeMenu}
                >
                  Report an Item
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/account"
                      className="btn btn-secondary btn-full"
                      onClick={closeMenu}
                    >
                      Profile ({user.name})
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary btn-full"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <div className="mobile-drawer-auth-row">
                    <Link
                      to="/login"
                      className="btn btn-secondary"
                      onClick={closeMenu}
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="btn btn-secondary"
                      onClick={closeMenu}
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <nav className="mobile-bottom-nav" aria-label="Quick phone navigation">
        <NavLink to="/" end className="mobile-nav-item" onClick={closeMenu}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
          </svg>
          <span>Discover</span>
        </NavLink>

        <NavLink to="/browse" className="mobile-nav-item" onClick={closeMenu}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 4a7 7 0 1 0 4.4 12.45l4.07 4.08 1.41-1.42-4.07-4.07A7 7 0 0 0 11 4Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" />
          </svg>
          <span>Browse</span>
        </NavLink>

        <NavLink to="/report" className="mobile-nav-item" onClick={closeMenu}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z" />
          </svg>
          <span>Report</span>
        </NavLink>

        {isAuthenticated ? (
          <NavLink
            to="/my-reports"
            className="mobile-nav-item"
            onClick={closeMenu}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm2 4v2h10V8H7Zm0 4v2h10v-2H7Zm0 4v2h7v-2H7Z" />
            </svg>
            <span>My Reports</span>
          </NavLink>
        ) : (
          <NavLink to="/login" className="mobile-nav-item" onClick={closeMenu}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.87 0-7 2.01-7 4.5V20h14v-1.5c0-2.49-3.13-4.5-7-4.5Z" />
            </svg>
            <span>Login</span>
          </NavLink>
        )}
      </nav>
    </>
  );
}

export default Navbar;
