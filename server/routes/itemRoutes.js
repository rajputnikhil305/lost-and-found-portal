// ============================================================
// routes/itemRoutes.js -- Item Report Endpoints
// ============================================================
//
// Mounted at /api/items in server.js:
//   GET    /api/items             (public: list open items + search/filter/paginate)
//   GET    /api/items/:id         (public: get one item report)
//   POST   /api/items             (protected: create item report)
//   PUT    /api/items/:id         (protected + owner only: update item report)
//   PATCH  /api/items/:id/status  (protected + owner only: mark open/resolved)
//   DELETE /api/items/:id         (protected + owner only: delete item report)
// ============================================================

const express = require("express");
const {
  getItems,
  getMyItems,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
  sendItemContact,
  getItemContacts,
} = require("../controllers/itemController");
const { requireAuth } = require("../middleware/authMiddleware");
const { uploadSingleImage } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/", getItems);
router.get("/mine", requireAuth, getMyItems);
router.get("/:id", getItemById);
router.get("/:id/contacts", requireAuth, getItemContacts);

router.post("/", requireAuth, uploadSingleImage, createItem);
router.post("/:id/contact", requireAuth, sendItemContact);
router.put("/:id", requireAuth, uploadSingleImage, updateItem);
router.patch("/:id/status", requireAuth, updateItemStatus);
router.delete("/:id", requireAuth, deleteItem);

module.exports = router;

