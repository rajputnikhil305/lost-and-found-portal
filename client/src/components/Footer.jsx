// ============================================================
// components/Footer.jsx -- Findly Editorial Footer
// ============================================================

import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import "./Footer.css";

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand-col">
          <Link to="/" className="footer-brand-link">
            <BrandLogo />
          </Link>
          <p className="footer-tagline">
            A little help finding what matters. Built for campus communities to
            report, discover, and return misplaced belongings.
          </p>
        </div>

        <div className="footer-col">
          <h3 className="footer-heading">Explore</h3>
          <ul className="footer-list">
            <li>
              <Link to="/">Discover</Link>
            </li>
            <li>
              <Link to="/browse?type=lost">Lost Items</Link>
            </li>
            <li>
              <Link to="/browse?type=found">Found Items</Link>
            </li>
            <li>
              <Link to="/report">Report an Item</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3 className="footer-heading">Account &amp; Trust</h3>
          <ul className="footer-list">
            <li>
              <Link to="/my-reports">My Reports</Link>
            </li>
            <li>
              <Link to="/privacy">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/terms">Terms &amp; Conditions</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3 className="footer-heading">Community Desk</h3>
          <p className="footer-meta">
            Contact details shared on reports are used strictly for coordinating
            item returns in public campus spaces.
          </p>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>&copy; {year} Findly. A little help finding what matters.</p>
      </div>
    </footer>
  );
}

export default Footer;
