// ============================================================
// components/LoadingSkeleton.jsx -- Content Placeholder Skeletons
// ============================================================

export function ItemGridSkeleton({ count = 6 }) {
  return (
    <div className="items-grid" aria-busy="true" aria-label="Loading reports">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card item-card" aria-hidden="true">
          <div className="skeleton-block skeleton-media" />
          <div className="item-card-body">
            <div className="skeleton-block skeleton-badge" />
            <div className="skeleton-block skeleton-title" />
            <div className="skeleton-block skeleton-line" />
            <div className="skeleton-block skeleton-line-short" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ItemDetailSkeleton() {
  return (
    <div className="card detail-card" aria-busy="true" aria-label="Loading item details">
      <div className="detail-layout" aria-hidden="true">
        <div className="skeleton-block skeleton-detail-media" />
        <div>
          <div className="skeleton-block skeleton-badge" />
          <div className="skeleton-block skeleton-title" />
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-line-short" />
        </div>
      </div>
    </div>
  );
}

