// ============================================================
// components/ProtectedRoute.jsx -- Frontend Route Guard
// ============================================================
//
// PURPOSE:
//   Wraps pages that require a signed-in user. If the user is
//   not logged in, redirects them to /login while remembering
//   which page they originally wanted to open.
//
// SECURITY NOTE:
//   Frontend route guards only improve user experience.
//   Anyone can inspect or bypass client-side JavaScript, so
//   protected data and mutations are always enforced on the
//   Express backend by authMiddleware.js.
// ============================================================

import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container page-section">
        <div className="card">
          <p className="muted-text">Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;

