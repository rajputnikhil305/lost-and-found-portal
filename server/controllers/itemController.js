// ============================================================
// controllers/itemController.js -- Item Report Controllers
// ============================================================
//
// PURPOSE:
//   Implements CRUD, search, filtering, pagination, status
//   updates, and ownership verification for lost/found items.
// ============================================================

const Item = require("../models/Item");
const ContactMessage = require("../models/ContactMessage");
const imageUploadService = require("../services/imageUploadService");
const {
  validateCreateItemInput,
  validateUpdateItemInput,
  validateStatusInput,
  validateItemQueryParams,
  validateContactInput,
  isValidObjectId,
  escapeRegex,
} = require("../utils/validation");

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  date_desc: { dateLostOrFound: -1, createdAt: -1 },
  date_asc: { dateLostOrFound: 1, createdAt: -1 },
};

function formatCreatedBy(createdBy) {
  if (!createdBy) {
    return null;
  }
  if (typeof createdBy === "object" && createdBy._id) {
    return {
      id: String(createdBy._id),
      name: createdBy.name,
      email: createdBy.email,
    };
  }
  return String(createdBy);
}

function formatItemResponse(item) {
  return {
    id: String(item._id),
    title: item.title,
    description: item.description,
    category: item.category,
    type: item.type,
    location: item.location,
    dateLostOrFound: item.dateLostOrFound,
    imageUrl: item.imageUrl ?? null,
    imagePublicId: item.imagePublicId ?? null,
    status: item.status,
    createdBy: formatCreatedBy(item.createdBy),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

/**
 * Builds a safe Mongoose filter object strictly from validated query values.
 * Never passes raw req.query directly into Item.find().
 */
function buildItemFilter(parsed) {
  const filter = {};

  if (parsed.status !== "all") {
    filter.status = parsed.status;
  }

  if (parsed.type) {
    filter.type = parsed.type;
  }

  if (parsed.category) {
    filter.category = parsed.category;
  }

  if (parsed.location) {
    filter.location = new RegExp(escapeRegex(parsed.location), "i");
  }

  if (parsed.search) {
    const searchRegex = new RegExp(escapeRegex(parsed.search), "i");
    filter.$or = [{ title: searchRegex }, { description: searchRegex }];
  }

  return filter;
}

/**
 * Shared helper that validates :id, fetches the item, and enforces ownership.
 * Sends 400, 404, or 403 directly when checks fail and returns null.
 */
async function findOwnedItemOrRespond(id, userId, res) {
  if (!isValidObjectId(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid item ID format.",
    });
    return null;
  }

  const item = await Item.findById(id);
  if (!item) {
    res.status(404).json({
      success: false,
      message: "Item report not found.",
    });
    return null;
  }

  const ownerId =
    item.createdBy && item.createdBy._id
      ? item.createdBy._id
      : item.createdBy;

  if (String(ownerId) !== String(userId)) {
    res.status(403).json({
      success: false,
      message: "You do not have permission to modify this item report.",
    });
    return null;
  }

  return item;
}

/**
 * GET /api/items
 * Public route -- lists open items (by default) with search, filters, sorting, and pagination.
 */
async function getItems(req, res, next) {
  try {
    const { isValid, errors, parsed } = validateItemQueryParams(req.query);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const filter = buildItemFilter(parsed);
    const sortSpec = SORT_OPTIONS[parsed.sort] || SORT_OPTIONS.newest;
    const skip = (parsed.page - 1) * parsed.limit;

    const [items, totalItems] = await Promise.all([
      Item.find(filter)
        .populate("createdBy", "name email")
        .sort(sortSpec)
        .skip(skip)
        .limit(parsed.limit),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalItems / parsed.limit);

    return res.status(200).json({
      success: true,
      items: items.map(formatItemResponse),
      pagination: {
        totalItems,
        totalPages,
        currentPage: parsed.page,
        limit: parsed.limit,
        hasNextPage: parsed.page < totalPages,
        hasPrevPage: parsed.page > 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/mine
 * Protected route -- lists all reports created by the authenticated user (open and resolved).
 */
async function getMyItems(req, res, next) {
  try {
    const queryWithDefaultStatus = {
      status: "all",
      ...req.query,
    };
    const { isValid, errors, parsed } = validateItemQueryParams(
      queryWithDefaultStatus
    );
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const filter = {
      ...buildItemFilter(parsed),
      createdBy: req.userId,
    };
    const sortSpec = SORT_OPTIONS[parsed.sort] || SORT_OPTIONS.newest;
    const skip = (parsed.page - 1) * parsed.limit;

    const [items, totalItems] = await Promise.all([
      Item.find(filter)
        .populate("createdBy", "name email")
        .sort(sortSpec)
        .skip(skip)
        .limit(parsed.limit),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalItems / parsed.limit);

    return res.status(200).json({
      success: true,
      items: items.map(formatItemResponse),
      pagination: {
        totalItems,
        totalPages,
        currentPage: parsed.page,
        limit: parsed.limit,
        hasNextPage: parsed.page < totalPages,
        hasPrevPage: parsed.page > 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/:id
 * Public route -- retrieves a single item report by ID.
 */
async function getItemById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID format.",
      });
    }

    const item = await Item.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item report not found.",
      });
    }

    return res.status(200).json({
      success: true,
      item: formatItemResponse(item),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/items
 * Protected route -- creates a new lost or found item report for req.userId.
 * Supports optional multipart image upload (field name: "image").
 */
async function createItem(req, res, next) {
  let uploadedImage = null;

  try {
    const { isValid, errors, sanitized } = validateCreateItemInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    // Upload image to Cloudinary only after text fields pass validation
    if (req.file) {
      uploadedImage = await imageUploadService.uploadItemImage(req.file);
    }

    const created = await Item.create({
      ...sanitized,
      imageUrl: uploadedImage
        ? uploadedImage.imageUrl
        : sanitized.imageUrl ?? null,
      imagePublicId: uploadedImage ? uploadedImage.imagePublicId : null,
      status: "open",
      createdBy: req.userId,
    });

    const populated = await Item.findById(created._id).populate(
      "createdBy",
      "name email"
    );

    return res.status(201).json({
      success: true,
      message: "Item report created successfully.",
      item: formatItemResponse(populated || created),
    });
  } catch (err) {
    // Roll back Cloudinary upload if DB creation failed after a successful upload
    if (uploadedImage && uploadedImage.imagePublicId) {
      try {
        await imageUploadService.deleteItemImage(uploadedImage.imagePublicId);
      } catch (cleanupErr) {
        console.error(
          `[WARN] Failed to roll back uploaded image (${uploadedImage.imagePublicId}): ${cleanupErr.message}`
        );
      }
    }

    if (err && err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError ? firstError.message : "Invalid item data.",
      });
    }
    return next(err);
  }
}

/**
 * PUT /api/items/:id
 * Protected route -- updates an item report owned by req.userId.
 * Supports optional multipart image replacement (field name: "image").
 */
async function updateItem(req, res, next) {
  let uploadedImage = null;

  try {
    const item = await findOwnedItemOrRespond(req.params.id, req.userId, res);
    if (!item) {
      return;
    }

    const { isValid, errors, sanitized } = validateUpdateItemInput(req.body, {
      hasUploadedFile: Boolean(req.file),
    });
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const previousPublicId = item.imagePublicId;

    if (req.file) {
      uploadedImage = await imageUploadService.uploadItemImage(req.file);
    }

    Object.assign(item, sanitized);
    if (uploadedImage) {
      item.imageUrl = uploadedImage.imageUrl;
      item.imagePublicId = uploadedImage.imagePublicId;
    }

    await item.save();

    if (uploadedImage && previousPublicId) {
      try {
        await imageUploadService.deleteItemImage(previousPublicId);
      } catch (cleanupErr) {
        console.error(
          `[WARN] Failed to delete replaced cloud image (${previousPublicId}): ${cleanupErr.message}`
        );
      }
    }

    const populated = await Item.findById(item._id).populate(
      "createdBy",
      "name email"
    );

    return res.status(200).json({
      success: true,
      message: "Item report updated successfully.",
      item: formatItemResponse(populated || item),
    });
  } catch (err) {
    if (uploadedImage && uploadedImage.imagePublicId) {
      try {
        await imageUploadService.deleteItemImage(uploadedImage.imagePublicId);
      } catch (cleanupErr) {
        console.error(
          `[WARN] Failed to roll back uploaded image (${uploadedImage.imagePublicId}): ${cleanupErr.message}`
        );
      }
    }

    if (err && err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError ? firstError.message : "Invalid item update data.",
      });
    }
    return next(err);
  }
}

/**
 * PATCH /api/items/:id/status
 * Protected route -- marks an owned item report as "open" or "resolved".
 */
async function updateItemStatus(req, res, next) {
  try {
    const item = await findOwnedItemOrRespond(req.params.id, req.userId, res);
    if (!item) {
      return;
    }

    const { isValid, errors, status } = validateStatusInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    item.status = status;
    await item.save();

    const populated = await Item.findById(item._id).populate(
      "createdBy",
      "name email"
    );

    return res.status(200).json({
      success: true,
      message: `Item report marked as ${status}.`,
      item: formatItemResponse(populated || item),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/items/:id
 * Protected route -- deletes an item report owned by req.userId and cleans up any cloud image.
 */
async function deleteItem(req, res, next) {
  try {
    const item = await findOwnedItemOrRespond(req.params.id, req.userId, res);
    if (!item) {
      return;
    }

    if (item.imagePublicId) {
      try {
        await imageUploadService.deleteItemImage(item.imagePublicId);
      } catch (cleanupErr) {
        console.error(
          `[WARN] Failed to delete cloud image (${item.imagePublicId}): ${cleanupErr.message}`
        );
      }
    }

    await Item.findByIdAndDelete(item._id);
    await ContactMessage.deleteMany({ item: item._id });

    return res.status(200).json({
      success: true,
      message: "Item report deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/items/:id/contact
 * Protected route -- sends a contact message to the item's owner (e.g. "I found this").
 */
async function sendItemContact(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID format.",
      });
    }

    const item = await Item.findById(req.params.id).populate(
      "createdBy",
      "name email"
    );
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item report not found.",
      });
    }

    const ownerId =
      item.createdBy && item.createdBy._id
        ? item.createdBy._id
        : item.createdBy;

    if (String(ownerId) === String(req.userId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot send a contact message on your own report.",
      });
    }

    if (item.status !== "open") {
      return res.status(400).json({
        success: false,
        message: "This report has already been marked as resolved.",
      });
    }

    const { isValid, errors, sanitized } = validateContactInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({
        success: false,
        message: firstError,
        errors,
      });
    }

    const contact = await ContactMessage.create({
      item: item._id,
      sender: req.userId,
      recipient: ownerId,
      senderName: req.user.name,
      senderEmail: req.user.email,
      contactDetails: sanitized.contactDetails,
      message: sanitized.message,
    });

    return res.status(201).json({
      success: true,
      message: "Your message and contact details have been sent to the reporter.",
      contact: {
        id: String(contact._id),
        item: String(contact.item),
        senderName: contact.senderName,
        senderEmail: contact.senderEmail,
        contactDetails: contact.contactDetails,
        message: contact.message,
        createdAt: contact.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/:id/contacts
 * Protected owner-only route -- retrieves responses sent by other users for an item.
 */
async function getItemContacts(req, res, next) {
  try {
    const item = await findOwnedItemOrRespond(req.params.id, req.userId, res);
    if (!item) {
      return;
    }

    const contacts = await ContactMessage.find({ item: item._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      contacts: contacts.map((c) => ({
        id: String(c._id),
        item: String(c.item),
        senderName: c.senderName,
        senderEmail: c.senderEmail,
        contactDetails: c.contactDetails || "",
        message: c.message,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getItems,
  getMyItems,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
  sendItemContact,
  getItemContacts,
};

