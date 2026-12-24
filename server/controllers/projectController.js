
const Project = require("../models/Project");
const createNotification = require("../utils/createNotification");

// @desc Create a new project
// @route POST /api/projects
// @access Private
const createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      status,
      priority,
      startDate,
      dueDate
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Project name is required."
      });
    }

    const project = await Project.create({
      name,
      description,
      status,
      priority,
      startDate,
      dueDate,
      owner: req.user.id
    });

    await createNotification({
      recipient: req.user.id,
      title: "New Project Created",
      message: `Your project "${project.name}" has been created successfully.`,
      type: "project",
      link: "/projects"
    });

    return res.status(201).json({
      message: "Project created successfully.",
      project
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to create project.",
      error: error.message
    });
  }
};

// @desc Get all projects of logged-in user
// @route GET /api/projects
// @access Private
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      owner: req.user.id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      count: projects.length,
      projects
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch projects.",
      error: error.message
    });
  }
};

// @desc Get a single project
// @route GET /api/projects/:id
// @access Private
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        message: "Project not found."
      });
    }

    return res.status(200).json({ project });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid project ID."
      });
    }

    return res.status(500).json({
      message: "Failed to fetch project.",
      error: error.message
    });
  }
};

// @desc Update a project
// @route PUT /api/projects/:id
// @access Private
const updateProject = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "description",
      "status",
      "priority",
      "startDate",
      "dueDate"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "name") &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        message: "Project name cannot be empty."
      });
    }

    if (typeof updates.name === "string") {
      updates.name = updates.name.trim();
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user.id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!project) {
      return res.status(404).json({
        message: "Project not found."
      });
    }

    return res.status(200).json({
      message: "Project updated successfully.",
      project
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid project ID or field value."
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to update project.",
      error: error.message
    });
  }
};

// @desc Delete a project
// @route DELETE /api/projects/:id
// @access Private
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        message: "Project not found."
      });
    }

    return res.status(200).json({
      message: "Project deleted successfully."
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid project ID."
      });
    }

    return res.status(500).json({
      message: "Failed to delete project.",
      error: error.message
    });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
};
