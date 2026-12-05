// ============================================================
// components/ItemCard.jsx -- Findly Editorial Marketplace Card
// ============================================================

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  formatCategoryLabel,
  formatDisplayDate,
} from "../constants/itemOptions";
import { useAuth } from "../context/AuthContext";
import CategoryIcon from "./CategoryIcon";
import ContactDialog from "./ContactDialog";
import "./ItemCard.css";
import StatusBadge from "./StatusBadge";

function truncateText(text, maxLength = 108) {
  if (!text || text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength).trim()}...`;
}

function ItemCard({
  item,
  variant = "default",
  footerActions = null,
  showContactButton = true,
}) {
  const { user, isAuthenticated } = useAuth();
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState(null);

  const isLost = item.type === "lost";
  const isResolved = item.status === "resolved";
  const hasImage = Boolean(item.imageUrl) && failedImageUrl !== item.imageUrl;

  const ownerId =
    item.createdBy && typeof item.createdBy === "object"
      ? item.createdBy.id
      : item.createdBy;
  const isOwner = Boolean(isAuthenticated && user && ownerId === user.id);
  const canContact = showContactButton && !isResolved && !isOwner;

  return (
    <>
      <article className={`card item-card item-card-${variant}`}>
        <Link
          to={`/items/${item.id}`}
          className="item-card-media-link"
          aria-label={`View details for ${item.title}`}
        >
          <div className="item-card-media">
            {hasImage ? (
              <img
                src={item.imageUrl}
                alt={item.title}
                className="item-card-img"
                loading="lazy"
                onError={() => setFailedImageUrl(item.imageUrl)}
              />
            ) : (
              <div className="item-card-placeholder">
                <span className="item-card-placeholder-icon">
                  <CategoryIcon category={item.category} size={26} />
                </span>
                <span>No photo uploaded</span>
              </div>
            )}

            <div className="item-card-type-corner">
              <StatusBadge
                label={isLost ? "Lost" : "Found"}
                variant={isLost ? "lost" : "found"}
              />
            </div>
          </div>
        </Link>

        <div className="item-card-body">
          <div className="item-card-header">
            <span className="item-card-category">
              <CategoryIcon category={item.category} size={14} />
              <span>{formatCategoryLabel(item.category)}</span>
            </span>
            <StatusBadge
              label={isResolved ? "Resolved" : "Open"}
              variant={isResolved ? "resolved" : "open"}
            />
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
              <dt>Reported</dt>
              <dd>
                {formatDisplayDate(item.createdAt || item.dateLostOrFound)}
              </dd>
            </div>
          </dl>

          <div className="item-card-footer">
            <Link
              to={`/items/${item.id}`}
              className="btn btn-secondary btn-sm"
            >
              View Details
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
