// ============================================================
// services/imageUploadService.js -- Cloudinary Upload & Cleanup
// ============================================================
//
// PURPOSE:
//   Encapsulates all Cloudinary SDK calls so controllers never
//   deal with Cloudinary streams or API configuration directly.
//
// SECURITY NOTE:
//   Credentials are read only from server/.env and are never
//   returned to clients or printed in logs.
// ============================================================

const cloudinary = require("cloudinary").v2;

const PLACEHOLDER_VALUES = new Set([
  "your_cloudinary_cloud_name",
  "your_cloudinary_api_key",
  "your_cloudinary_api_secret",
]);

const CLOUDINARY_FOLDER = "lost-and-found-portal/items";

function ensureCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (
    !cloudName ||
    !cloudName.trim() ||
    !apiKey ||
    !apiKey.trim() ||
    !apiSecret ||
    !apiSecret.trim()
  ) {
    const err = new Error(
      "Cloudinary credentials are not configured on the server."
    );
    err.statusCode = 500;
    throw err;
  }

  if (
    PLACEHOLDER_VALUES.has(cloudName.trim()) ||
    PLACEHOLDER_VALUES.has(apiKey.trim()) ||
    PLACEHOLDER_VALUES.has(apiSecret.trim())
  ) {
    const err = new Error(
      "Cloudinary credentials in server/.env still contain placeholder values."
    );
    err.statusCode = 500;
    throw err;
  }

  cloudinary.config({
    cloud_name: cloudName.trim(),
    api_key: apiKey.trim(),
    api_secret: apiSecret.trim(),
    secure: true,
  });
}

/**
 * Streams an in-memory image buffer from Multer directly to Cloudinary.
 * Returns { imageUrl, imagePublicId }.
 */
function uploadItemImage(file) {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
      },
      (error, result) => {
        if (error || !result) {
          console.error(
            `[Cloudinary Upload Error] ${error && error.message ? error.message : "Unknown upload error"}`
          );
          const uploadError = new Error(
            "Image upload to cloud storage failed. Please try again."
          );
          uploadError.statusCode = 502;
          uploadError.isOperational = true;
          return reject(uploadError);
        }

        return resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );

    uploadStream.end(file.buffer);
  });
}

/**
 * Deletes an uploaded image asset from Cloudinary by its public_id.
 */
async function deleteItemImage(publicId) {
  if (!publicId || !String(publicId).trim()) {
    return { skipped: true };
  }

  ensureCloudinaryConfigured();

  const result = await cloudinary.uploader.destroy(String(publicId).trim(), {
    resource_type: "image",
  });

  return result;
}

module.exports = {
  uploadItemImage,
  deleteItemImage,
  ensureCloudinaryConfigured,
};

