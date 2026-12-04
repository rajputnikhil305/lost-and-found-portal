// ============================================================
// models/Item.js -- Mongoose Item Schema and Model
// ============================================================
//
// PURPOSE:
//   Defines the structure, validation rules, relationships, and
//   search indexes for lost and found item reports stored in the
//   "items" MongoDB collection.
// ============================================================

const mongoose = require("mongoose");

const ITEM_CATEGORIES = [
  "electronics",
  "documents",
  "clothing",
  "accessories",
  "keys",
  "bags",
  "books",
  "other",
];

const ITEM_TYPES = ["lost", "found"];
const ITEM_STATUSES = ["open", "resolved"];

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Item title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters long"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters long"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      lowercase: true,
      enum: {
        values: ITEM_CATEGORIES,
        message: "Category '{VALUE}' is not supported",
      },
    },
    type: {
      type: String,
      required: [true, "Report type is required"],
      trim: true,
      lowercase: true,
      enum: {
        values: ITEM_TYPES,
        message: "Type must be either 'lost' or 'found'",
      },
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      minlength: [2, "Location must be at least 2 characters long"],
      maxlength: [120, "Location cannot exceed 120 characters"],
    },
    dateLostOrFound: {
      type: Date,
      required: [true, "Date lost or found is required"],
      validate: {
        validator: function (value) {
          if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
            return false;
          }
          // Allow a 24-hour buffer so timezone offsets around today do not fail
          const maxAllowedDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
          return value <= maxAllowedDate;
        },
        message: "Date lost or found cannot be in the future",
      },
    },
    imageUrl: {
      type: String,
      default: null,
      trim: true,
      validate: {
        validator: function (value) {
          if (value === null || value === "") {
            return true;
          }
          return (
            value.startsWith("/uploads/") ||
            value.startsWith("http://") ||
            value.startsWith("https://")
          );
        },
        message: "imageUrl must be a valid /uploads/ path or HTTP/HTTPS URL",
      },
    },
    imagePublicId: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      trim: true,
      lowercase: true,
      enum: {
        values: ITEM_STATUSES,
        message: "Status must be either 'open' or 'resolved'",
      },
      default: "open",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Reporter user reference is required"],
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields
  }
);

// ----------------------------------------------------------
// Indexes for common queries and search
// ----------------------------------------------------------

// Speeds up browsing with filters (status, type, category) sorted by newest first
itemSchema.index({ status: 1, type: 1, category: 1, createdAt: -1 });

// Speeds up fetching a specific user's reported items on their dashboard
itemSchema.index({ createdBy: 1, createdAt: -1 });

// Speeds up sorting or filtering by when the item was lost or found
itemSchema.index({ dateLostOrFound: -1 });

// Enables keyword search across title, description, and location
itemSchema.index({ title: "text", description: "text", location: "text" });

const Item = mongoose.model("Item", itemSchema);

module.exports = Item;

