const mongoose = require('mongoose');

const BroadcastNotificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: 120,
    },
    body: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: 500,
    },
    tag: {
      type: String,
      default: 'Offer & Deals',
      trim: true,
    },
    sentBy: {
      type: String,
      default: 'Super Admin',
      trim: true,
    },
  },
  { timestamps: true }
);

BroadcastNotificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('BroadcastNotification', BroadcastNotificationSchema);
