// ============================================================
// tests/upload.test.js -- Image Upload & Validation Tests
// ============================================================
//
// PURPOSE:
//   Verifies multipart/form-data handling with Multer, size
//   limits, MIME + magic-byte validation, auth-before-upload,
//   upload failure rollback (no incomplete DB items), and
//   cloud asset cleanup on item deletion.
//
// NOTE:
//   Cloudinary network calls are stubbed in this offline suite;
//   real Cloudinary upload requires valid CLOUDINARY_* credentials
//   in server/.env.
// ============================================================

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/User");
const Item = require("../models/Item");
const ContactMessage = require("../models/ContactMessage");
const imageUploadService = require("../services/imageUploadService");
const { app } = require("../server");

function makePngBuffer(extraBytes = 32) {
  const header = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
  ]);
  return Buffer.concat([header, Buffer.alloc(extraBytes, 0x01)]);
}

function makeItemFormData(fields = {}, fileSpec = null) {
  const form = new FormData();
  const defaults = {
    title: "Canvas Tote Bag",
    description: "Found near the campus auditorium front entrance.",
    category: "bags",
    type: "found",
    location: "Main Auditorium",
    dateLostOrFound: "2026-12-03",
    ...fields,
  };

  for (const [key, value] of Object.entries(defaults)) {
    form.append(key, value);
  }

  if (fileSpec) {
    const blob = new Blob([fileSpec.buffer], { type: fileSpec.mime });
    form.append(fileSpec.fieldName || "image", blob, fileSpec.filename);
  }

  return form;
}

function buildInMemoryStores() {
  const usersById = new Map();
  const itemsById = new Map();
  let userCounter = 1;
  let itemCounter = 1;

  function makeObjectId(seed) {
    return new mongoose.Types.ObjectId(
      String(seed).padStart(24, "0")
    ).toString();
  }

  function formatUser(doc, selectFields) {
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
      itemsById.clear();
      userCounter = 1;
      itemCounter = 1;
    },
    itemCount() {
      return itemsById.size;
    },
    userModel: {
      findOne(query) {
        let match = null;
        for (const u of usersById.values()) {
          if (u.email === query.email) {
            match = u;
            break;
          }
        }
        return {
          select(fields) {
            return Promise.resolve(formatUser(match, fields));
          },
          then(resolve, reject) {
            return Promise.resolve(formatUser(match, "")).then(resolve, reject);
          },
        };
      },
      async create({ name, email, passwordHash }) {
        const now = new Date();
        const created = {
          _id: makeObjectId(`3000${userCounter++}`),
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
            return Promise.resolve(formatUser(match, fields));
          },
        };
      },
    },
    itemModel: {
      findById(id) {
        const raw = itemsById.get(String(id)) || null;
        let populateField = null;
        return {
          populate(field) {
            populateField = field;
            return this;
          },
          then(resolve, reject) {
            if (!raw) return Promise.resolve(null).then(resolve, reject);
            const copy = { ...raw };
            if (populateField === "createdBy") {
              const owner = usersById.get(String(raw.createdBy));
              if (owner) {
                copy.createdBy = {
                  _id: owner._id,
                  name: owner.name,
                  email: owner.email,
                };
              }
            }
            return Promise.resolve(copy).then(resolve, reject);
          },
        };
      },
      async create(data) {
        const now = new Date();
        const created = {
          _id: makeObjectId(`4000${itemCounter++}`),
          imageUrl: null,
          imagePublicId: null,
          status: "open",
          ...data,
          createdAt: now,
          updatedAt: now,
        };
        itemsById.set(created._id, created);
        return { ...created };
      },
      async findByIdAndDelete(id) {
        const existing = itemsById.get(String(id)) || null;
        itemsById.delete(String(id));
        return existing;
      },
    },
  };
}

describe("Item Image Upload (/api/items)", () => {
  let server;
  let baseUrl;
  let stores;
  let originalEnvSecret;
  let originalUserMethods;
  let originalItemMethods;
  let originalContactDeleteMany;
  let originalUploadFn;
  let originalDeleteFn;

  async function registerUser(name, email) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password: "password123" }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    return body;
  }

  before(async () => {
    originalEnvSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test_only_jwt_secret_key_for_upload_suite";

    stores = buildInMemoryStores();

    originalUserMethods = {
      findOne: User.findOne,
      create: User.create,
      findById: User.findById,
    };
    originalItemMethods = {
      findById: Item.findById,
      create: Item.create,
      findByIdAndDelete: Item.findByIdAndDelete,
    };
    originalUploadFn = imageUploadService.uploadItemImage;
    originalDeleteFn = imageUploadService.deleteItemImage;
    originalContactDeleteMany = ContactMessage.deleteMany;

    User.findOne = (q) => stores.userModel.findOne(q);
    User.create = (d) => stores.userModel.create(d);
    User.findById = (id) => stores.userModel.findById(id);

    Item.findById = (id) => stores.itemModel.findById(id);
    Item.create = (d) => stores.itemModel.create(d);
    Item.findByIdAndDelete = (id) => stores.itemModel.findByIdAndDelete(id);
    ContactMessage.deleteMany = async () => ({ deletedCount: 0 });

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    Object.assign(User, originalUserMethods);
    Object.assign(Item, originalItemMethods);
    ContactMessage.deleteMany = originalContactDeleteMany;
    imageUploadService.uploadItemImage = originalUploadFn;
    imageUploadService.deleteItemImage = originalDeleteFn;

    if (originalEnvSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalEnvSecret;
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(() => {
    stores.clear();
    Item.create = (d) => stores.itemModel.create(d);
    imageUploadService.uploadItemImage = async () => ({
      imageUrl:
        "https://res.cloudinary.com/demo/image/upload/v1/lost-and-found-portal/items/sample123.png",
      imagePublicId: "lost-and-found-portal/items/sample123",
    });
    imageUploadService.deleteItemImage = async () => ({ result: "ok" });
  });

  it("uploads a valid PNG image and stores imageUrl and imagePublicId", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    const form = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/png",
        filename: "tote.png",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(
      body.item.imageUrl,
      "https://res.cloudinary.com/demo/image/upload/v1/lost-and-found-portal/items/sample123.png"
    );
    assert.equal(
      body.item.imagePublicId,
      "lost-and-found-portal/items/sample123"
    );
  });

  it("rejects oversized files (> 5 MB) with 413 without creating an item", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    let uploadCalled = false;
    imageUploadService.uploadItemImage = async () => {
      uploadCalled = true;
      return { imageUrl: "https://example.com/x.png", imagePublicId: "x" };
    };

    const oversizedBuffer = makePngBuffer(5 * 1024 * 1024 + 1024);
    const form = makeItemFormData(
      {},
      {
        buffer: oversizedBuffer,
        mime: "image/png",
        filename: "huge.png",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });

    const body = await res.json();
    assert.equal(res.status, 413);
    assert.match(body.message, /5 MB/i);
    assert.equal(uploadCalled, false);
    assert.equal(stores.itemCount(), 0);
  });

  it("rejects unsupported file formats (such as .txt or .svg)", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    const form = makeItemFormData(
      {},
      {
        buffer: Buffer.from("<svg><script>alert(1)</script></svg>"),
        mime: "image/svg+xml",
        filename: "vector.svg",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.match(body.message, /unsupported image format/i);
    assert.equal(stores.itemCount(), 0);
  });

  it("rejects spoofed non-image file content even with .jpg filename and image/jpeg MIME", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    const fakeJpg = makeItemFormData(
      {},
      {
        buffer: Buffer.from("<html><body>not actually a jpeg</body></html>"),
        mime: "image/jpeg",
        filename: "spoofed.jpg",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: fakeJpg,
    });

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.match(body.message, /do not match a valid/i);
    assert.equal(stores.itemCount(), 0);
  });

  it("rejects MIME/signature mismatch (PNG bytes declared as image/jpeg)", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    const mismatched = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/jpeg",
        filename: "mismatch.jpg",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: mismatched,
    });

    const body = await res.json();
    assert.equal(res.status, 400);
    assert.match(body.message, /declared image MIME type/i);
    assert.equal(stores.itemCount(), 0);
  });

  it("rejects unauthenticated image upload before processing upload", async () => {
    let uploadCalled = false;
    imageUploadService.uploadItemImage = async () => {
      uploadCalled = true;
      return { imageUrl: "https://example.com/x.png", imagePublicId: "x" };
    };

    const form = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/png",
        filename: "tote.png",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      body: form,
    });

    assert.equal(res.status, 401);
    assert.equal(uploadCalled, false);
    assert.equal(stores.itemCount(), 0);
  });

  it("does not create an incomplete item record when cloud upload fails", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    imageUploadService.uploadItemImage = async () => {
      const err = new Error(
        "Image upload to cloud storage failed. Please try again."
      );
      err.statusCode = 502;
      throw err;
    };

    const form = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/png",
        filename: "tote.png",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });

    const body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.success, false);
    assert.equal(stores.itemCount(), 0);
  });

  it("rolls back uploaded cloud asset if saving the item to MongoDB fails", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    let deletedPublicId = null;
    imageUploadService.deleteItemImage = async (publicId) => {
      deletedPublicId = publicId;
      return { result: "ok" };
    };
    Item.create = async () => {
      throw new Error("Simulated database write failure");
    };

    const form = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/png",
        filename: "tote.png",
      }
    );

    const res = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });

    assert.equal(res.status, 500);
    assert.equal(deletedPublicId, "lost-and-found-portal/items/sample123");
    assert.equal(stores.itemCount(), 0);
  });

  it("cleans up the Cloudinary asset when the owner deletes an item", async () => {
    const user = await registerUser("Sana Ali", "sana@campus.edu");
    const deletedPublicIds = [];
    imageUploadService.deleteItemImage = async (publicId) => {
      deletedPublicIds.push(publicId);
      return { result: "ok" };
    };

    const form = makeItemFormData(
      {},
      {
        buffer: makePngBuffer(),
        mime: "image/png",
        filename: "tote.png",
      }
    );

    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}` },
      body: form,
    });
    const { item } = await createRes.json();

    const delRes = await fetch(`${baseUrl}/api/items/${item.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user.token}` },
    });

    assert.equal(delRes.status, 200);
    assert.deepEqual(deletedPublicIds, [
      "lost-and-found-portal/items/sample123",
    ]);
    assert.equal(stores.itemCount(), 0);
  });

  it("throws a clear error when Cloudinary credentials are missing", () => {
    const prevName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevKey = process.env.CLOUDINARY_API_KEY;
    const prevSecret = process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    try {
      assert.throws(() => imageUploadService.ensureCloudinaryConfigured(), {
        message: /Cloudinary credentials are not configured/i,
      });
    } finally {
      if (prevName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prevName;
      if (prevKey !== undefined) process.env.CLOUDINARY_API_KEY = prevKey;
      if (prevSecret !== undefined)
        process.env.CLOUDINARY_API_SECRET = prevSecret;
    }
  });
});

