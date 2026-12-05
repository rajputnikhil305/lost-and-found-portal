// ============================================================
// pages/Login.jsx -- Split-Screen Editorial Login Page
// ============================================================

import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import authCampusImg from "../assets/auth-campus.jpg";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import "./AuthPages.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath = location.state?.from?.pathname || "/my-reports";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
    }
  }

  function validateForm() {
    const errors = {};
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!formData.password) {
      errors.password = "Password is required.";
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const data = await login({
        email: formData.email.trim(),
        password: formData.password,
      });
      showToast(`Welcome back, ${data.user.name}.`, "success");
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Login failed. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container page-section">
      <div className="auth-split-shell">
        <aside className="auth-visual-panel">
          <div className="auth-visual-photo">
            <img
              src={authCampusImg}
              alt="Canvas tote bag, steel bottle, notebook, and brass keys on a sunlit campus study bench"
            />
          </div>

          <div className="auth-visual-copy">
            <p className="page-eyebrow">Welcome back to Findly</p>
            <h2>A little help finding what matters.</h2>
            <p>
              Sign in to post new lost or found reports, reply to campus
              neighbors, and mark items returned.
            </p>
          </div>

          <div className="auth-visual-note">
            Your email is only shared on reports you publish or messages you
            send so owners and finders can coordinate returns.
          </div>
        </aside>

        <div className="auth-form-panel">
          <p className="page-eyebrow">Account Access</p>
          <h1>Log In</h1>
          <p className="muted-text">
            Enter your credentials to manage your reports.
          </p>

          <ErrorMessage message={serverError} />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "login-email-error" : undefined
                }
                required
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="inline-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "login-password-error" : undefined
                }
                required
              />
              {fieldErrors.password && (
                <p
                  id="login-password-error"
                  className="inline-error"
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Log In"}
            </button>
          </form>

          <p className="auth-footer">
            New to Findly? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
