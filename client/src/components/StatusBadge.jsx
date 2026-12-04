// ============================================================
// components/StatusBadge.jsx -- Reusable Type & Status Badges
// ============================================================

function StatusBadge({ label, variant = "neutral" }) {
  return <span className={`badge badge-${variant}`}>{label}</span>;
}

export default StatusBadge;

