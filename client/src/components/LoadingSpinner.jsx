// ============================================================
// components/LoadingSpinner.jsx -- Reusable Loading Indicator
// ============================================================

function LoadingSpinner({ message = "Loading..." }) {
  return (
    <div className="loading-box" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export default LoadingSpinner;

