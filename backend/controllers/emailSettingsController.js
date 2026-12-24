const EmailSettings = require('../models/EmailSettings');
const { encryptSecret, getMailConfig, sendOtpEmail } = require('../utils/sendOtpEmail');

const VALID_PROVIDERS = ['gmail', 'smtp', 'resend', 'brevo', 'gas'];

function maskSecretHint(secret) {
  const s = String(secret || '').trim();
  if (!s) return '';
  if (s.length <= 4) return '••••';
  return `••••${s.slice(-4)}`;
}

// @desc    Get current Admin Email OTP settings (without exposing secret)
// @route   GET /api/admin/email-settings
// @access  Private (Admin)
exports.getEmailSettings = async (req, res, next) => {
  try {
    const doc = await EmailSettings.findOne({ key: 'default' }).lean();
    const activeCfg = await getMailConfig();

    res.json({
      success: true,
      settings: {
        provider: doc?.provider || 'gas',
        senderName: doc?.senderName || 'BharatBasket',
        senderEmail: doc?.senderEmail || '',
        hasSecret: Boolean(doc?.encryptedSecret),
        secretHint: doc?.secretHint || '',
        smtpHost: doc?.smtpHost || '',
        smtpPort: doc?.smtpPort || 587,
        smtpSecure: Boolean(doc?.smtpSecure),
        webhookUrl: doc?.webhookUrl || '',
        updatedAt: doc?.updatedAt || null,
        envConfigured: Boolean(activeCfg),
        envProvider: activeCfg?.provider || null,
        configSource: activeCfg?.source || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save / Replace Admin Email OTP settings (persists until replaced with another config)
// @route   PUT /api/admin/email-settings
// @access  Private (Admin)
exports.saveEmailSettings = async (req, res, next) => {
  try {
    const {
      provider = 'gmail',
      senderName = 'BharatBasket',
      senderEmail = '',
      appPassword = '',
      smtpHost = '',
      smtpPort = 587,
      smtpSecure = false,
      webhookUrl = '',
    } = req.body || {};

    const cleanProvider = VALID_PROVIDERS.includes(provider) ? provider : 'gmail';
    const cleanEmail = String(senderEmail || '').trim().toLowerCase();
    const cleanName = String(senderName || 'BharatBasket').trim() || 'BharatBasket';
    const cleanSecret = String(appPassword || '').trim();
    const cleanWebhook = String(webhookUrl || '').trim();

    if (cleanProvider === 'gas') {
      if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(cleanWebhook)) {
        return res.status(400).json({
          success: false,
          message:
            'Please paste a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).',
        });
      }
    } else if (cleanProvider === 'brevo') {
      if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter the verified Brevo Sender Email address.',
        });
      }
    } else if (cleanProvider !== 'resend') {
      if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid Sender Email address.',
        });
      }
    } else if (cleanEmail && !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Sender Email format is invalid.',
      });
    }

    if (cleanProvider === 'smtp' && !String(smtpHost || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter SMTP Host (e.g. smtp.hostinger.com or smtp-relay.brevo.com).',
      });
    }

    const existing = await EmailSettings.findOne({ key: 'default' });
    const sameProvider = existing && existing.provider === cleanProvider;
    const secretRequired = cleanProvider !== 'gas';

    if (secretRequired && !cleanSecret && !(sameProvider && existing?.encryptedSecret)) {
      return res.status(400).json({
        success: false,
        message:
          cleanProvider === 'resend' || cleanProvider === 'brevo'
            ? 'Please enter the API Key.'
            : 'Please enter the Gmail App Password / SMTP Password.',
      });
    }

    const updatePayload = {
      key: 'default',
      provider: cleanProvider,
      senderName: cleanName,
      senderEmail: cleanEmail,
      smtpHost: cleanProvider === 'smtp' ? String(smtpHost || '').trim() : '',
      smtpPort: cleanProvider === 'smtp' ? Number(smtpPort || 587) : 587,
      smtpSecure: cleanProvider === 'smtp' ? Boolean(smtpSecure) : false,
      webhookUrl: cleanProvider === 'gas' ? cleanWebhook : '',
      updatedBy: req.user?._id || null,
    };

    if (cleanSecret) {
      updatePayload.encryptedSecret = encryptSecret(cleanSecret);
      updatePayload.secretHint = maskSecretHint(cleanSecret);
    } else if (!sameProvider) {
      // Clear old provider's password/API key when switching to another provider without entering a new secret
      updatePayload.encryptedSecret = '';
      updatePayload.secretHint = '';
    }

    const saved = await EmailSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: updatePayload },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: 'Sender Email settings saved! All customer OTPs will now use this configuration.',
      settings: {
        provider: saved.provider,
        senderName: saved.senderName,
        senderEmail: saved.senderEmail,
        hasSecret: Boolean(saved.encryptedSecret),
        secretHint: saved.secretHint || '',
        smtpHost: saved.smtpHost || '',
        smtpPort: saved.smtpPort || 587,
        smtpSecure: Boolean(saved.smtpSecure),
        webhookUrl: saved.webhookUrl || '',
        updatedAt: saved.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a test OTP email using the saved configuration
// @route   POST /api/admin/email-settings/test
// @access  Private (Admin)
exports.testEmailSettings = async (req, res) => {
  try {
    const testTo = String(req.body?.testEmail || req.user?.email || '').trim().toLowerCase();
    if (!testTo || !/^\S+@\S+\.\S+$/.test(testTo)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid recipient email to send test OTP.',
      });
    }

    const result = await sendOtpEmail({
      to: testTo,
      name: req.user?.name || 'Admin',
      otp: '482910',
      maskedPhone: '+91 98******10',
      subjectOverride: 'BharatBasket Test OTP — Email Setup Working!',
    });

    if (!result.sent) {
      return res.status(400).json({
        success: false,
        message: 'No Sender Email is saved yet. Save your configuration first.',
      });
    }

    res.json({
      success: true,
      provider: result.provider,
      message: `Test OTP sent to ${testTo} via ${result.provider.toUpperCase()}!`,
    });
  } catch (error) {
    res.status(error.statusCode || 400).json({
      success: false,
      message: `Email send failed: ${error.message}`,
    });
  }
};
