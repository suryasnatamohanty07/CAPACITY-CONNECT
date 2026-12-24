const Notification = require('../models/Notification');

const createNotification = async ({ recipient, title, message, category = 'system', link = '' }) => {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      title,
      message,
      category,
      link,
    });
  } catch (err) {
    console.warn('[Notify] Failed to create notification:', err.message);
    return null;
  }
};

const notifyMany = async (recipientIds, payload) => {
  if (!Array.isArray(recipientIds) || recipientIds.length === 0) return [];
  const docs = recipientIds.map((recipient) => ({
    recipient,
    title: payload.title,
    message: payload.message,
    category: payload.category || 'system',
    link: payload.link || '',
  }));
  try {
    return await Notification.insertMany(docs);
  } catch (err) {
    console.warn('[Notify] Failed to create bulk notifications:', err.message);
    return [];
  }
};

module.exports = { createNotification, notifyMany };
