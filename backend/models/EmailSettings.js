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
      enum: ['gmail', 'smtp', 'resend', 'brevo', 'gas'],
      default: 'gmail',
    },
    senderName: {
      type: String,
      default: 'BharatBasket',
      trim: true,
    },
    senderEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    // AES-256-GCM encrypted secret (App Password / SMTP password / API Key / optional GAS secret)
    encryptedSecret: {
      type: String,
      default: '',
    },
    secretHint: {
      type: String,
      default: '',
    },
    // Optional custom SMTP host settings (used when provider === 'smtp')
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
    // HTTPS relay URL (used when provider === 'gas' for Google Apps Script Web App)
    webhookUrl: {
      type: String,
      default: '',
      trim: true,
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
