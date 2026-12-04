// ============================================================
// pages/Account.jsx -- Protected Account Page
// ============================================================
//
// PURPOSE:
//   Wrapped in <ProtectedRoute> in App.jsx. Demonstrates real
//   JWT verification via GET /api/auth/me and logout handling.
// ============================================================

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";

function Account() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function handleVerifySession() {
    setStatusMessage("");
    setErrorMessage("");
    setIsRefreshing(true);

    try {
      const freshUser = await refreshUser();
      setStatusMessage(
        `Session verified with backend for ${freshUser.email}.`
      );
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Could not verify current session.")
      );
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="container page-section">
      <div className="card">
        <h1>Account Profile</h1>
        <p className="muted-text">
          This page is protected. Your user details are loaded from the backend
          using your JWT token.
        </p>

        {errorMessage && (
          <div className="error-message" role="alert">
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="success-message" role="status">
            {statusMessage}
          </div>
        )}

        <dl className="profile-details">
          <div className="profile-row">
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div className="profile-row">
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="profile-row">
            <dt>User ID</dt>
            <dd className="monospace">{user.id}</dd>
          </div>
        </dl>

        <div className="action-row">
          <Link to="/my-reports" className="btn btn-secondary">
            View My Reports
          </Link>

          <Link to="/report?type=lost" className="btn btn-secondary">
            Report Lost Item
          </Link>

          <Link to="/report?type=found" className="btn btn-secondary">
            Report Found Item
          </Link>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleVerifySession}
            disabled={isRefreshing}
          >
            {isRefreshing ? "Verifying..." : "Verify Session with Server"}
          </button>

          <button
            type="button"
            className="btn btn-danger"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default Account;

