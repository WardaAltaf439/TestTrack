
const mongoose = require("mongoose");

const testExecutionSchema = new mongoose.Schema(
  {
    testCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TestCase",
      required: [true, "Test case is required"],
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required"],
    },

    status: {
      type: String,
      enum: ["Passed", "Failed", "Blocked", "Not Run"],
      default: "Not Run",
    },

    actualResult: {
      type: String,
      trim: true,
      default: "",
    },

    comments: {
      type: String,
      trim: true,
      default: "",
    },

    executedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    executedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TestExecution", testExecutionSchema);
