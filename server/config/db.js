// ============================================================
// config/db.js -- Reusable MongoDB Connection Helper
// ============================================================
//
// PURPOSE:
//   Connects the Express backend to MongoDB using Mongoose and
//   caches the connection across serverless invocations (Vercel).
//   Reads MONGODB_URI and DB_NAME from environment variables so
//   credentials are never hardcoded in source files.
// ============================================================

const dns = require("dns");
const mongoose = require("mongoose");

let cachedConnectionPromise = null;

/**
 * Masks username and password inside any MongoDB URI string
 * so credentials are never accidentally printed to logs.
 */
function sanitizeMessage(message) {
  if (!message) {
    return "Unknown database error";
  }
  return String(message).replace(
    /(mongodb(?:\+srv)?:\/\/)([^@\s]+)@/gi,
    "$1<credentials>@"
  );
}

/**
 * Validates required database environment variables before attempting
 * a network connection.
 */
function validateDatabaseConfig(mongoUri, dbName) {
  if (!mongoUri || !mongoUri.trim()) {
    throw new Error(
      "MONGODB_URI is missing. Set MONGODB_URI in server environment variables before starting the server."
    );
  }

  if (
    mongoUri.includes("<username>") ||
    mongoUri.includes("<password>") ||
    mongoUri.includes("<cluster-url>")
  ) {
    throw new Error(
      "MONGODB_URI still contains placeholder values. Replace them with real credentials."
    );
  }

  if (!dbName || !dbName.trim()) {
    throw new Error(
      "DB_NAME is missing. Set DB_NAME in server environment variables (for example, DB_NAME=lost_and_found_portal)."
    );
  }
}

/**
 * Connects Mongoose to MongoDB and returns the active connection.
 * Reuses an existing connection or in-flight promise when warm.
 * Throws a sanitized error if configuration is invalid or connection fails.
 */
async function connectDB(
  mongoUri = process.env.MONGODB_URI,
  dbName = process.env.DB_NAME
) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  validateDatabaseConfig(mongoUri, dbName);

  // Some campus or corporate networks block SRV DNS queries required by
  // mongodb+srv:// Atlas URIs. Using public DNS resolvers avoids that issue
  // without changing local mongodb:// connections.
  if (mongoUri.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
  }

  if (!cachedConnectionPromise) {
    cachedConnectionPromise = mongoose
      .connect(mongoUri, {
        dbName: dbName.trim(),
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(
          `MongoDB connected successfully (host: ${conn.connection.host}, db: ${conn.connection.name})`
        );
        return conn;
      })
      .catch((error) => {
        cachedConnectionPromise = null;
        const safeMessage = sanitizeMessage(error.message);
        throw new Error(`MongoDB connection failed: ${safeMessage}`);
      });
  }

  return cachedConnectionPromise;
}

module.exports = connectDB;
