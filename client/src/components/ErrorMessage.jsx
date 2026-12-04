// ============================================================
// components/ErrorMessage.jsx -- Reusable Error Alert Banner
// ============================================================

function ErrorMessage({ message, onRetry }) {
  if (!message) {
    return null;
  }

  return (
    <div className="error-message error-banner" role="alert">
      <span>{message}</span>
      {typeof onRetry === "function" && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRetry}
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;

