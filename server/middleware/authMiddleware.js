// ============================================================
// middleware/authMiddleware.js -- JWT Authentication Guard
// ============================================================
//
// PURPOSE:
//   Runs before protected route handlers to verify that the
//   incoming request carries a valid JWT in the Authorization
//   header ("Authorization: Bearer <token>").
//
// FLOW:
//   Request -> requireAuth -> [verify JWT + check user exists]
//     - Valid:   attaches req.userId and req.user, calls next()
//     - Invalid: responds with 401 Unauthorized (never continues)
// ============================================================

const User = require("../models/User");
const { verifyAuthToken } = require("../utils/jwt");

function extractBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== "string") {
    return { error: "Authentication required. Please provide a Bearer token." };
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return {
      error: "Malformed authorization header. Expected format: Bearer <token>.",
    };
  }

  const token = parts[1];
  if (!token || token === "null" || token === "undefined") {
    return { error: "Authentication token is missing." };
  }

  return { token };
}

async function requireAuth(req, res, next) {
  try {
    const { token, error: headerError } = extractBearerToken(
      req.headers.authorization
    );

    if (headerError) {
      return res.status(401).json({
        success: false,
        message: headerError,
      });
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (jwtError) {
      if (jwtError.statusCode === 500) {
        return next(jwtError);
      }

      if (jwtError.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Your session has expired. Please log in again.",
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token payload.",
      });
    }

    const user = await User.findById(decoded.userId).select(
      "_id name email createdAt updatedAt"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account for this token no longer exists.",
      });
    }

    req.userId = String(user._id);
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  requireAuth,
};

