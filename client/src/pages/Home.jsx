// ============================================================
// pages/Home.jsx -- Home Page
// ============================================================

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Home() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="container page-section">
      <section className="card welcome-card">
        <h1>Campus Lost and Found Portal</h1>
        <p className="muted-text">
          Report lost belongings, post items found on campus, and mark reports
          as resolved once returned.
        </p>

        <div className="action-row">
          {isAuthenticated ? (
            <Link to="/account" className="btn btn-primary">
              Go to Account ({user.name})
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary">
                Create Account
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Log In
              </Link>
            </>
          )}
        </div>
      </section>

      <div className="placeholder-grid">
        <section className="card">
          <h2>Lost Items</h2>
          <p className="muted-text">
            Reports for misplaced items on campus will appear here once item
            listings are added in the next phase.
          </p>
        </section>

        <section className="card">
          <h2>Found Items</h2>
          <p className="muted-text">
            Reports for items turned in or found around campus will appear here
            once item listings are added in the next phase.
          </p>
        </section>
      </div>
    </div>
  );
}

export default Home;

