// ============================================================
// tests/items.test.js -- Item Management API Integration Tests
// ============================================================
//
// PURPOSE:
//   Verifies CRUD operations, search/filter/pagination/sorting,
//   query parameter validation, missing records, authentication
//   guards (401), and ownership checks (403) on /api/items.
// ============================================================

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/User");
const Item = require("../models/Item");
const ContactMessage = require("../models/ContactMessage");
const { app } = require("../server");

function matchesFilter(doc, filter) {
  for (const [key, condition] of Object.entries(filter)) {
    if (key === "$or") {
      const anyMatched = condition.some((subFilter) =>
        matchesFilter(doc, subFilter)
      );
      if (!anyMatched) return false;
      continue;
    }

    const value = doc[key];
    if (condition instanceof RegExp) {
      if (typeof value !== "string" || !condition.test(value)) {
        return false;
      }
    } else if (String(value) !== String(condition)) {
      return false;
    }
  }
  return true;
}

function buildInMemoryStores() {
  const usersById = new Map();
  const itemsById = new Map();
  const contactsById = new Map();
  let userCounter = 1;
  let itemCounter = 1;
  let contactCounter = 1;

  function makeObjectId(seed) {
    return new mongoose.Types.ObjectId(
      String(seed).padStart(24, "0")
    ).toString();
  }

  function formatUserForSelect(doc, selectFields) {
    if (!doc) return null;
    const copy = { ...doc };
    if (!selectFields || !selectFields.includes("+passwordHash")) {
      delete copy.passwordHash;
    }
    return copy;
  }

  function hydrateItem(raw) {
    if (!raw) return null;
    const doc = {
      ...raw,
      async save() {
        doc.updatedAt = new Date();
        itemsById.set(String(doc._id), { ...doc });
        return doc;
      },
    };
    return doc;
  }

  function populateUserOnItem(doc, populateField) {
    if (!doc || populateField !== "createdBy") return doc;
    const owner = usersById.get(String(doc.createdBy));
    return {
      ...doc,
      createdBy: owner
        ? { _id: owner._id, name: owner.name, email: owner.email }
        : doc.createdBy,
    };
  }

  return {
    clear() {
      usersById.clear();
      itemsById.clear();
      contactsById.clear();
      userCounter = 1;
      itemCounter = 1;
      contactCounter = 1;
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
            return Promise.resolve(formatUserForSelect(match, fields));
          },
          then(resolve, reject) {
            return Promise.resolve(formatUserForSelect(match, "")).then(
              resolve,
              reject
            );
          },
        };
      },
      async create({ name, email, passwordHash }) {
        const now = new Date();
        const created = {
          _id: makeObjectId(`1000${userCounter++}`),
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
            return Promise.resolve(formatUserForSelect(match, fields));
          },
        };
      },
    },
    itemModel: {
      find(filter = {}) {
        const matched = Array.from(itemsById.values())
          .filter((doc) => matchesFilter(doc, filter))
          .map((doc) => ({ ...doc }));

        let populateField = null;
        let sortSpec = null;
        let skipCount = 0;
        let limitCount = matched.length;

        const queryChain = {
          populate(field) {
            populateField = field;
            return queryChain;
          },
          sort(spec) {
            sortSpec = spec;
            return queryChain;
          },
          skip(num) {
            skipCount = num;
            return queryChain;
          },
          limit(num) {
            limitCount = num;
            return queryChain;
          },
          then(resolve, reject) {
            let results = [...matched];
            if (sortSpec) {
              const entries = Object.entries(sortSpec);
              results.sort((a, b) => {
                for (const [field, dir] of entries) {
                  const valA = new Date(a[field]).getTime();
                  const valB = new Date(b[field]).getTime();
                  if (valA !== valB) {
                    return dir === 1 ? valA - valB : valB - valA;
                  }
                }
                return 0;
              });
            }
            results = results.slice(skipCount, skipCount + limitCount);
            if (populateField) {
              results = results.map((doc) =>
                populateUserOnItem(doc, populateField)
              );
            }
            return Promise.resolve(results).then(resolve, reject);
          },
        };

        return queryChain;
      },
      async countDocuments(filter = {}) {
        return Array.from(itemsById.values()).filter((doc) =>
          matchesFilter(doc, filter)
        ).length;
      },
      findById(id) {
        const raw = itemsById.get(String(id)) || null;
        let populateField = null;
        return {
          populate(field) {
            populateField = field;
            return this;
          },
          then(resolve, reject) {
            const hydrated = hydrateItem(raw);
            const result = populateField
              ? populateUserOnItem(hydrated, populateField)
              : hydrated;
            return Promise.resolve(result).then(resolve, reject);
          },
        };
      },
      async create(data) {
        const now = new Date(Date.now() + itemCounter * 1000);
        const created = {
          _id: makeObjectId(`2000${itemCounter++}`),
          imageUrl: null,
          status: "open",
          ...data,
          createdAt: now,
          updatedAt: now,
        };
        itemsById.set(created._id, created);
        return hydrateItem(created);
      },
      async findByIdAndDelete(id) {
        const existing = itemsById.get(String(id)) || null;
        itemsById.delete(String(id));
        return existing;
      },
    },
    contactModel: {
      async create(data) {
        const now = new Date();
        const created = {
          _id: makeObjectId(`5000${contactCounter++}`),
          ...data,
          createdAt: now,
          updatedAt: now,
        };
        contactsById.set(created._id, created);
        return { ...created };
      },
      find(filter = {}) {
        const matched = Array.from(contactsById.values())
          .filter((doc) => matchesFilter(doc, filter))
          .map((doc) => ({ ...doc }));
        return {
          sort() {
            return Promise.resolve(matched);
          },
          then(resolve, reject) {
            return Promise.resolve(matched).then(resolve, reject);
          },
        };
      },
      async deleteMany(filter = {}) {
        let count = 0;
        for (const [id, doc] of contactsById.entries()) {
          if (matchesFilter(doc, filter)) {
            contactsById.delete(id);
            count++;
          }
        }
        return { deletedCount: count };
      },
    },
  };
}

describe("Items API (/api/items)", () => {
  let server;
  let baseUrl;
  let stores;
  let originalEnvSecret;
  let originalUserMethods;
  let originalItemMethods;
  let originalContactMethods;

  async function registerAndGetToken(name, email) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password: "password123",
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    return body;
  }

  before(async () => {
    originalEnvSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test_only_jwt_secret_key_for_items_suite";

    stores = buildInMemoryStores();

    originalUserMethods = {
      findOne: User.findOne,
      create: User.create,
      findById: User.findById,
    };
    originalItemMethods = {
      find: Item.find,
      countDocuments: Item.countDocuments,
      findById: Item.findById,
      create: Item.create,
      findByIdAndDelete: Item.findByIdAndDelete,
    };
    originalContactMethods = {
      create: ContactMessage.create,
      find: ContactMessage.find,
      deleteMany: ContactMessage.deleteMany,
    };

    User.findOne = (q) => stores.userModel.findOne(q);
    User.create = (d) => stores.userModel.create(d);
    User.findById = (id) => stores.userModel.findById(id);

    Item.find = (f) => stores.itemModel.find(f);
    Item.countDocuments = (f) => stores.itemModel.countDocuments(f);
    Item.findById = (id) => stores.itemModel.findById(id);
    Item.create = (d) => stores.itemModel.create(d);
    Item.findByIdAndDelete = (id) => stores.itemModel.findByIdAndDelete(id);

    ContactMessage.create = (d) => stores.contactModel.create(d);
    ContactMessage.find = (f) => stores.contactModel.find(f);
    ContactMessage.deleteMany = (f) => stores.contactModel.deleteMany(f);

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
    Object.assign(ContactMessage, originalContactMethods);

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
  });

  it("supports full CRUD lifecycle for an authenticated owner", async () => {
    const owner = await registerAndGetToken("Priya Sharma", "priya@campus.edu");

    // 1. Create item
    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({
        title: "Black Dell Laptop Charger",
        description: "Left near the engineering block lecture hall B2 desk.",
        category: "electronics",
        type: "lost",
        location: "Engineering Block B2",
        dateLostOrFound: "2026-12-01",
        status: "resolved", // Should be ignored by server (always starts open)
      }),
    });

    const createdBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createdBody.success, true);
    assert.equal(createdBody.item.status, "open");
    assert.equal(createdBody.item.createdBy.email, "priya@campus.edu");

    const itemId = createdBody.item.id;

    // 2. Get single item
    const getOneRes = await fetch(`${baseUrl}/api/items/${itemId}`);
    const getOneBody = await getOneRes.json();
    assert.equal(getOneRes.status, 200);
    assert.equal(getOneBody.item.title, "Black Dell Laptop Charger");

    // 3. Update item
    const updateRes = await fetch(`${baseUrl}/api/items/${itemId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({
        title: "Black Dell 65W Laptop Charger",
        location: "Engineering Block B2 Front Row",
      }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.item.title, "Black Dell 65W Laptop Charger");
    assert.equal(updateBody.item.location, "Engineering Block B2 Front Row");

    // 4. Mark resolved, then verify open list excludes it
    const resolveRes = await fetch(`${baseUrl}/api/items/${itemId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({ status: "resolved" }),
    });
    const resolveBody = await resolveRes.json();
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveBody.item.status, "resolved");

    const openListRes = await fetch(`${baseUrl}/api/items`);
    const openListBody = await openListRes.json();
    assert.equal(openListRes.status, 200);
    assert.equal(openListBody.items.length, 0);

    // 5. Mark back as open, then delete
    const reopenRes = await fetch(`${baseUrl}/api/items/${itemId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({ status: "open" }),
    });
    assert.equal(reopenRes.status, 200);

    const deleteRes = await fetch(`${baseUrl}/api/items/${itemId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${owner.token}` },
    });
    assert.equal(deleteRes.status, 200);

    const afterDeleteRes = await fetch(`${baseUrl}/api/items/${itemId}`);
    assert.equal(afterDeleteRes.status, 404);
  });

  it("filters by type, category, location, search keyword, sorting, and pagination", async () => {
    const user = await registerAndGetToken("Kabir Singh", "kabir@campus.edu");

    const payloads = [
      {
        title: "Blue Canvas Backpack",
        description: "Contains a physics notebook and scientific calculator.",
        category: "bags",
        type: "lost",
        location: "Central Library 2nd Floor",
        dateLostOrFound: "2026-12-01",
      },
      {
        title: "Silver Keychain with 3 Keys",
        description: "Found on a bench outside the main campus cafeteria.",
        category: "keys",
        type: "found",
        location: "Main Cafeteria",
        dateLostOrFound: "2026-12-02",
      },
      {
        title: "Wireless Earbuds Case",
        description: "White charging case left near Central Library printers.",
        category: "electronics",
        type: "found",
        location: "Central Library 1st Floor",
        dateLostOrFound: "2026-12-03",
      },
    ];

    for (const payload of payloads) {
      const res = await fetch(`${baseUrl}/api/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 201);
    }

    // Filter by type=found and location=Library
    const filteredRes = await fetch(
      `${baseUrl}/api/items?type=found&location=Library`
    );
    const filteredBody = await filteredRes.json();
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredBody.items.length, 1);
    assert.equal(filteredBody.items[0].title, "Wireless Earbuds Case");

    // Search description keyword ("calculator")
    const searchRes = await fetch(`${baseUrl}/api/items?search=calculator`);
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.equal(searchBody.items.length, 1);
    assert.equal(searchBody.items[0].title, "Blue Canvas Backpack");

    // Search with regex special characters should not crash or inject regex
    const regexSearchRes = await fetch(
      `${baseUrl}/api/items?search=${encodeURIComponent("(a+)+$")}`
    );
    assert.equal(regexSearchRes.status, 200);

    // Pagination + sort=date_asc
    const page1Res = await fetch(
      `${baseUrl}/api/items?sort=date_asc&page=1&limit=2`
    );
    const page1Body = await page1Res.json();
    assert.equal(page1Res.status, 200);
    assert.equal(page1Body.items.length, 2);
    assert.equal(page1Body.items[0].title, "Blue Canvas Backpack");
    assert.equal(page1Body.pagination.totalItems, 3);
    assert.equal(page1Body.pagination.totalPages, 2);
    assert.equal(page1Body.pagination.hasNextPage, true);
    assert.equal(page1Body.pagination.hasPrevPage, false);

    const page2Res = await fetch(
      `${baseUrl}/api/items?sort=date_asc&page=2&limit=2`
    );
    const page2Body = await page2Res.json();
    assert.equal(page2Res.status, 200);
    assert.equal(page2Body.items.length, 1);
    assert.equal(page2Body.items[0].title, "Wireless Earbuds Case");
    assert.equal(page2Body.pagination.hasNextPage, false);
    assert.equal(page2Body.pagination.hasPrevPage, true);
  });

  it("rejects invalid item payloads and unsafe query parameters with 400", async () => {
    const user = await registerAndGetToken("Neha Patel", "neha@campus.edu");

    // Invalid POST body
    const badCreateRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({
        title: "No",
        description: "Too short",
        category: "invalid_category",
        type: "stolen",
        location: "A",
        dateLostOrFound: "2099-01-01",
      }),
    });
    const badCreateBody = await badCreateRes.json();
    assert.equal(badCreateRes.status, 400);
    assert.equal(badCreateBody.success, false);
    assert.ok(badCreateBody.errors.category);
    assert.ok(badCreateBody.errors.type);

    // Unsafe MongoDB operator injection in query params
    const injectionRes = await fetch(`${baseUrl}/api/items?type[$ne]=lost`);
    assert.equal(injectionRes.status, 400);

    // Invalid sort / limit
    const badLimitRes = await fetch(`${baseUrl}/api/items?limit=500`);
    assert.equal(badLimitRes.status, 400);

    const badSortRes = await fetch(`${baseUrl}/api/items?sort=$where`);
    assert.equal(badSortRes.status, 400);

    // Invalid ObjectId
    const badIdRes = await fetch(`${baseUrl}/api/items/not-a-valid-id`);
    assert.equal(badIdRes.status, 400);
  });

  it("returns 404 for valid ObjectId of a missing item", async () => {
    const user = await registerAndGetToken("Dev Roy", "dev@campus.edu");
    const missingId = new mongoose.Types.ObjectId().toString();

    const getRes = await fetch(`${baseUrl}/api/items/${missingId}`);
    assert.equal(getRes.status, 404);

    const putRes = await fetch(`${baseUrl}/api/items/${missingId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({ title: "Updated Title" }),
    });
    assert.equal(putRes.status, 404);

    const patchRes = await fetch(`${baseUrl}/api/items/${missingId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({ status: "resolved" }),
    });
    assert.equal(patchRes.status, 404);

    const delRes = await fetch(`${baseUrl}/api/items/${missingId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user.token}` },
    });
    assert.equal(delRes.status, 404);
  });

  it("returns 401 for unauthenticated modifications and 403 when modifying another user's report", async () => {
    const owner = await registerAndGetToken("Owner One", "owner@campus.edu");
    const other = await registerAndGetToken("Other User", "other@campus.edu");

    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({
        title: "Student ID Card",
        description: "Found near the campus sports complex main gate.",
        category: "documents",
        type: "found",
        location: "Sports Complex Gate",
        dateLostOrFound: "2026-12-02",
      }),
    });
    const { item } = await createRes.json();

    // Unauthenticated POST / PUT / PATCH / DELETE -> 401
    const unauthPost = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test Item" }),
    });
    assert.equal(unauthPost.status, 401);

    const unauthPut = await fetch(`${baseUrl}/api/items/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Hacked Title" }),
    });
    assert.equal(unauthPut.status, 401);

    const unauthPatch = await fetch(`${baseUrl}/api/items/${item.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "resolved" }),
    });
    assert.equal(unauthPatch.status, 401);

    const unauthDel = await fetch(`${baseUrl}/api/items/${item.id}`, {
      method: "DELETE",
    });
    assert.equal(unauthDel.status, 401);

    // Another authenticated user -> 403 Forbidden
    const otherPut = await fetch(`${baseUrl}/api/items/${item.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${other.token}`,
      },
      body: JSON.stringify({ title: "Unauthorized Edit" }),
    });
    assert.equal(otherPut.status, 403);

    const otherPatch = await fetch(`${baseUrl}/api/items/${item.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${other.token}`,
      },
      body: JSON.stringify({ status: "resolved" }),
    });
    assert.equal(otherPatch.status, 403);

    const otherDel = await fetch(`${baseUrl}/api/items/${item.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${other.token}` },
    });
    assert.equal(otherDel.status, 403);
  });

  it("returns only the authenticated user's reports (open and resolved) on GET /api/items/mine", async () => {
    const alice = await registerAndGetToken("Alice", "alice@campus.edu");
    const bob = await registerAndGetToken("Bob", "bob@campus.edu");

    const aliceItemRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${alice.token}`,
      },
      body: JSON.stringify({
        title: "Alice Notebook",
        description: "Spiral notebook with biology notes inside.",
        category: "books",
        type: "lost",
        location: "Biology Lab",
        dateLostOrFound: "2026-12-01",
      }),
    });
    const { item: aliceItem } = await aliceItemRes.json();

    await fetch(`${baseUrl}/api/items/${aliceItem.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${alice.token}`,
      },
      body: JSON.stringify({ status: "resolved" }),
    });

    await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bob.token}`,
      },
      body: JSON.stringify({
        title: "Bob Umbrella",
        description: "Black folding umbrella found near auditorium.",
        category: "other",
        type: "found",
        location: "Auditorium",
        dateLostOrFound: "2026-12-02",
      }),
    });

    const unauthMine = await fetch(`${baseUrl}/api/items/mine`);
    assert.equal(unauthMine.status, 401);

    const aliceMineRes = await fetch(`${baseUrl}/api/items/mine`, {
      headers: { Authorization: `Bearer ${alice.token}` },
    });
    const aliceMineBody = await aliceMineRes.json();
    assert.equal(aliceMineRes.status, 200);
    assert.equal(aliceMineBody.items.length, 1);
    assert.equal(aliceMineBody.items[0].title, "Alice Notebook");
    assert.equal(aliceMineBody.items[0].status, "resolved");
  });

  it("allows another authenticated user to send a contact message and restricts viewing contacts to the owner", async () => {
    const owner = await registerAndGetToken("Owner User", "owner2@campus.edu");
    const finder = await registerAndGetToken("Finder User", "finder@campus.edu");

    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({
        title: "Silver Casio Watch",
        description: "Lost near the campus basketball court bleachers.",
        category: "accessories",
        type: "lost",
        location: "Basketball Court",
        dateLostOrFound: "2026-12-03",
      }),
    });
    const { item } = await createRes.json();

    // Owner cannot contact their own report
    const selfContact = await fetch(`${baseUrl}/api/items/${item.id}/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${owner.token}`,
      },
      body: JSON.stringify({ message: "Testing self contact" }),
    });
    assert.equal(selfContact.status, 400);

    // Finder sends a real contact message
    const contactRes = await fetch(`${baseUrl}/api/items/${item.id}/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${finder.token}`,
      },
      body: JSON.stringify({
        contactDetails: "Room 204 Hostel B",
        message: "I found your silver watch near the north bench.",
      }),
    });
    const contactBody = await contactRes.json();
    assert.equal(contactRes.status, 201);
    assert.equal(contactBody.contact.senderEmail, "finder@campus.edu");

    // Finder cannot view owner's incoming messages (403)
    const finderViewContacts = await fetch(
      `${baseUrl}/api/items/${item.id}/contacts`,
      {
        headers: { Authorization: `Bearer ${finder.token}` },
      }
    );
    assert.equal(finderViewContacts.status, 403);

    // Owner can view incoming messages (200)
    const ownerViewContacts = await fetch(
      `${baseUrl}/api/items/${item.id}/contacts`,
      {
        headers: { Authorization: `Bearer ${owner.token}` },
      }
    );
    const contactsBody = await ownerViewContacts.json();
    assert.equal(ownerViewContacts.status, 200);
    assert.equal(contactsBody.contacts.length, 1);
    assert.equal(contactsBody.contacts[0].senderName, "Finder User");
    assert.equal(contactsBody.contacts[0].contactDetails, "Room 204 Hostel B");
  });
});

