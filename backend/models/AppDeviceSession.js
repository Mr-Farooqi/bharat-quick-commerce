const mongoose = require('mongoose');

const AppDeviceSessionSchema = new mongoose.Schema(
  {
    appKey: {
      type: String,
      enum: ['customer', 'seller', 'delivery'],
      required: true,
      index: true,
    },
    deviceId: {
      type: String,
      required: true,
      trim: true,
    },
    ipAddress: {
      type: String,
      default: 'unknown',
      index: true,
    },
    ipHistory: {
      type: [String],
      default: [],
    },
    deviceName: {
      type: String,
      default: 'Unknown Device',
    },
    userAgent: {
      type: String,
      default: '',
    },
    platform: {
      type: String,
      enum: ['android_apk', 'mobile_web', 'desktop_web', 'unknown'],
      default: 'unknown',
    },
    isAppInstalled: {
      type: Boolean,
      default: false,
      index: true,
    },
    installedVersionCode: {
      type: Number,
      default: 0,
    },
    installedVersionName: {
      type: String,
      default: '',
    },
    appliedReleaseNumber: {
      type: Number,
      default: 1,
    },
    firstInstalledAt: {
      type: Date,
      default: null,
    },
    lastUpdatedAt: {
      type: Date,
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    loginCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    failedLoginCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastFailedLoginAt: {
      type: Date,
      default: null,
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
    activeSocketCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

AppDeviceSessionSchema.index({ appKey: 1, deviceId: 1 }, { unique: true });

module.exports = mongoose.model('AppDeviceSession', AppDeviceSessionSchema);
