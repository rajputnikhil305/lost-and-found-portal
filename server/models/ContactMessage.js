// ============================================================
// models/ContactMessage.js -- Contact / Claim Messages Model
// ============================================================
//
// PURPOSE:
//   Stores real contact messages sent by campus members who
//   found a lost item or are claiming a found item, so both
//   parties can see each other's contact information.
// ============================================================

const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: [true, "Item reference is required"],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Sender user reference is required"],
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recipient user reference is required"],
    },
    senderName: {
      type: String,
      required: [true, "Sender name is required"],
      trim: true,
      maxlength: [60, "Sender name cannot exceed 60 characters"],
    },
    senderEmail: {
      type: String,
      required: [true, "Sender email is required"],
      trim: true,
      lowercase: true,
    },
    contactDetails: {
      type: String,
      default: "",
      trim: true,
      maxlength: [120, "Contact details cannot exceed 120 characters"],
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      minlength: [5, "Message must be at least 5 characters long"],
      maxlength: [500, "Message cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
  }
);

contactMessageSchema.index({ item: 1, createdAt: -1 });
contactMessageSchema.index({ recipient: 1, createdAt: -1 });

const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);

module.exports = ContactMessage;

