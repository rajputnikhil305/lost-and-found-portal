// ============================================================
// components/ImageUpload.jsx -- Interactive Drag-and-Drop Upload
// ============================================================

import { useEffect, useRef, useState } from "react";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function ImageUpload({
  selectedFile,
  onFileChange,
  existingImageUrl = null,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [validationError, setValidationError] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  function processFile(file) {
    setValidationError("");

    if (!file) {
      onFileChange(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setValidationError(
        "Unsupported file format. Please choose a JPG, PNG, WEBP, or GIF image."
      );
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      onFileChange(null);
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setValidationError("Image size must be 5 MB or smaller.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      onFileChange(null);
      return;
    }

    onFileChange(file);
  }

  function handleSelectFile(event) {
    const file = event.target.files?.[0] || null;
    processFile(file);
  }

  function handleDragEnter(event) {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!disabled && !isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0] || null;
    if (file) {
      processFile(file);
    }
  }

  function handleTriggerPicker() {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  }

  function handleClearSelection() {
    setValidationError("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onFileChange(null);
  }

  const displayedPreview = previewUrl || existingImageUrl;

  return (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label htmlFor="item-image-input">
        Item Photo (optional, JPG, PNG, WEBP, or GIF up to 5 MB)
      </label>

      <div
        className={`upload-dropzone${isDragging ? " is-dragging" : ""}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id="item-image-input"
          type="file"
          className="upload-file-input-visually-hidden"
          accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
          onChange={handleSelectFile}
          disabled={disabled}
        />

        <span className="upload-dropzone-icon" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </span>

        <p className="upload-dropzone-title">
          {isDragging
            ? "Drop your photo here to attach it"
            : "Drag and drop a photo here, or browse from your device"}
        </p>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleTriggerPicker}
          disabled={disabled}
        >
          {selectedFile ? "Choose a Different Photo" : "Choose Photo"}
        </button>

        <span className="field-hint" style={{ marginTop: 0 }}>
          Avoid showing full student ID numbers or sensitive cards in photos.
        </span>
      </div>

      {validationError && (
        <div className="error-message field-error" role="alert">
          {validationError}
        </div>
      )}

      {displayedPreview && (
        <div className="image-preview-box">
          <img
            src={displayedPreview}
            alt="Selected item preview"
            className="image-preview"
          />
          <div className="image-preview-meta">
            <span className="muted-text">
              {selectedFile
                ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)`
                : "Current uploaded photo"}
            </span>
            {selectedFile && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearSelection}
                disabled={disabled}
              >
                Remove Selected Photo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ImageUpload;
