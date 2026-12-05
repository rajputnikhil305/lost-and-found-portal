// ============================================================
// components/ItemForm.jsx -- Grouped Accessible Item Form
// ============================================================

import { useState } from "react";
import {
  ITEM_CATEGORIES,
  ITEM_TYPES,
  toDateInputValue,
} from "../constants/itemOptions";
import ErrorMessage from "./ErrorMessage";
import ImageUpload from "./ImageUpload";

function buildInitialState(initialValues, fallbackDate) {
  if (!initialValues) {
    return {
      title: "",
      description: "",
      category: "electronics",
      type: "lost",
      location: "",
      dateLostOrFound: fallbackDate,
    };
  }

  return {
    title: initialValues.title || "",
    description: initialValues.description || "",
    category: initialValues.category || "electronics",
    type: initialValues.type || "lost",
    location: initialValues.location || "",
    dateLostOrFound: initialValues.dateLostOrFound
      ? toDateInputValue(initialValues.dateLostOrFound)
      : fallbackDate,
  };
}

function ItemForm({
  initialValues = null,
  existingImageUrl = null,
  submitLabel = "Submit Report",
  submittingLabel = "Submitting...",
  isSubmitting = false,
  serverError = "",
  onTypeChange = null,
  onSubmit,
  onCancel,
}) {
  const [todayDate] = useState(() => toDateInputValue(new Date()));
  const [formData, setFormData] = useState(() =>
    buildInitialState(initialValues, todayDate)
  );
  const [selectedImage, setSelectedImage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateFields() {
    const errors = {};
    const title = formData.title.trim();
    const description = formData.description.trim();
    const location = formData.location.trim();

    if (title.length < 3 || title.length > 100) {
      errors.title = "Title must be between 3 and 100 characters.";
    }
    if (description.length < 10 || description.length > 1000) {
      errors.description =
        "Description must be between 10 and 1000 characters.";
    }
    if (!formData.category) {
      errors.category = "Please select a category.";
    }
    if (!formData.type) {
      errors.type = "Please select Lost or Found.";
    }
    if (location.length < 2 || location.length > 120) {
      errors.location = "Location must be between 2 and 120 characters.";
    }
    if (!formData.dateLostOrFound) {
      errors.dateLostOrFound = "Please choose the date lost or found.";
    } else {
      const chosenDate = new Date(formData.dateLostOrFound);
      const maxDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      if (Number.isNaN(chosenDate.getTime()) || chosenDate > maxDate) {
        errors.dateLostOrFound = "Date lost or found cannot be in the future.";
      }
    }

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateFields();

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});

    const payload = new FormData();
    payload.append("title", formData.title.trim());
    payload.append("description", formData.description.trim());
    payload.append("category", formData.category);
    payload.append("type", formData.type);
    payload.append("location", formData.location.trim());
    payload.append("dateLostOrFound", formData.dateLostOrFound);

    if (selectedImage) {
      payload.append("image", selectedImage);
    }

    await onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={serverError} />

      {/* Section 1: Report Type */}
      <div className="form-section-group">
        <div className="form-section-title">
          <span className="form-section-step">1</span>
          <h2>Are you reporting a lost or found item?</h2>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <span id="item-type-label" className="sr-only">
            Report Type
          </span>
          <div
            className="type-toggle-group"
            role="radiogroup"
            aria-labelledby="item-type-label"
          >
            {ITEM_TYPES.map((opt) => {
              const isSelected = formData.type === opt.value;
              const isLost = opt.value === "lost";
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSubmitting}
                  className={`type-toggle-btn${isSelected ? ` is-selected is-${opt.value}` : ""}`}
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, type: opt.value }));
                    if (fieldErrors.type) {
                      setFieldErrors((prev) => ({ ...prev, type: "" }));
                    }
                    if (typeof onTypeChange === "function") {
                      onTypeChange(opt.value);
                    }
                  }}
                >
                  <span className="type-toggle-icon" aria-hidden="true">
                    {isLost ? (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="11" cy="11" r="7" />
                        <line x1="20" y1="20" x2="16.2" y2="16.2" />
                      </svg>
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <div className="type-toggle-copy">
                    <strong>
                      {isLost ? "I Lost Something" : "I Found Something"}
                    </strong>
                    <span>
                      {isLost
                        ? "Looking for a misplaced item"
                        : "Helping return an item to its owner"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {fieldErrors.type && (
            <p id="item-type-error" className="inline-error" role="alert">
              {fieldErrors.type}
            </p>
          )}
        </div>
      </div>

      {/* Section 2: Item Details */}
      <div className="form-section-group">
        <div className="form-section-title">
          <span className="form-section-step">2</span>
          <h2>Item details</h2>
        </div>

        <div className="form-row-two">
          <div className="form-group">
            <label htmlFor="item-title">Item Title</label>
            <input
              id="item-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Black Dell Laptop Charger"
              maxLength={100}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? "item-title-error" : "item-title-hint"
              }
              required
            />
            <span id="item-title-hint" className="field-hint">
              3 to 100 characters.
            </span>
            {fieldErrors.title && (
              <p id="item-title-error" className="inline-error" role="alert">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="item-category">Category</label>
            <select
              id="item-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.category)}
              aria-describedby={
                fieldErrors.category ? "item-category-error" : undefined
              }
              required
            >
              {ITEM_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p id="item-category-error" className="inline-error" role="alert">
                {fieldErrors.category}
              </p>
            )}
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="item-description">Description</label>
          <textarea
            id="item-description"
            name="description"
            rows={4}
            value={formData.description}
            onChange={handleChange}
            placeholder="Include color, brand, distinguishing marks, or stickers so ownership can be confirmed."
            maxLength={1000}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? "item-desc-error" : "item-desc-hint"
            }
            required
          />
          <span id="item-desc-hint" className="field-hint">
            {formData.description.trim().length}/1000 characters (minimum 10).
          </span>
          {fieldErrors.description && (
            <p id="item-desc-error" className="inline-error" role="alert">
              {fieldErrors.description}
            </p>
          )}
        </div>
      </div>

      {/* Section 3: Location & Date */}
      <div className="form-section-group">
        <div className="form-section-title">
          <span className="form-section-step">3</span>
          <h2>Where and when</h2>
        </div>

        <div className="form-row-two">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="item-location">Location</label>
            <input
              id="item-location"
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g. Central Library 2nd Floor"
              maxLength={120}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.location)}
              aria-describedby={
                fieldErrors.location ? "item-location-error" : undefined
              }
              required
            />
            {fieldErrors.location && (
              <p id="item-location-error" className="inline-error" role="alert">
                {fieldErrors.location}
              </p>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="item-date">
              {formData.type === "found" ? "Date Found" : "Date Lost"}
            </label>
            <input
              id="item-date"
              type="date"
              name="dateLostOrFound"
              value={formData.dateLostOrFound}
              onChange={handleChange}
              max={todayDate}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.dateLostOrFound)}
              aria-describedby={
                fieldErrors.dateLostOrFound ? "item-date-error" : undefined
              }
              required
            />
            {fieldErrors.dateLostOrFound && (
              <p id="item-date-error" className="inline-error" role="alert">
                {fieldErrors.dateLostOrFound}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Section 4: Photo */}
      <div className="form-section-group">
        <div className="form-section-title">
          <span className="form-section-step">4</span>
          <h2>Upload a photo</h2>
        </div>

        <ImageUpload
          selectedFile={selectedImage}
          onFileChange={setSelectedImage}
          existingImageUrl={existingImageUrl}
          disabled={isSubmitting}
        />
      </div>

      <div className="item-form-submit-bar">
        <p className="item-form-submit-note">
          You can edit details or mark this report resolved later from My Reports.
        </p>

        <div className="action-row" style={{ marginTop: 0 }}>
          {typeof onCancel === "function" && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isSubmitting}
          >
            {isSubmitting ? submittingLabel : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export default ItemForm;
