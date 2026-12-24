
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  createSupportMessage,
  getMySupportMessages,
} = require("../controllers/supportController");

router.post("/", protect, createSupportMessage);
router.get("/", protect, getMySupportMessages);

module.exports = router;
