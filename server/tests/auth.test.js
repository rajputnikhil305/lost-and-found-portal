// ============================================================
// tests/auth.test.js -- Authentication API Integration Tests
// ============================================================
//
// PURPOSE:
//   Verifies registration, duplicate account handling, login,
//   invalid credentials, password hashing, and protected route
//   access against the Express app using Node's built-in test
//   runner (node --test).
//
// NOTE ON DATABASE STUB:
//   To run deterministically without requiring external Atlas
//   credentials or network access, User model static methods
//   (findOne, create, findById) are backed by an in-memory Map
//   for this test suite while Express routing, middleware,
//   validation, bcryptjs hashing, and JWT verification run live.
// ============================================================

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { app } = require("../server");

function buildInMemoryUserStore() {
  const usersById = new Map();
  let nextId = 1;

  function toPublicOrSelected(doc, selectFields) {
    if (!doc) return null;
    const copy = { ...doc };
    if (!selectFields || !selectFields.includes("+passwordHash")) {
      delete copy.passwordHash;
    }
    return copy;
  }

  return {
    clear() {
      usersById.clear();
      nextId = 1;
    },
    getRawByEmail(email) {
      for (const user of usersById.values()) {
        if (user.email === email) return user;
      }
      return null;
    },
    findOne(query) {
      const match = this.getRawByEmail(query.email);
      return {
        select(fields) {
          return Promise.resolve(toPublicOrSelected(match, fields));
        },
        then(resolve, reject) {
          return Promise.resolve(toPublicOrSelected(match, "")).then(
            resolve,
            reject
          );
        },
      };
    },
    async create({ name, email, passwordHash }) {
      if (this.getRawByEmail(email)) {
        const dupError = new Error("Duplicate key");
        dupError.code = 11000;
        throw dupError;
      }
      const now = new Date();
      const created = {
        _id: `65000000000000000000000${nextId++}`,
        name,
        email,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      };
      usersById.set(created._id, created);
      return { ...created };
    },
    findById(id) {
      const match = usersById.get(String(id)) || null;
      return {
        select(fields) {
          return Promise.resolve(toPublicOrSelected(match, fields));
        },
      };
    },
  };
}

describe("Authentication API (/api/auth)", () => {
  let server;
  let baseUrl;
  let store;
  let originalEnvSecret;
  let originalEnvExpires;
  let originalFindOne;
  let originalCreate;
  let originalFindById;

  before(async () => {
    originalEnvSecret = process.env.JWT_SECRET;
    originalEnvExpires = process.env.JWT_EXPIRES_IN;
    process.env.JWT_SECRET = "test_only_jwt_secret_key_for_unit_suite";
    process.env.JWT_EXPIRES_IN = "1h";

    store = buildInMemoryUserStore();
    originalFindOne = User.findOne;
    originalCreate = User.create;
    originalFindById = User.findById;

    User.findOne = (query) => store.findOne(query);
    User.create = (data) => store.create(data);
    User.findById = (id) => store.findById(id);

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}/api/auth`;
        resolve();
      });
    });
  });

  after(async () => {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    User.findById = originalFindById;

    if (originalEnvSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalEnvSecret;
    }

    if (originalEnvExpires === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = originalEnvExpires;
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(() => {
    store.clear();
  });

  it("registers a new user, hashes the password, and returns a JWT without passwordHash", async () => {
    const res = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Asha Verma",
        email: "Asha@Campus.edu",
        password: "password123",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.equal(body.user.name, "Asha Verma");
    assert.equal(body.user.email, "asha@campus.edu");
    assert.equal(body.user.passwordHash, undefined);
    assert.equal(body.user.password, undefined);

    const saved = store.getRawByEmail("asha@campus.edu");
    assert.ok(saved.passwordHash);
    assert.notEqual(saved.passwordHash, "password123");
    assert.ok(saved.passwordHash.startsWith("$2"));
  });

  it("rejects registration with invalid or missing fields", async () => {
    const res = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "A",
        email: "not-an-email",
        password: "123",
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.ok(body.errors.name);
    assert.ok(body.errors.email);
    assert.ok(body.errors.password);
  });

  it("rejects duplicate account registration with 409 Conflict", async () => {
    await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Asha Verma",
        email: "asha@campus.edu",
        password: "password123",
      }),
    });

    const dupRes = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Asha Duplicate",
        email: "ASHA@CAMPUS.EDU",
        password: "password456",
      }),
    });

    const body = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(body.success, false);
    assert.match(body.message, /already exists/i);
  });

  it("logs in an existing user with valid credentials and returns a JWT", async () => {
    await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Rohan Mehta",
        email: "rohan@campus.edu",
        password: "securePassword1",
      }),
    });

    const loginRes = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "rohan@campus.edu",
        password: "securePassword1",
      }),
    });

    const body = await loginRes.json();
    assert.equal(loginRes.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.equal(body.user.email, "rohan@campus.edu");
    assert.equal(body.user.passwordHash, undefined);
  });

  it("rejects login with wrong password or unknown email", async () => {
    await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Rohan Mehta",
        email: "rohan@campus.edu",
        password: "securePassword1",
      }),
    });

    const wrongPassRes = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "rohan@campus.edu",
        password: "wrongPassword",
      }),
    });
    assert.equal(wrongPassRes.status, 401);
    const wrongPassBody = await wrongPassRes.json();
    assert.equal(wrongPassBody.message, "Invalid email or password.");

    const unknownEmailRes = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "nobody@campus.edu",
        password: "securePassword1",
      }),
    });
    assert.equal(unknownEmailRes.status, 401);
    const unknownBody = await unknownEmailRes.json();
    assert.equal(unknownBody.message, "Invalid email or password.");
  });

  it("blocks unauthorized access to /api/auth/me for missing, malformed, invalid, and expired tokens", async () => {
    // 1. Missing token
    const missingRes = await fetch(`${baseUrl}/me`);
    assert.equal(missingRes.status, 401);

    // 2. Malformed header
    const malformedRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Token abc123" },
    });
    assert.equal(malformedRes.status, 401);

    // 3. Tampered / invalid token
    const invalidRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(invalidRes.status, 401);

    // 4. Expired token
    const expiredToken = jwt.sign(
      { userId: "650000000000000000000001" },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
    const expiredBody = await expiredRes.json();
    assert.match(expiredBody.message, /expired/i);
  });

  it("allows /api/auth/me when given a valid JWT from login", async () => {
    const regRes = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Meera Nair",
        email: "meera@campus.edu",
        password: "campusPass99",
      }),
    });
    const regBody = await regRes.json();

    const meRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${regBody.token}` },
    });
    const meBody = await meRes.json();
    assert.equal(meRes.status, 200);
    assert.equal(meBody.success, true);
    assert.equal(meBody.user.email, "meera@campus.edu");
    assert.equal(meBody.user.passwordHash, undefined);
  });
});

