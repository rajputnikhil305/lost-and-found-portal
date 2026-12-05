// ============================================================
// components/CategoryIcon.jsx -- Tasteful Category Line Icons
// ============================================================

function CategoryIcon({ category, size = 22 }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (category) {
    case "electronics":
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="11" rx="2" />
          <path d="M2 19h20" />
        </svg>
      );
    case "bags":
      return (
        <svg {...props}>
          <path d="M6 8h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <path d="M8 13h8" />
        </svg>
      );
    case "documents":
      return (
        <svg {...props}>
          <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
          <path d="M14 3v5h5" />
          <path d="M9 13h6" />
          <path d="M9 17h4" />
        </svg>
      );
    case "accessories":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="5" />
          <path d="M12 3v4" />
          <path d="M12 17v4" />
        </svg>
      );
    case "books":
      return (
        <svg {...props}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
          <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
        </svg>
      );
    case "keys":
      return (
        <svg {...props}>
          <circle cx="8" cy="15" r="4" />
          <path d="m11 12 8-8" />
          <path d="m16 7 2 2" />
          <path d="m19 4 2 2" />
        </svg>
      );
    case "clothing":
      return (
        <svg {...props}>
          <path d="m6 4 3-1 3 2 3-2 3 1 3 4-3 2v10H6V10L3 8l3-4Z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" />
          <rect x="13" y="13" width="7" height="7" rx="1.5" />
        </svg>
      );
  }
}

export default CategoryIcon;
