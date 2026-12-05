// ============================================================
// pages/Account.jsx -- Protected Account Profile Page
// ============================================================

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";

function Account() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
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
      const msg = `Session verified for ${freshUser.email}.`;
      setStatusMessage(msg);
      showToast(msg, "success");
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
    showToast("You have been logged out.", "info");
    navigate("/login");
  }

  return (
    <div className="container page-section">
      <div className="card form-card">
        <p className="page-eyebrow">Your Profile</p>
        <h1>Account Details</h1>
        <p className="muted-text">
          Signed-in session details verified with the Findly backend.
        </p>

        <ErrorMessage message={errorMessage} />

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
            Report Lost
          </Link>
          <Link to="/report?type=found" className="btn btn-secondary">
            Report Found
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleVerifySession}
            disabled={isRefreshing}
          >
            {isRefreshing ? "Verifying..." : "Verify Session"}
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
