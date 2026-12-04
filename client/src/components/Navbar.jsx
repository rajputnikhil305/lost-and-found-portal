// ============================================================
// components/Navbar.jsx -- Responsive Top Navigation Bar
// ============================================================

import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <span className="navbar-brand-mark" aria-hidden="true">
            LF
          </span>
          <span>Lost and Found Portal</span>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-expanded={isMenuOpen}
          aria-controls="main-nav-links"
          onClick={() => setIsMenuOpen((prev) => !prev)}
        >
          {isMenuOpen ? "Close" : "Menu"}
        </button>

        <nav
          id="main-nav-links"
          className={`navbar-links${isMenuOpen ? " is-open" : ""}`}
          aria-label="Main navigation"
        >
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Home
          </NavLink>

          <NavLink to="/browse" className="nav-link" onClick={closeMenu}>
            Browse Items
          </NavLink>

          <NavLink to="/report" className="nav-link" onClick={closeMenu}>
            Report Item
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink
                to="/my-reports"
                className="nav-link"
                onClick={closeMenu}
              >
                My Reports
              </NavLink>
              <NavLink to="/account" className="nav-link" onClick={closeMenu}>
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
              <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                Login
              </NavLink>
              <Link
                to="/register"
                className="btn btn-primary btn-sm nav-cta"
                onClick={closeMenu}
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
