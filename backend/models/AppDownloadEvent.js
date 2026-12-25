const mongoose = require('mongoose');

const AppDownloadEventSchema = new mongoose.Schema(
  {
    appKey: {
      type: String,
      enum: ['customer', 'seller', 'delivery'],
      required: true,
      index: true,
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
    platform: {
      type: String,
      default: 'mobile_web',
    },
    deviceName: {
      type: String,
      default: 'Unknown Device',
    },
    userAgent: {
      type: String,
      default: '',
    },
    versionCode: {
      type: Number,
      default: 0,
    },
    versionName: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      default: 'popup_download',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

AppDownloadEventSchema.index({ appKey: 1, createdAt: -1 });

module.exports = mongoose.model('AppDownloadEvent', AppDownloadEventSchema);
