import store, { saveStore } from "../config/store.js";

export async function getNotifications(req, res, next) {
  try {
    const notifications = Object.values(store.notifications)
      .filter((n) => n.user_id === req.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 100);

    const unreadCount = notifications.filter((n) => !n.is_read).length;
    return res.json({
      notifications,
      unreadCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({ error: "Invalid notification ID." });
    }

    const notification = store.notifications[notificationId];
    if (!notification || notification.user_id !== req.user.id) {
      return res.status(404).json({ error: "Notification not found." });
    }

    notification.is_read = true;
    saveStore();
    return res.json({ notification });
  } catch (err) {
    return next(err);
  }
}
