// ============================================================
// server.js -- Application Entry Point
// ============================================================
//
// This is the first file that runs when you start the backend.
// Startup sequence:
//   1. Load environment variables from .env
//   2. Register Express middleware (CORS, JSON parsing)
//   3. Mount health-check and API routes
//   4. Register centralized error handling
//   5. Connect to MongoDB FIRST, then start listening for requests
//
// HOW TO RUN
//   Development:  npm run dev   (auto-restarts via nodemon)
//   Production:   npm start     (plain node)
// ============================================================

const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

// ----------------------------------------------------------
// 1. Load environment variables
// ----------------------------------------------------------
// dotenv reads server/.env and populates process.env.
// This must run before reading process.env values anywhere.
dotenv.config();

// ----------------------------------------------------------
// 2. Create the Express application
// ----------------------------------------------------------
const app = express();

// ----------------------------------------------------------
// 3. Register middleware
// ----------------------------------------------------------
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images as static files (used in later upload phase)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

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
    // Avoid exposing unexpected internal error details to clients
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
// 7. Connect to database first, then start HTTP server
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

// Start the server only when executed directly (allows tests to import app)
if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer,
};
