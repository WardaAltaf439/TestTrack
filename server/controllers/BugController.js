
const mongoose = require("mongoose");
const Bug = require("../models/Bug");
const Project = require("../models/Project");
const TestCase = require("../models/TestCase");
const createNotification = require("../utils/createNotification");

// Create Bug
const createBug = async (req, res) => {
  try {
    const {
      title,
      description,
      project,
      testCase,
      stepsToReproduce,
      expectedResult,
      actualResult,
      severity,
      priority,
      status,
    } = req.body;

    if (!title || !description || !project) {
      return res.status(400).json({
        message: "Title, description and project are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({
        message: "Invalid project ID.",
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

    if (testCase) {
      if (!mongoose.Types.ObjectId.isValid(testCase)) {
        return res.status(400).json({
          message: "Invalid test case ID.",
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

      if (existingTestCase.project.toString() !== project) {
        return res.status(400).json({
          message: "Test case does not belong to this project.",
        });
      }
    }

    const bug = await Bug.create({
      title: title.trim(),
      description,
      project,
      testCase: testCase || null,
      stepsToReproduce: Array.isArray(stepsToReproduce)
        ? stepsToReproduce
        : typeof stepsToReproduce === "string"
          ? stepsToReproduce.split("\n").map((step) => step.trim()).filter(Boolean)
          : [],
      expectedResult,
      actualResult,
      severity,
      priority,
      status,
      reportedBy: req.user.id,
    });

    await createNotification({
      recipient: req.user.id,
      title: "New Bug Reported",
      message: `Bug "${bug.title}" was reported in project "${existingProject.name}".`,
      type: "bug",
      link: "/bugs",
    });

    const populatedBug = await Bug.findById(bug._id)
      .populate("project", "name")
      .populate("testCase", "title");

    res.status(201).json({
      message: "Bug reported successfully.",
      bug: populatedBug,
    });
  } catch (error) {
    console.error("Create Bug Error:", error);

    res.status(400).json({
      message: error.message,
    });
  }
};

// Get All Bugs
const getBugs = async (req, res) => {
  try {
    const bugs = await Bug.find({
      reportedBy: req.user.id,
    })
      .populate("project", "name")
      .populate("testCase", "title")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: bugs.length,
      bugs,
    });
  } catch (error) {
    console.error("Get Bugs Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Single Bug
const getBugById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid bug ID.",
      });
    }

    const bug = await Bug.findOne({
      _id: req.params.id,
      reportedBy: req.user.id,
    })
      .populate("project", "name")
      .populate("testCase", "title");

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found.",
      });
    }

    res.status(200).json({ bug });
  } catch (error) {
    console.error("Get Single Bug Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// Update Bug
const updateBug = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid bug ID.",
      });
    }

    const bug = await Bug.findOne({
      _id: req.params.id,
      reportedBy: req.user.id,
    });

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found.",
      });
    }

    const previousStatus = bug.status;

    const allowedFields = [
      "title",
      "description",
      "stepsToReproduce",
      "expectedResult",
      "actualResult",
      "severity",
      "priority",
      "status",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === "stepsToReproduce") {
          bug.stepsToReproduce = Array.isArray(req.body[field])
            ? req.body[field]
            : typeof req.body[field] === "string"
              ? req.body[field].split("\n").map((step) => step.trim()).filter(Boolean)
              : [];
        } else {
          bug[field] = req.body[field];
        }
      }
    });

    if (req.body.project !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(req.body.project)) {
        return res.status(400).json({
          message: "Invalid project ID.",
        });
      }

      const existingProject = await Project.findOne({
        _id: req.body.project,
        owner: req.user.id,
      });

      if (!existingProject) {
        return res.status(404).json({
          message: "Project not found.",
        });
      }

      bug.project = req.body.project;
    }

    await bug.save();

    if (req.body.status !== undefined && bug.status !== previousStatus) {
      await createNotification({
        recipient: req.user.id,
        title: "Bug Status Updated",
        message: `Bug "${bug.title}" status changed from ${previousStatus} to ${bug.status}.`,
        type: "bug",
        link: "/bugs",
      });
    }

    const updatedBug = await Bug.findById(bug._id)
      .populate("project", "name")
      .populate("testCase", "title");

    res.status(200).json({
      message: "Bug updated successfully.",
      bug: updatedBug,
    });
  } catch (error) {
    console.error("Update Bug Error:", error);

    res.status(400).json({
      message:
        error.name === "CastError"
          ? "Invalid bug data."
          : error.message,
    });
  }
};

// Delete Bug
const deleteBug = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid bug ID.",
      });
    }

    const bug = await Bug.findOneAndDelete({
      _id: req.params.id,
      reportedBy: req.user.id,
    });

    if (!bug) {
      return res.status(404).json({
        message: "Bug not found.",
      });
    }

    res.status(200).json({
      message: "Bug deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Bug Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createBug,
  getBugs,
  getBugById,
  updateBug,
  deleteBug,
};
