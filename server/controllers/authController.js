// ============================================================
// controllers/authController.js -- Authentication Controllers
// ============================================================
//
// PURPOSE:
//   Handles user registration, login, and fetching the currently
//   authenticated user's profile.
//
// SECURITY RULES:
//   - Always hash passwords with bcryptjs before saving.
//   - Never store or return plaintext passwords or passwordHash.
//   - Return generic "Invalid email or password" on login failure
//     so attackers cannot probe which emails are registered.
// ============================================================

const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { signAuthToken } = require("../utils/jwt");
const {
  validateRegisterInput,
  validateLoginInput,
} = require("../utils/validation");

const SALT_ROUNDS = 10;

/**
 * Picks only safe public fields for API responses.
 * Even though User schema sets select: false on passwordHash,
 * User.create() returns the in-memory document with all fields,
 * so explicit field selection prevents accidental leakage.
 */
function formatUserResponse(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * POST /api/auth/register
 * Public route -- creates a new user account and returns a JWT.
 */
async function register(req, res, next) {
  try {
    const { isValid, errors } = validateRegisterInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const normalizedName = req.body.name.trim();
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
    });

    const token = signAuthToken(newUser._id);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user: formatUserResponse(newUser),
    });
  } catch (err) {
    // Handle race-condition duplicate key errors from MongoDB unique index
    if (err && err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    if (err && err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError ? firstError.message : "Invalid registration input.",
      });
    }

    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Public route -- verifies credentials and returns a JWT.
 */
async function login(req, res, next) {
  try {
    const { isValid, errors } = validateLoginInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const normalizedEmail = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    // passwordHash has select: false in User schema, so we must opt in here
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+passwordHash"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = signAuthToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Protected route -- returns the currently authenticated user.
 */
async function getMe(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    return res.status(200).json({
      success: true,
      user: formatUserResponse(req.user),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
};

