
const express = require("express");
const router = express.Router();

const {
  createTestCase,
  getTestCases,
  getTestCaseById,
  updateTestCase,
  deleteTestCase,
} = require("../controllers/testCaseController");

const protect = require("../middleware/authMiddleware");

// All routes require login
router.use(protect);

// Create and Get All
router.route("/")
  .post(createTestCase)
  .get(getTestCases);

// Get, Update and Delete Single Test Case
router.route("/:id")
  .get(getTestCaseById)
  .put(updateTestCase)
  .delete(deleteTestCase);

module.exports = router;
