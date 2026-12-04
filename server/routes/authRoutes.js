// ============================================================
// routes/authRoutes.js -- Authentication Endpoints
// ============================================================
//
// Mounted at /api/auth in server.js:
//   POST /api/auth/register  (public)
//   POST /api/auth/login     (public)
//   GET  /api/auth/me        (protected via requireAuth)
// ============================================================

const express = require("express");
const { register, login, getMe } = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, getMe);

module.exports = router;

