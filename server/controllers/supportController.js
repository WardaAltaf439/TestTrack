
const SupportMessage = require("../models/SupportMessage");
const User = require("../models/User");

// CREATE SUPPORT MESSAGE
const createSupportMessage = async (req, res) => {
  try {
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        message: "Please provide subject and message.",
      });
    }

    if (subject.trim().length < 3) {
      return res.status(400).json({
        message: "Subject must contain at least 3 characters.",
      });
    }

    if (message.trim().length < 10) {
      return res.status(400).json({
        message: "Message must contain at least 10 characters.",
      });
    }

    if (subject.trim().length > 120 || message.trim().length > 2000) {
      return res.status(400).json({
        message: "Subject or message is too long.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const supportMessage = await SupportMessage.create({
      user: user._id,
      name: user.name,
      email: user.email,
      subject: subject.trim(),
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Your support request has been submitted successfully.",
      supportMessage,
    });
  } catch (error) {
    console.error("Create support message error:", error);

    return res.status(500).json({
      message: "Failed to submit support request.",
    });
  }
};

// GET MY SUPPORT MESSAGES
const getMySupportMessages = async (req, res) => {
  try {
    const messages = await SupportMessage.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get support messages error:", error);

    return res.status(500).json({
      message: "Failed to fetch support messages.",
    });
  }
};

module.exports = {
  createSupportMessage,
  getMySupportMessages,
};
