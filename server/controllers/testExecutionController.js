
const mongoose = require("mongoose");
const TestExecution = require("../models/TestExecution");
const TestCase = require("../models/TestCase");
const Project = require("../models/Project");
const createNotification = require("../utils/createNotification");

// Create Test Execution
const createExecution = async (req, res) => {
  try {
    const { testCase, project, status, actualResult, comments } = req.body;

    if (!testCase || !project) {
      return res.status(400).json({
        message: "Test case and project are required.",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(testCase) ||
      !mongoose.Types.ObjectId.isValid(project)
    ) {
      return res.status(400).json({
        message: "Invalid test case or project ID.",
      });
    }

    const existingTestCase = await TestCase.findOne({
      _id: testCase,
      createdBy: req.user.id,
    });

    if (!existingTestCase) {
      return res.status(404).json({
        message: "Test case not found.",
      });
    }

    const existingProject = await Project.findOne({
      _id: project,
      owner: req.user.id,
    });

    if (!existingProject) {
      return res.status(404).json({
        message: "Project not found.",
      });
    }

    if (existingTestCase.project.toString() !== project) {
      return res.status(400).json({
        message: "Test case does not belong to this project.",
      });
    }

    const execution = await TestExecution.create({
      testCase,
      project,
      status,
      actualResult,
      comments,
      executedBy: req.user.id,
    });

    await createNotification({
      recipient: req.user.id,
      title: "Test Execution Completed",
      message: `Test case "${existingTestCase.title}" execution status: ${execution.status}.`,
      type: "execution",
      link: "/test-execution",
    });

    res.status(201).json({
      message: "Test execution created successfully.",
      execution,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// Get All Test Executions
const getExecutions = async (req, res) => {
  try {
    const executions = await TestExecution.find({
      executedBy: req.user.id,
    })
      .populate("testCase", "title")
      .populate("project", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: executions.length,
      executions,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Single Test Execution
const getExecutionById = async (req, res) => {
  try {
    const execution = await TestExecution.findOne({
      _id: req.params.id,
      executedBy: req.user.id,
    })
      .populate("testCase", "title")
      .populate("project", "name");

    if (!execution) {
      return res.status(404).json({
        message: "Test execution not found.",
      });
    }

    res.status(200).json({ execution });
  } catch (error) {
    res.status(error.name === "CastError" ? 400 : 500).json({
      message:
        error.name === "CastError"
          ? "Invalid execution ID."
          : error.message,
    });
  }
};

// Update Test Execution
const updateExecution = async (req, res) => {
  try {
    const allowedFields = ["status", "actualResult", "comments"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const execution = await TestExecution.findOne({
      _id: req.params.id,
      executedBy: req.user.id,
    });

    if (!execution) {
      return res.status(404).json({
        message: "Test execution not found.",
      });
    }

    const previousStatus = execution.status;

    Object.assign(execution, updates);
    await execution.save();

    if (updates.status && updates.status !== previousStatus) {
      const testCaseData = await TestCase.findById(execution.testCase);

      await createNotification({
        recipient: req.user.id,
        title: "Test Execution Status Updated",
        message: `Test case "${testCaseData?.title || "Test Case"}" status changed from ${previousStatus} to ${execution.status}.`,
        type: "execution",
        link: "/test-execution",
      });
    }

    res.status(200).json({
      message: "Test execution updated successfully.",
      execution,
    });
  } catch (error) {
    res.status(400).json({
      message:
        error.name === "CastError" ? "Invalid execution ID." : error.message,
    });
  }
};

// Delete Test Execution
const deleteExecution = async (req, res) => {
  try {
    const execution = await TestExecution.findOneAndDelete({
      _id: req.params.id,
      executedBy: req.user.id,
    });

    if (!execution) {
      return res.status(404).json({
        message: "Test execution not found.",
      });
    }

    res.status(200).json({
      message: "Test execution deleted successfully.",
    });
  } catch (error) {
    res.status(error.name === "CastError" ? 400 : 500).json({
      message:
        error.name === "CastError"
          ? "Invalid execution ID."
          : error.message,
    });
  }
};

module.exports = {
  createExecution,
  getExecutions,
  getExecutionById,
  updateExecution,
  deleteExecution,
};
