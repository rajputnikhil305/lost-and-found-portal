// ============================================================
// components/BrandLogo.jsx -- Findly Wordmark & Emblem
// ============================================================

function BrandLogo({ size = "md" }) {
  const iconSize = size === "lg" ? 34 : 28;
  return (
    <span className={`brand-lockup brand-lockup-${size}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#245B45" />
        <circle cx="29" cy="29" r="12" stroke="#F7F5EF" strokeWidth="4.5" />
        <circle cx="29" cy="29" r="4.5" fill="#E7A078" />
        <path
          d="M38.5 38.5 47 47"
          stroke="#F7F5EF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="brand-wordmark">Findly</span>
    </span>
  );
}

export default BrandLogo;
