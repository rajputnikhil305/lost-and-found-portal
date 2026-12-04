// ============================================================
// components/ItemCard.jsx -- Minimal Mobile-First Item Card
// ============================================================

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  formatCategoryLabel,
  formatDisplayDate,
} from "../constants/itemOptions";
import { useAuth } from "../context/AuthContext";
import ContactDialog from "./ContactDialog";
import "./ItemCard.css";
import StatusBadge from "./StatusBadge";

function truncateText(text, maxLength = 100) {
  if (!text || text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength).trim()}...`;
}

function ItemCard({ item, footerActions = null, showContactButton = true }) {
  const { user, isAuthenticated } = useAuth();
  const [isContactOpen, setIsContactOpen] = useState(false);

  const isLost = item.type === "lost";
  const isResolved = item.status === "resolved";
  const hasImage = Boolean(item.imageUrl);

  const ownerId =
    item.createdBy && typeof item.createdBy === "object"
      ? item.createdBy.id
      : item.createdBy;
  const isOwner = Boolean(isAuthenticated && user && ownerId === user.id);

  const canContact = showContactButton && !isResolved && !isOwner;

  return (
    <>
      <article className="card item-card">
        {hasImage && (
          <div className="item-card-media">
            <img
              src={item.imageUrl}
              alt={item.title}
              className="item-card-img"
              loading="lazy"
            />
            <div className="item-card-type-corner">
              <StatusBadge
                label={isLost ? "Lost" : "Found"}
                variant={isLost ? "lost" : "found"}
              />
            </div>
          </div>
        )}

        <div className="item-card-body">
          <div className="item-card-header">
            <div className="badge-row">
              {!hasImage && (
                <StatusBadge
                  label={isLost ? "Lost" : "Found"}
                  variant={isLost ? "lost" : "found"}
                />
              )}
              <StatusBadge
                label={isResolved ? "Resolved" : "Open"}
                variant={isResolved ? "resolved" : "open"}
              />
            </div>
            <span className="item-card-category">
              {formatCategoryLabel(item.category)}
            </span>
          </div>

          <h3 className="item-card-title">
            <Link to={`/items/${item.id}`}>{item.title}</Link>
          </h3>

          <p className="item-card-desc">{truncateText(item.description)}</p>

          <dl className="item-card-meta">
            <div>
              <dt>Location</dt>
              <dd>{item.location}</dd>
            </div>
            <div>
              <dt>{isLost ? "Lost" : "Found"}</dt>
              <dd>{formatDisplayDate(item.dateLostOrFound)}</dd>
            </div>
          </dl>

          <div className="item-card-footer">
            <Link
              to={`/items/${item.id}`}
              className="btn btn-secondary btn-sm"
            >
              Details
            </Link>

            {canContact && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setIsContactOpen(true)}
              >
                {isLost ? "I Found This" : "This Is Mine"}
              </button>
            )}

            {showContactButton && isOwner && (
              <Link
                to={`/items/${item.id}/edit`}
                className="btn btn-secondary btn-sm"
              >
                Manage
              </Link>
            )}

            {footerActions}
          </div>
        </div>
      </article>

      {canContact && (
        <ContactDialog
          isOpen={isContactOpen}
          item={item}
          onClose={() => setIsContactOpen(false)}
        />
      )}
    </>
  );
}

export default ItemCard;
