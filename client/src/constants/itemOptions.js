// ============================================================
// constants/itemOptions.js -- Shared Item Form & Filter Options
// ============================================================

export const ITEM_CATEGORIES = [
  { value: "electronics", label: "Electronics" },
  { value: "documents", label: "Documents & IDs" },
  { value: "clothing", label: "Clothing" },
  { value: "accessories", label: "Accessories" },
  { value: "keys", label: "Keys" },
  { value: "bags", label: "Bags & Backpacks" },
  { value: "books", label: "Books & Stationery" },
  { value: "other", label: "Other" },
];

export const ITEM_TYPES = [
  { value: "lost", label: "Lost" },
  { value: "found", label: "Found" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest Posted" },
  { value: "oldest", label: "Oldest Posted" },
  { value: "date_desc", label: "Incident Date (Newest)" },
  { value: "date_asc", label: "Incident Date (Oldest)" },
];

export function formatCategoryLabel(categoryValue) {
  const match = ITEM_CATEGORIES.find((cat) => cat.value === categoryValue);
  return match ? match.label : categoryValue;
}

export function formatDisplayDate(dateValue) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function toDateInputValue(dateValue) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

