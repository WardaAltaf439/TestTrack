
const express = require("express");
const router = express.Router();

const {
  createExecution,
  getExecutions,
  getExecutionById,
  updateExecution,
  deleteExecution,
} = require("../controllers/testExecutionController");

const protect = require("../middleware/authMiddleware");

router.use(protect);

router.route("/")
  .post(createExecution)
  .get(getExecutions);

router.route("/:id")
  .get(getExecutionById)
  .put(updateExecution)
  .delete(deleteExecution);

module.exports = router;
