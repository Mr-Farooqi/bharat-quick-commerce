const BroadcastNotification = require('../models/BroadcastNotification');

// @desc    Get latest broadcast notifications for customers (used by app, web & Android background JobService)
// @route   GET /api/customer/notifications
// @access  Public
exports.getCustomerNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const notifications = await BroadcastNotification.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const formatted = notifications.map((n) => ({
      ...n,
      createdAtMs: n.createdAt ? new Date(n.createdAt).getTime() : 0,
    }));

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      count: formatted.length,
      latest: formatted[0] || null,
      notifications: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get broadcast notification history (Admin)
// @route   GET /api/admin/notifications
// @access  Private (Admin only)
exports.getAdminNotifications = async (req, res, next) => {
  try {
    const notifications = await BroadcastNotification.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send broadcast notification to ALL customers (open + background/closed polling)
// @route   POST /api/admin/notifications
// @access  Private (Admin only)
exports.sendBroadcastNotification = async (req, res, next) => {
  try {
    const { title, body, tag } = req.body || {};
    const cleanTitle = String(title || '').trim();
    const cleanBody = String(body || '').trim();

    if (!cleanTitle || !cleanBody) {
      return res.status(400).json({
        success: false,
        message: 'Both title and message are required to send notification.',
      });
    }

    const notification = await BroadcastNotification.create({
      title: cleanTitle,
      body: cleanBody,
      tag: String(tag || 'Offer & Deals').trim() || 'Offer & Deals',
      sentBy: req.user?.name || req.user?.email || 'Super Admin',
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('adminNotification', notification);
    }

    res.status(201).json({
      success: true,
      notification,
      message: 'Notification broadcasted to all customers!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a broadcast notification from history
// @route   DELETE /api/admin/notifications/:id
// @access  Private (Admin only)
exports.deleteBroadcastNotification = async (req, res, next) => {
  try {
    const deleted = await BroadcastNotification.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    next(error);
  }
};
