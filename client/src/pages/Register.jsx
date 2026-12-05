// ============================================================
// pages/Register.jsx -- Split-Screen Editorial Registration
// ============================================================

import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import authCampusImg from "../assets/auth-campus.jpg";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../services/api";
import "./AuthPages.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Register() {
  const { register, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/my-reports" replace />;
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
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      errors.name = "Name must be between 2 and 60 characters.";
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }
    if (formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    }
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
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
      const result = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      showToast(result.message || "Account created successfully.", "success");
      navigate("/my-reports", { replace: true });
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Registration failed. Please try again.")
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
            <p className="page-eyebrow">Join the Findly community</p>
            <h2>Help a neighbor find what they misplaced.</h2>
            <p>
              Create a free account to post lost or found items, attach photos,
              and coordinate safe pickups on campus.
            </p>
          </div>

          <div className="auth-visual-note">
            Passwords are encrypted with one-way hashing before saving. Never
            share sensitive ID numbers in public item photos.
          </div>
        </aside>

        <div className="auth-form-panel">
          <p className="page-eyebrow">Get Started</p>
          <h1>Create an Account</h1>
          <p className="muted-text">
            Register with your name and email address.
          </p>

          <ErrorMessage message={serverError} />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "register-name-error" : undefined
                }
                required
              />
              {fieldErrors.name && (
                <p
                  id="register-name-error"
                  className="inline-error"
                  role="alert"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-email">Email Address</label>
              <input
                id="register-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "register-email-error" : undefined
                }
                required
              />
              {fieldErrors.email && (
                <p
                  id="register-email-error"
                  className="inline-error"
                  role="alert"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password
                    ? "register-password-error"
                    : "register-password-hint"
                }
                required
              />
              <span id="register-password-hint" className="field-hint">
                Minimum 6 characters.
              </span>
              {fieldErrors.password && (
                <p
                  id="register-password-error"
                  className="inline-error"
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-confirm-password">Confirm Password</label>
              <input
                id="register-confirm-password"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? "register-confirm-error"
                    : undefined
                }
                required
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="register-confirm-error"
                  className="inline-error"
                  role="alert"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
