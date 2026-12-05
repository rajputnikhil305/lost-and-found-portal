// ============================================================
// pages/ItemDetails.jsx -- Findly Marketplace Product Detail Page
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import CategoryIcon from "../components/CategoryIcon";
import ConfirmDialog from "../components/ConfirmDialog";
import ContactDialog from "../components/ContactDialog";
import ErrorMessage from "../components/ErrorMessage";
import { ItemDetailSkeleton } from "../components/LoadingSkeleton";
import StatusBadge from "../components/StatusBadge";
import {
  formatCategoryLabel,
  formatDisplayDate,
} from "../constants/itemOptions";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage, itemService } from "../services/api";
import "./ItemDetails.css";

function ItemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [contactsError, setContactsError] = useState("");
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState(
    () => location.state?.flashMessage || ""
  );
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState(null);

  const loadItem = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await itemService.getItemById(id);
      setItem(data.item);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Could not load item report details.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const ownerId =
    item?.createdBy && typeof item.createdBy === "object"
      ? item.createdBy.id
      : item?.createdBy;
  const isOwner = Boolean(isAuthenticated && user && ownerId === user.id);

  useEffect(() => {
    let isMounted = true;

    async function loadContacts() {
      if (!item || !isOwner) {
        if (isMounted) setContacts([]);
        return;
      }

      setIsLoadingContacts(true);
      setContactsError("");
      try {
        const data = await itemService.getItemContacts(item.id);
        if (isMounted) {
          setContacts(data.contacts || []);
        }
      } catch (error) {
        if (isMounted) {
          setContactsError(
            getApiErrorMessage(error, "Could not load contact messages.")
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingContacts(false);
        }
      }
    }

    loadContacts();

    return () => {
      isMounted = false;
    };
  }, [item, isOwner]);

  async function handleToggleStatus() {
    if (!item) return;
    setActionError("");
    setActionSuccess("");
    setIsUpdatingStatus(true);

    const nextStatus = item.status === "open" ? "resolved" : "open";
    try {
      const data = await itemService.updateItemStatus(item.id, nextStatus);
      setItem(data.item);
      const msg = data.message || `Item marked as ${nextStatus}.`;
      setActionSuccess(msg);
      showToast(msg, "success");
    } catch (error) {
      const msg = getApiErrorMessage(error, "Could not update item status.");
      setActionError(msg);
      showToast(msg, "error");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleConfirmDelete() {
    if (!item) return;
    setActionError("");
    setIsDeleting(true);

    try {
      const data = await itemService.deleteItem(item.id);
      setIsDeleteDialogOpen(false);
      showToast(data.message || "Report deleted successfully.", "success");
      navigate("/my-reports", { replace: true });
    } catch (error) {
      const msg = getApiErrorMessage(
        error,
        "Could not delete this item report."
      );
      setActionError(msg);
      showToast(msg, "error");
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="container page-section">
        <ItemDetailSkeleton />
      </div>
    );
  }

  if (errorMessage || !item) {
    return (
      <div className="container page-section">
        <ErrorMessage
          message={errorMessage || "Item report not found."}
          onRetry={loadItem}
        />
        <Link to="/browse" className="btn btn-secondary">
          Back to Browse Items
        </Link>
      </div>
    );
  }

  const isLost = item.type === "lost";
  const isResolved = item.status === "resolved";
  const canContact = !isOwner && !isResolved;
  const hasImage = Boolean(item.imageUrl) && failedImageUrl !== item.imageUrl;
  const reporterName =
    item.createdBy && typeof item.createdBy === "object"
      ? item.createdBy.name
      : "Campus Member";

  return (
    <div className="container page-section">
      <div className="detail-top-bar">
        <Link to="/browse" className="back-link">
          &larr; Back to Browse Items
        </Link>
        <span className="detail-top-meta">
          Reported {formatDisplayDate(item.createdAt)}
        </span>
      </div>

      <article className="card detail-card">
        <div className="detail-layout">
          {/* Left Column: Large Product Photograph */}
          <div className="detail-media-column">
            <div className="detail-media">
              {hasImage ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="detail-image"
                  onError={() => setFailedImageUrl(item.imageUrl)}
                />
              ) : (
                <div className="detail-no-image">
                  <span className="item-card-placeholder-icon">
                    <CategoryIcon category={item.category} size={30} />
                  </span>
                  <span>No photo uploaded for this listing</span>
                </div>
              )}
              <div className="detail-media-badge">
                <StatusBadge
                  label={isLost ? "Lost Item" : "Found Item"}
                  variant={isLost ? "lost" : "found"}
                />
              </div>
            </div>

            {hasImage && (
              <p className="detail-media-caption">
                Uploaded photograph helps verify item characteristics before
                handoff.
              </p>
            )}
          </div>

          {/* Right Column: Title, Specs & Ownership Interaction */}
          <div className="detail-content">
            <div className="detail-badge-header">
              <span className="detail-category-chip">
                <CategoryIcon category={item.category} size={14} />
                <span>{formatCategoryLabel(item.category)}</span>
              </span>
              <StatusBadge
                label={isResolved ? "Resolved" : "Open Report"}
                variant={isResolved ? "resolved" : "open"}
              />
            </div>

            <h1>{item.title}</h1>
            <p className="detail-description">{item.description}</p>

            <dl className="detail-specs-grid">
              <div className="detail-spec-item">
                <dt>Campus Location</dt>
                <dd>{item.location}</dd>
              </div>
              <div className="detail-spec-item">
                <dt>{isLost ? "Date Lost" : "Date Found"}</dt>
                <dd>{formatDisplayDate(item.dateLostOrFound)}</dd>
              </div>
              <div className="detail-spec-item">
                <dt>Category</dt>
                <dd>{formatCategoryLabel(item.category)}</dd>
              </div>
              <div className="detail-spec-item">
                <dt>Posted By</dt>
                <dd>{reporterName}</dd>
              </div>
              <div className="detail-spec-item">
                <dt>Date Reported</dt>
                <dd>{formatDisplayDate(item.createdAt)}</dd>
              </div>
              <div className="detail-spec-item">
                <dt>Report Status</dt>
                <dd>{isResolved ? "Resolved (Returned)" : "Active / Open"}</dd>
              </div>
            </dl>

            <ErrorMessage message={actionError} />

            {actionSuccess && (
              <div className="success-message" role="status">
                {actionSuccess}
              </div>
            )}

            {canContact && (
              <div className="detail-action-callout">
                <div>
                  <h3>
                    {isLost
                      ? "Spotted this item on campus?"
                      : "Does this belong to you?"}
                  </h3>
                  <p className="muted-text" style={{ marginBottom: 0 }}>
                    {isLost
                      ? `Send a verified message to ${reporterName} to arrange a safe campus handoff.`
                      : `Message ${reporterName} with identifying details to confirm ownership.`}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => setIsContactOpen(true)}
                >
                  {isLost ? "I Found This" : "This Is Mine"}
                </button>
              </div>
            )}

            {!isOwner && isResolved && (
              <div className="detail-resolved-note" role="status">
                This report has been marked as resolved by its owner.
              </div>
            )}

            {isOwner && (
              <div className="detail-owner-box">
                <p className="detail-owner-heading">Owner Controls</p>
                <div className="action-row" style={{ marginTop: 0 }}>
                  <Link
                    to={`/items/${item.id}/edit`}
                    className="btn btn-secondary"
                  >
                    Edit Report
                  </Link>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleToggleStatus}
                    disabled={isUpdatingStatus}
                  >
                    {isUpdatingStatus
                      ? "Updating..."
                      : item.status === "open"
                        ? "Mark as Resolved"
                        : "Reopen Report"}
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setIsDeleteDialogOpen(true)}
                    disabled={isDeleting}
                  >
                    Delete Report
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>

      {isOwner && (
        <section className="card detail-responses-card">
          <h2>Responses from Campus Members</h2>
          <p className="muted-text">
            Verified contact messages sent by community members who clicked{" "}
            {isLost ? '"I Found This"' : '"This Is Mine"'} appear here.
          </p>

          <ErrorMessage message={contactsError} />

          {isLoadingContacts ? (
            <p className="muted-text">Loading responses...</p>
          ) : contacts.length === 0 ? (
            <p className="muted-text" style={{ marginBottom: 0 }}>
              No messages received yet.
            </p>
          ) : (
            <div className="responses-list">
              {contacts.map((entry) => (
                <div key={entry.id} className="response-item">
                  <div className="response-header">
                    <strong>{entry.senderName}</strong>
                    <span className="muted-text" style={{ marginBottom: 0 }}>
                      {formatDisplayDate(entry.createdAt)}
                    </span>
                  </div>
                  <p className="response-email">
                    <a href={`mailto:${entry.senderEmail}`}>
                      {entry.senderEmail}
                    </a>
                    {entry.contactDetails ? ` | ${entry.contactDetails}` : ""}
                  </p>
                  <p className="response-message">{entry.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {canContact && (
        <ContactDialog
          isOpen={isContactOpen}
          item={item}
          onClose={() => setIsContactOpen(false)}
        />
      )}

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        title="Delete Report"
        message={`Are you sure you want to permanently delete "${item.title}"? This action cannot be undone.`}
        confirmLabel="Delete Report"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteDialogOpen(false)}
      />
    </div>
  );
}

export default ItemDetails;
