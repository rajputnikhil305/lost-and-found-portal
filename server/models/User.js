// ============================================================
// models/User.js -- Mongoose User Schema and Model
// ============================================================
//
// PURPOSE:
//   Defines the structure and validation rules for user documents
//   stored in the "users" MongoDB collection.
//
// SECURITY NOTE:
//   Never store plaintext passwords. Only store the one-way hash
//   produced by bcryptjs in passwordHash. Setting select: false
//   prevents passwordHash from being returned in normal queries
//   unless explicitly requested during login verification.
// ============================================================

const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [60, "Name cannot exceed 60 characters"],
    },
    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true, // Creates a unique index on email in MongoDB
      lowercase: true,
      trim: true,
      maxlength: [120, "Email address cannot exceed 120 characters"],
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
      select: false,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;

