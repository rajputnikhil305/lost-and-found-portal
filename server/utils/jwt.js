// ============================================================
// utils/jwt.js -- JSON Web Token (JWT) Helpers
// ============================================================
//
// PURPOSE:
//   Centralizes JWT signing and verification so both the auth
//   controller and auth middleware read JWT_SECRET and expiration
//   from one consistent place.
//
// SECURITY NOTE:
//   JWT_SECRET must come from server/.env and must never be
//   logged or sent to the client.
// ============================================================

const jwt = require("jsonwebtoken");

const PLACEHOLDER_SECRET = "replace_with_a_long_random_secret_string";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || !secret.trim()) {
    const err = new Error("JWT_SECRET is missing from server environment.");
    err.statusCode = 500;
    throw err;
  }

  if (secret.trim() === PLACEHOLDER_SECRET) {
    const err = new Error(
      "JWT_SECRET still uses the placeholder value. Set a strong random secret in server/.env."
    );
    err.statusCode = 500;
    throw err;
  }

  return secret;
}

/**
 * Creates a signed JWT containing only the user's database ID.
 * Never store passwords or sensitive personal data inside a JWT payload
 * because JWT payloads are base64-encoded (readable), not encrypted.
 */
function signAuthToken(userId) {
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ userId: String(userId) }, getJwtSecret(), { expiresIn });
}

/**
 * Verifies a JWT signature and expiration.
 * Throws JsonWebTokenError or TokenExpiredError if invalid.
 */
function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
};

