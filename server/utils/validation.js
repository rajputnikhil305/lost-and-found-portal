// ============================================================
// utils/validation.js -- Input and Query Validation Helpers
// ============================================================
//
// PURPOSE:
//   Validates incoming request bodies and query parameters
//   before constructing MongoDB queries or writing documents.
// ============================================================

const mongoose = require("mongoose");
const Item = require("../models/Item");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

const ITEM_CATEGORIES = Item.schema.path("category").enumValues;
const ITEM_TYPES = Item.schema.path("type").enumValues;
const ITEM_STATUSES = Item.schema.path("status").enumValues;
const SORT_KEYS = ["newest", "oldest", "date_desc", "date_asc"];

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Escapes special regular-expression characters so user search text
 * is matched literally and cannot cause ReDoS or regex syntax errors.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateRegisterInput(body = {}) {
  const errors = {};
  const { name, email, password } = body;

  if (!isNonEmptyString(name)) {
    errors.name = "Name is required";
  } else if (name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters long";
  } else if (name.trim().length > 60) {
    errors.name = "Name cannot exceed 60 characters";
  }

  if (!isNonEmptyString(email)) {
    errors.email = "Email address is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Please provide a valid email address";
  }

  if (typeof password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`;
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function validateLoginInput(body = {}) {
  const errors = {};
  const { email, password } = body;

  if (!isNonEmptyString(email)) {
    errors.email = "Email address is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Please provide a valid email address";
  }

  if (typeof password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Shared validator for individual item fields.
 * Used by both create (all required fields) and update (partial fields).
 */
function validateItemFields(body = {}, { isUpdate = false } = {}) {
  const errors = {};
  const sanitized = {};

  if (!isUpdate || body.title !== undefined) {
    if (!isNonEmptyString(body.title)) {
      errors.title = "Item title is required";
    } else if (body.title.trim().length < 3 || body.title.trim().length > 100) {
      errors.title = "Title must be between 3 and 100 characters";
    } else {
      sanitized.title = body.title.trim();
    }
  }

  if (!isUpdate || body.description !== undefined) {
    if (!isNonEmptyString(body.description)) {
      errors.description = "Description is required";
    } else if (
      body.description.trim().length < 10 ||
      body.description.trim().length > 1000
    ) {
      errors.description = "Description must be between 10 and 1000 characters";
    } else {
      sanitized.description = body.description.trim();
    }
  }

  if (!isUpdate || body.category !== undefined) {
    if (!isNonEmptyString(body.category)) {
      errors.category = "Category is required";
    } else {
      const normalized = body.category.trim().toLowerCase();
      if (!ITEM_CATEGORIES.includes(normalized)) {
        errors.category = `Category must be one of: ${ITEM_CATEGORIES.join(", ")}`;
      } else {
        sanitized.category = normalized;
      }
    }
  }

  if (!isUpdate || body.type !== undefined) {
    if (!isNonEmptyString(body.type)) {
      errors.type = "Report type is required";
    } else {
      const normalized = body.type.trim().toLowerCase();
      if (!ITEM_TYPES.includes(normalized)) {
        errors.type = `Type must be one of: ${ITEM_TYPES.join(", ")}`;
      } else {
        sanitized.type = normalized;
      }
    }
  }

  if (!isUpdate || body.location !== undefined) {
    if (!isNonEmptyString(body.location)) {
      errors.location = "Location is required";
    } else if (
      body.location.trim().length < 2 ||
      body.location.trim().length > 120
    ) {
      errors.location = "Location must be between 2 and 120 characters";
    } else {
      sanitized.location = body.location.trim();
    }
  }

  if (!isUpdate || body.dateLostOrFound !== undefined) {
    if (body.dateLostOrFound === undefined || body.dateLostOrFound === null || body.dateLostOrFound === "") {
      errors.dateLostOrFound = "Date lost or found is required";
    } else {
      const parsedDate = new Date(body.dateLostOrFound);
      const maxAllowedDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.dateLostOrFound = "Please provide a valid date";
      } else if (parsedDate > maxAllowedDate) {
        errors.dateLostOrFound = "Date lost or found cannot be in the future";
      } else {
        sanitized.dateLostOrFound = parsedDate;
      }
    }
  }

  if (body.imageUrl !== undefined) {
    if (body.imageUrl === null || body.imageUrl === "") {
      sanitized.imageUrl = null;
    } else if (typeof body.imageUrl !== "string") {
      errors.imageUrl = "imageUrl must be a string";
    } else {
      const trimmedUrl = body.imageUrl.trim();
      const isValidPrefix =
        trimmedUrl.startsWith("/uploads/") ||
        trimmedUrl.startsWith("http://") ||
        trimmedUrl.startsWith("https://");
      if (!isValidPrefix) {
        errors.imageUrl =
          "imageUrl must start with /uploads/, http://, or https://";
      } else {
        sanitized.imageUrl = trimmedUrl;
      }
    }
  }

  return { errors, sanitized };
}

function validateCreateItemInput(body = {}) {
  const { errors, sanitized } = validateItemFields(body, { isUpdate: false });
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

function validateUpdateItemInput(body = {}, { hasUploadedFile = false } = {}) {
  const { errors, sanitized } = validateItemFields(body, { isUpdate: true });
  if (
    Object.keys(errors).length === 0 &&
    Object.keys(sanitized).length === 0 &&
    !hasUploadedFile
  ) {
    errors.body = "Provide at least one editable item field to update";
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

function validateStatusInput(body = {}) {
  const errors = {};
  const { status } = body;

  if (!isNonEmptyString(status)) {
    errors.status = "Status is required";
  } else {
    const normalized = status.trim().toLowerCase();
    if (!ITEM_STATUSES.includes(normalized)) {
      errors.status = `Status must be one of: ${ITEM_STATUSES.join(", ")}`;
    } else {
      return { isValid: true, errors, status: normalized };
    }
  }

  return { isValid: false, errors, status: null };
}

/**
 * Validates and normalizes GET /api/items query parameters.
 * Rejects non-string values (prevents NoSQL operator injection like ?type[$ne]=lost).
 */
function validateItemQueryParams(query = {}) {
  const errors = {};
  const parsed = {
    search: "",
    type: null,
    category: null,
    location: "",
    status: "open",
    sort: "newest",
    page: 1,
    limit: 10,
  };

  const allowedQueryKeys = [
    "search",
    "type",
    "category",
    "location",
    "status",
    "sort",
    "page",
    "limit",
  ];

  for (const key of Object.keys(query)) {
    if (!allowedQueryKeys.includes(key)) {
      errors[key] = `Unsupported query parameter '${key}'`;
    } else if (query[key] !== undefined && typeof query[key] !== "string") {
      errors[key] = `Query parameter '${key}' must be a string`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors, parsed };
  }

  if (query.search !== undefined) {
    const trimmed = query.search.trim();
    if (trimmed.length > 100) {
      errors.search = "Search query cannot exceed 100 characters";
    } else {
      parsed.search = trimmed;
    }
  }

  if (query.type !== undefined && query.type.trim() !== "") {
    const normalized = query.type.trim().toLowerCase();
    if (!ITEM_TYPES.includes(normalized)) {
      errors.type = `Type filter must be one of: ${ITEM_TYPES.join(", ")}`;
    } else {
      parsed.type = normalized;
    }
  }

  if (query.category !== undefined && query.category.trim() !== "") {
    const normalized = query.category.trim().toLowerCase();
    if (!ITEM_CATEGORIES.includes(normalized)) {
      errors.category = `Category filter must be one of: ${ITEM_CATEGORIES.join(", ")}`;
    } else {
      parsed.category = normalized;
    }
  }

  if (query.location !== undefined && query.location.trim() !== "") {
    const trimmed = query.location.trim();
    if (trimmed.length > 120) {
      errors.location = "Location filter cannot exceed 120 characters";
    } else {
      parsed.location = trimmed;
    }
  }

  if (query.status !== undefined && query.status.trim() !== "") {
    const normalized = query.status.trim().toLowerCase();
    const allowedStatusFilters = [...ITEM_STATUSES, "all"];
    if (!allowedStatusFilters.includes(normalized)) {
      errors.status = `Status filter must be one of: ${allowedStatusFilters.join(", ")}`;
    } else {
      parsed.status = normalized;
    }
  }

  if (query.sort !== undefined && query.sort.trim() !== "") {
    const normalized = query.sort.trim().toLowerCase();
    if (!SORT_KEYS.includes(normalized)) {
      errors.sort = `Sort must be one of: ${SORT_KEYS.join(", ")}`;
    } else {
      parsed.sort = normalized;
    }
  }

  if (query.page !== undefined && query.page.trim() !== "") {
    if (!/^\d+$/.test(query.page.trim())) {
      errors.page = "Page must be a positive integer";
    } else {
      const pageNum = Number.parseInt(query.page.trim(), 10);
      if (pageNum < 1) {
        errors.page = "Page must be at least 1";
      } else {
        parsed.page = pageNum;
      }
    }
  }

  if (query.limit !== undefined && query.limit.trim() !== "") {
    if (!/^\d+$/.test(query.limit.trim())) {
      errors.limit = "Limit must be a positive integer";
    } else {
      const limitNum = Number.parseInt(query.limit.trim(), 10);
      if (limitNum < 1 || limitNum > 50) {
        errors.limit = "Limit must be between 1 and 50";
      } else {
        parsed.limit = limitNum;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    parsed,
  };
}

function validateContactInput(body = {}) {
  const errors = {};
  const sanitized = {};

  if (!isNonEmptyString(body.message)) {
    errors.message = "Message is required";
  } else if (
    body.message.trim().length < 5 ||
    body.message.trim().length > 500
  ) {
    errors.message = "Message must be between 5 and 500 characters";
  } else {
    sanitized.message = body.message.trim();
  }

  if (body.contactDetails !== undefined && body.contactDetails !== null) {
    if (typeof body.contactDetails !== "string") {
      errors.contactDetails = "Contact details must be a string";
    } else if (body.contactDetails.trim().length > 120) {
      errors.contactDetails = "Contact details cannot exceed 120 characters";
    } else {
      sanitized.contactDetails = body.contactDetails.trim();
    }
  } else {
    sanitized.contactDetails = "";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateCreateItemInput,
  validateUpdateItemInput,
  validateStatusInput,
  validateItemQueryParams,
  validateContactInput,
  isValidObjectId,
  escapeRegex,
  MIN_PASSWORD_LENGTH,
  ITEM_CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
};
