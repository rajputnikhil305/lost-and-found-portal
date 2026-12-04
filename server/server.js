// ============================================================
// server.js -- Application Entry Point
// ============================================================
//
// Supports both:
//   - Local development (`npm run dev` / `node server.js`):
//     connects to MongoDB first, then listens on PORT.
//   - Vercel Express service (`module.exports = app`):
//     ensures cached DB connection on serverless requests.
// ============================================================

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

// ----------------------------------------------------------
// 1. Load environment variables
// ----------------------------------------------------------
dotenv.config();

// ----------------------------------------------------------
// 2. Create the Express application
// ----------------------------------------------------------
const app = express();

// ----------------------------------------------------------
// 3. Register middleware
// ----------------------------------------------------------
function buildAllowedOrigins() {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    ...configured,
  ]);
}

function isOriginAllowed(origin, req) {
  if (!origin) {
    return true;
  }

  if (buildAllowedOrigins().has(origin)) {
    return true;
  }

  // Allow same-domain requests routed through Vercel Services rewrites
  const forwardedHost = req.headers["x-forwarded-host"];
  const requestHost = forwardedHost || req.headers.host;
  if (requestHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === requestHost) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    if (isOriginAllowed(origin, req)) {
      callback(null, { origin: true, credentials: true });
    } else {
      callback(null, { origin: false });
    }
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve local uploads folder if present (legacy local fallback)
const uploadsDir = path.join(__dirname, "uploads");
if (fs.existsSync(uploadsDir)) {
  app.use("/uploads", express.static(uploadsDir));
}

// In Vercel serverless runtime, ensure MongoDB is connected before routes run
if (process.env.VERCEL) {
  app.use(async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (error) {
      next(error);
    }
  });
}

// ----------------------------------------------------------
// 4. Health-check route
// ----------------------------------------------------------
app.get("/api/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;

  res.json({
    status: "OK",
    message: "Lost and Found Portal API is running",
    database: isConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// ----------------------------------------------------------
// 5. API routes
// ----------------------------------------------------------
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/items", require("./routes/itemRoutes"));

// Handle unknown API routes cleanly instead of returning HTML
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ----------------------------------------------------------
// 6. Centralized error handler
// ----------------------------------------------------------
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier.";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    const firstError = Object.values(err.errors || {})[0];
    message = firstError ? firstError.message : "Validation failed.";
  } else if (statusCode >= 500 && !err.isOperational) {
    message = "Internal server error";
  }

  console.error(`[ERROR] ${req.method} ${req.originalUrl} -- ${err.message}`);
  if (process.env.NODE_ENV !== "production") {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
});

// ----------------------------------------------------------
// 7. Connect to database first, then start HTTP server locally
// ----------------------------------------------------------
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error(`Startup aborted: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

// Export Express app as default for Vercel while preserving destructuring for tests
app.app = app;
app.startServer = startServer;

module.exports = app;
