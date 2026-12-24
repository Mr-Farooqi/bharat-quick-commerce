const mongoose = require('mongoose');

const EmailSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    provider: {
      type: String,
      enum: ['gmail', 'smtp', 'resend'],
      default: 'gmail',
    },
    senderName: {
      type: String,
      default: 'BharatBasket',
      trim: true,
    },
    senderEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    encryptedSecret: {
      type: String,
      required: true,
      select: false,
    },
    secretHint: {
      type: String,
      default: '',
    },
    smtpHost: {
      type: String,
      default: '',
      trim: true,
    },
    smtpPort: {
      type: Number,
      default: 587,
    },
    smtpSecure: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailSettings', EmailSettingsSchema);
