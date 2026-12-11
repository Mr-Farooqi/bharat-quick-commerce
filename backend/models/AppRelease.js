const mongoose = require('mongoose');

const AppReleaseSchema = new mongoose.Schema(
  {
    appKey: {
      type: String,
      enum: ['customer', 'seller', 'delivery'],
      required: true,
      unique: true,
    },
    appName: {
      type: String,
      required: true,
    },
    versionCode: {
      type: Number,
      required: true,
      default: 1,
    },
    versionName: {
      type: String,
      required: true,
      default: '1.0.0',
    },
    releaseNumber: {
      type: Number,
      required: true,
      default: 1,
    },
    updateMode: {
      type: String,
      enum: ['apk', 'instant_sync'],
      default: 'instant_sync',
    },
    apkUrl: {
      type: String,
      default: '',
    },
    releaseNotes: {
      type: String,
      default: 'New improvements, speed boost, and bug fixes.',
    },
    forceUpdate: {
      type: Boolean,
      default: true,
    },
    triggeredAt: {
      type: Date,
      default: Date.now,
    },
    triggeredBy: {
      type: String,
      default: 'Super Admin',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AppRelease', AppReleaseSchema);
