
const TestCase = require("../models/TestCase");
const Project = require("../models/Project");
const createNotification = require("../utils/createNotification");

// Create Test Case
const createTestCase = async (req, res) => {
  try {
    const {
      title,
      description,
      project,
      testSteps,
      expectedResult,
      actualResult,
      priority,
      status,
      type,
    } = req.body;

    if (!title || !description || !project || !expectedResult) {
      return res.status(400).json({
        message: "Title, description, project and expected result are required.",
      });
    }

    const projectExists = await Project.findOne({
      _id: project,
      owner: req.user.id,
    });

    if (!projectExists) {
      return res.status(404).json({
        message: "Project not found.",
      });
    }

    const testCase = await TestCase.create({
      title,
      description,
      project,
      testSteps,
      expectedResult,
      actualResult,
      priority,
      status,
      type,
      createdBy: req.user.id,
    });

    await createNotification({
      recipient: req.user.id,
      title: "New Test Case Added",
      message: `Test case "${testCase.title}" was added to project "${projectExists.name}".`,
      type: "testCase",
      link: "/test-cases",
    });

    res.status(201).json({
      success: true,
      message: "Test case created successfully.",
      testCase,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get All Test Cases
const getTestCases = async (req, res) => {
  try {
    const testCases = await TestCase.find({
      createdBy: req.user.id,
    })
      .populate("project", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: testCases.length,
      testCases,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Single Test Case
const getTestCaseById = async (req, res) => {
  try {
    const testCase = await TestCase.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
    }).populate("project", "name");

    if (!testCase) {
      return res.status(404).json({
        message: "Test case not found.",
      });
    }

    res.status(200).json({
      success: true,
      testCase,
    });
  } catch (error) {
    res.status(400).json({ message: "Invalid test case ID." });
  }
};

// Update Test Case
const updateTestCase = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "testSteps",
      "expectedResult",
      "actualResult",
      "priority",
      "status",
      "type",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const testCase = await TestCase.findOneAndUpdate(
      {
        _id: req.params.id,
        createdBy: req.user.id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    ).populate("project", "name");

    if (!testCase) {
      return res.status(404).json({
        message: "Test case not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Test case updated successfully.",
      testCase,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete Test Case
const deleteTestCase = async (req, res) => {
  try {
    const testCase = await TestCase.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.id,
    });

    if (!testCase) {
      return res.status(404).json({
        message: "Test case not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Test case deleted successfully.",
    });
  } catch (error) {
    res.status(400).json({ message: "Invalid test case ID." });
  }
};

module.exports = {
  createTestCase,
  getTestCases,
  getTestCaseById,
  updateTestCase,
  deleteTestCase,
};
