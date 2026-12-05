// ============================================================
// components/ImageUpload.jsx -- Editorial Image Upload & Preview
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

  function handleDrop(event) {
    event.preventDefault();
    if (disabled) return;
    const file = event.dataTransfer.files?.[0] || null;
    if (file) {
      processFile(file);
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
    <div className="form-group">
      <label htmlFor="item-image-input">
        Item Photo (optional, JPG/PNG/WEBP/GIF up to 5 MB)
      </label>

      <div
        className="upload-dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id="item-image-input"
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
          onChange={handleSelectFile}
          disabled={disabled}
        />
        <span className="field-hint">
          Choose a clear photo from your device or drag and drop one here.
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
          {selectedFile && (
            <div className="image-preview-meta">
              <span className="muted-text">
                {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearSelection}
                disabled={disabled}
              >
                Remove Selected Photo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ImageUpload;
