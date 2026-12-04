// ============================================================
// components/SearchBar.jsx -- Keyword Search Form
// ============================================================

import "./SearchAndFilter.css";

function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = "Search by item title or description...",
}) {
  function handleFormSubmit(event) {
    event.preventDefault();
    if (typeof onSubmit === "function") {
      onSubmit();
    }
  }

  return (
    <form className="search-bar" onSubmit={handleFormSubmit} role="search">
      <label htmlFor="item-search-input" className="sr-only">
        Search items
      </label>
      <input
        id="item-search-input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={100}
      />
      <button type="submit" className="btn btn-primary">
        Search
      </button>
      {value && (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClear}
        >
          Clear
        </button>
      )}
    </form>
  );
}

export default SearchBar;

