const mongoose = require('mongoose');

const AppAuthLogSchema = new mongoose.Schema(
  {
    appKey: {
      type: String,
      enum: ['customer', 'seller', 'delivery'],
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: ['login_success', 'login_failed', 'otp_success', 'otp_failed', 'register'],
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    identifier: {
      type: String,
      default: '',
      trim: true,
    },
    ipAddress: {
      type: String,
      default: 'unknown',
      index: true,
    },
    deviceId: {
      type: String,
      default: '',
      index: true,
    },
    deviceName: {
      type: String,
      default: 'Unknown Device',
    },
    userAgent: {
      type: String,
      default: '',
    },
    reason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

AppAuthLogSchema.index({ appKey: 1, createdAt: -1 });
AppAuthLogSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('AppAuthLog', AppAuthLogSchema);
