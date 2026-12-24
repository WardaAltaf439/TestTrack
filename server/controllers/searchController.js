
const Project = require("../models/Project");
const TestCase = require("../models/TestCase");
const Bug = require("../models/Bug");
const TestExecution = require("../models/TestExecution");

const globalSearch = async (req, res) => {
  try {
    const query = req.query.q?.trim();

    if (!query) {
      return res.status(200).json({
        success: true,
        projects: [],
        testCases: [],
        executions: [],
        bugs: [],
      });
    }

    if (query.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Search query cannot exceed 80 characters.",
      });
    }

    // Escape special regex characters
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = new RegExp(safeQuery, "i");

    const userId = req.user.id;

    const [projects, testCases, executions, bugs] = await Promise.all([
      Project.find({
        owner: userId,
        $or: [
          { name: searchRegex },
          { description: searchRegex },
          { status: searchRegex },
        ],
      })
        .select("name description status priority")
        .limit(5)
        .lean(),

      TestCase.find({
        createdBy: userId,
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { type: searchRegex },
          { status: searchRegex },
          { expectedResult: searchRegex },
        ],
      })
        .populate("project", "name")
        .select("title description type status priority project")
        .limit(5)
        .lean(),

      TestExecution.find({
        executedBy: userId,
        $or: [
          { status: searchRegex },
          { actualResult: searchRegex },
          { comments: searchRegex },
        ],
      })
        .populate("testCase", "title")
        .populate("project", "name")
        .select("status actualResult comments testCase project")
        .limit(5)
        .lean(),

      Bug.find({
        reportedBy: userId,
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { severity: searchRegex },
          { priority: searchRegex },
          { status: searchRegex },
        ],
      })
        .populate("project", "name")
        .select("title description severity priority status project")
        .limit(5)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      query,
      projects,
      testCases,
      executions,
      bugs,
      totalResults:
        projects.length +
        testCases.length +
        executions.length +
        bugs.length,
    });
  } catch (error) {
    console.error("Global search error:", error);

    return res.status(500).json({
      success: false,
      message: "Search failed. Please try again.",
    });
  }
};

module.exports = { globalSearch };
