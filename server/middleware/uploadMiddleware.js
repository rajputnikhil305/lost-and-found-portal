const path = require("path");
const multer = require("multer");

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Inspects binary header bytes (magic bytes) to determine the real
 * image format rather than trusting filename or Content-Type alone.
 */
function detectImageFormatFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // GIF: "GIF87a" or "GIF89a"
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return "gif";
  }

  // WebP: "RIFF" at bytes 0..3 and "WEBP" at bytes 8..11
  const riffHeader = buffer.subarray(0, 4).toString("ascii");
  const webpHeader = buffer.subarray(8, 12).toString("ascii");
  if (riffHeader === "RIFF" && webpHeader === "WEBP") {
    return "webp";
  }

  return null;
}

function getExpectedFormatFromMime(mimetype) {
  const normalized = String(mimetype || "").toLowerCase();
  if (normalized === "image/jpeg" || normalized === "image/jpg") return "jpeg";
  if (normalized === "image/png") return "png";
  if (normalized === "image/webp") return "webp";
  if (normalized === "image/gif") return "gif";
  return null;
}

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
      const err = new Error(
        "Unsupported image format. Allowed formats: JPG, JPEG, PNG, WEBP, GIF."
      );
      err.statusCode = 400;
      return cb(err);
    }

    return cb(null, true);
  },
});

const parseSingleImage = upload.single("image");

function uploadSingleImage(req, res, next) {
  parseSingleImage(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            success: false,
            message: "Image file is too large. Maximum allowed size is 5 MB.",
          });
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({
            success: false,
            message:
              "Unexpected upload field. Attach one file using the 'image' field.",
          });
        }
        return res.status(400).json({
          success: false,
          message: err.message || "Invalid file upload.",
        });
      }

      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || "Invalid file upload.",
      });
    }

    // If a file was attached, inspect its actual binary signature
    if (req.file) {
      if (!req.file.buffer || req.file.buffer.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Uploaded image file is empty.",
        });
      }

      const detectedFormat = detectImageFormatFromBuffer(req.file.buffer);
      const declaredFormat = getExpectedFormatFromMime(req.file.mimetype);

      if (!detectedFormat) {
        return res.status(400).json({
          success: false,
          message:
            "File contents do not match a valid JPG, PNG, WEBP, or GIF image.",
        });
      }

      if (declaredFormat && detectedFormat !== declaredFormat) {
        return res.status(400).json({
          success: false,
          message:
            "File contents do not match the declared image MIME type.",
        });
      }
    }

    return next();
  });
}

module.exports = {
  uploadSingleImage,
  detectImageFormatFromBuffer,
  MAX_IMAGE_SIZE_BYTES,
};

