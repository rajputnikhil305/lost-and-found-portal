// ============================================================
// utils/validation.js -- Input Validation Helpers
// ============================================================
//
// PURPOSE:
//   Validates incoming request payloads before hitting the
//   database so users get clear, consistent 400 error messages.
// ============================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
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

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  MIN_PASSWORD_LENGTH,
};

