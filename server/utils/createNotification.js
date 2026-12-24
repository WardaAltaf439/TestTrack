
const Notification = require("../models/Notification");

const createNotification = async ({
  recipient,
  title,
  message,
  type,
  link,
}) => {
  try {
    await Notification.create({
      recipient,
      title,
      message,
      type,
      link,
    });
  } catch (error) {
    // Notification failure should not affect the main CRUD operation.
    console.error("Notification creation failed:", error.message);
  }
};

module.exports = createNotification;
