
const mongoose = require("mongoose");

const testCaseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Test case title is required"],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      required: [true, "Description is required"],
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    testSteps: [
      {
        type: String,
        trim: true,
      },
    ],

    expectedResult: {
      type: String,
      required: [true, "Expected result is required"],
      trim: true,
    },

    actualResult: {
      type: String,
      default: "",
      trim: true,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: ["Draft", "Ready", "Passed", "Failed", "Blocked"],
      default: "Draft",
    },

    type: {
      type: String,
      enum: ["Functional", "UI", "Regression", "Smoke", "API", "Performance"],
      default: "Functional",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TestCase", testCaseSchema);
