// ============================================================
// components/ContactDialog.jsx -- Authorized Contact Modal
// ============================================================

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage, itemService } from "../services/api";
import "./ContactDialog.css";
import ErrorMessage from "./ErrorMessage";

function ContactDialog({ isOpen, item, onClose }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [contactDetails, setContactDetails] = useState("");
  const [message, setMessage] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  if (!isOpen || !item) {
    return null;
  }

  const isLost = item.type === "lost";
  const reporter =
    item.createdBy && typeof item.createdBy === "object"
      ? item.createdBy
      : null;
  const reporterName = reporter?.name || "Campus Member";

  function handleClose() {
    setFieldError("");
    setServerError("");
    setSuccessMessage("");
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldError("");
    setServerError("");
    setSuccessMessage("");

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 5 || trimmedMsg.length > 500) {
      setFieldError("Message must be between 5 and 500 characters.");
      return;
    }

    setIsSending(true);
    try {
      const data = await itemService.sendContactMessage(item.id, {
        contactDetails: contactDetails.trim(),
        message: trimmedMsg,
      });
      const msg =
        data.message ||
        "Your message and contact details were sent to the reporter.";
      setSuccessMessage(msg);
      showToast(msg, "success");
      setMessage("");
      setContactDetails("");
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Could not send your contact message.")
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <div
        className="card contact-dialog-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-dialog-title"
      >
        <div className="contact-dialog-header">
          <div>
            <h2 id="contact-dialog-title">
              {isLost ? "I Found This Item" : "This Item Is Mine"}
            </h2>
            <p className="muted-text" style={{ marginBottom: 0 }}>
              {item.title} ({item.location})
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleClose}
          >
            Close
          </button>
        </div>

        <div className="contact-reporter-box">
          <p className="contact-reporter-label">
            {isLost ? "Reported Lost By" : "Reported Found By"}
          </p>
          <p className="contact-reporter-name" style={{ marginBottom: 0 }}>
            {reporterName}
          </p>
          <span className="field-hint" style={{ marginTop: "0.2rem" }}>
            Messages are delivered securely to the report owner. Personal contact
            information is kept private until pickup is coordinated.
          </span>
        </div>

        <div className="contact-divider">
          {isAuthenticated ? (
            <form onSubmit={handleSubmit} noValidate>
              <p className="muted-text">
                Sending as <strong>{user.name}</strong>. The report owner will
                receive your message and registered contact details on their
                report page.
              </p>

              <ErrorMessage message={serverError} />

              {successMessage && (
                <div className="success-message" role="status">
                  {successMessage}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="contact-details-input">
                  Preferred Pickup Spot or Contact Note (optional)
                </label>
                <input
                  id="contact-details-input"
                  type="text"
                  value={contactDetails}
                  onChange={(e) => setContactDetails(e.target.value)}
                  placeholder="e.g. Left at Library Front Desk, or alternate contact"
                  maxLength={120}
                  disabled={isSending}
                />
              </div>

              <div className="form-group">
                <label htmlFor="contact-message-input">Message</label>
                <textarea
                  id="contact-message-input"
                  rows={3}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldError) setFieldError("");
                  }}
                  placeholder={
                    isLost
                      ? "Share where you found the item and where it can be picked up safely."
                      : "Describe identifying details (color, stickers, contents) so the finder can verify ownership."
                  }
                  maxLength={500}
                  disabled={isSending}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={
                    fieldError ? "contact-msg-error" : undefined
                  }
                  required
                />
                {fieldError && (
                  <p id="contact-msg-error" className="inline-error" role="alert">
                    {fieldError}
                  </p>
                )}
              </div>

              <div className="dialog-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClose}
                  disabled={isSending}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSending}
                >
                  {isSending ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          ) : (
            <div className="contact-login-prompt">
              <p className="muted-text">
                Log in to send a verified contact message to {reporterName}. This
                keeps community member contact details private from public view.
              </p>
              <Link
                to="/login"
                state={{ from: location }}
                className="btn btn-primary btn-sm"
                onClick={handleClose}
              >
                Log In to Contact Reporter
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ContactDialog;
