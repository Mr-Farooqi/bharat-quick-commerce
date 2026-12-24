const EmailSettings = require('../models/EmailSettings');
const { encryptSecret, sendOtpEmail } = require('../utils/sendOtpEmail');

function sanitizeSettings(doc) {
  if (!doc) return null;
  return {
    provider: doc.provider || 'gmail',
    senderName: doc.senderName || 'BharatBasket',
    senderEmail: doc.senderEmail || '',
    secretHint: doc.secretHint || '••••',
    hasPassword: Boolean(doc.encryptedSecret || doc.secretHint),
    smtpHost: doc.smtpHost || '',
    smtpPort: doc.smtpPort || 587,
    smtpSecure: Boolean(doc.smtpSecure),
    updatedAt: doc.updatedAt,
  };
}

// @desc    Get current Admin-configured Email OTP sender settings (secret masked)
// @route   GET /api/admin/email-settings
// @access  Private (Admin only)
exports.getEmailSettings = async (req, res, next) => {
  try {
    const doc = await EmailSettings.findOne({ key: 'default' }).lean();
    res.json({
      success: true,
      settings: sanitizeSettings(doc),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save or replace Email OTP sender email & password permanently in DB
// @route   PUT /api/admin/email-settings
// @access  Private (Admin only)
exports.saveEmailSettings = async (req, res, next) => {
  try {
    const {
      provider = 'gmail',
      senderName = 'BharatBasket',
      senderEmail,
      appPassword,
      smtpHost = '',
      smtpPort = 587,
      smtpSecure = false,
    } = req.body || {};

    const cleanEmail = String(senderEmail || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid sender email address.',
      });
    }

    if (!['gmail', 'smtp', 'resend'].includes(provider)) {
      return res.status(400).json({ success: false, message: 'Invalid email provider.' });
    }
    if (provider === 'smtp' && !String(smtpHost || '').trim()) {
      return res.status(400).json({ success: false, message: 'SMTP Host is required for custom SMTP.' });
    }

    const existing = await EmailSettings.findOne({ key: 'default' }).select('+encryptedSecret');
    const cleanSecretInput = String(appPassword || '').replace(/\s+/g, '');
    const isReplacingWithNewEmail = !existing || existing.senderEmail !== cleanEmail;

    if (isReplacingWithNewEmail && !cleanSecretInput) {
      return res.status(400).json({
        success: false,
        message:
          provider === 'resend'
            ? 'Please enter the Resend API Key for this email.'
            : 'Please enter the App Password / SMTP Password for this email.',
      });
    }

    let finalEncrypted = existing?.encryptedSecret || '';
    let finalHint = existing?.secretHint || '';

    if (cleanSecretInput) {
      finalEncrypted = encryptSecret(cleanSecretInput);
      const tail = cleanSecretInput.length >= 4 ? cleanSecretInput.slice(-4) : '****';
      finalHint = `••••••••••••${tail}`;
    }

    const updated = await EmailSettings.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        provider,
        senderName: String(senderName || 'BharatBasket').trim() || 'BharatBasket',
        senderEmail: cleanEmail,
        encryptedSecret: finalEncrypted,
        secretHint: finalHint,
        smtpHost: String(smtpHost || '').trim(),
        smtpPort: Number(smtpPort || 587),
        smtpSecure: Boolean(smtpSecure),
        updatedBy: req.user?._id || null,
      },
      { upsert: true, new: true }
    ).lean();

    res.json({
      success: true,
      settings: sanitizeSettings(updated),
      message: isReplacingWithNewEmail
        ? `Active OTP sender updated to ${cleanEmail}! Previous credentials replaced.`
        : `Email settings for ${cleanEmail} updated successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a test email using current Admin-configured Email OTP settings
// @route   POST /api/admin/email-settings/test
// @access  Private (Admin only)
exports.testEmailSettings = async (req, res, next) => {
  try {
    const doc = await EmailSettings.findOne({ key: 'default' }).lean();
    const targetEmail = String(req.body?.testEmail || doc?.senderEmail || '').trim().toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(targetEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please save sender settings first or enter a valid test recipient email.',
      });
    }

    const result = await sendOtpEmail({
      to: targetEmail,
      name: req.user?.name || 'Admin',
      otp: '123456',
      customSubject: 'BharatBasket Test Email — OTP Setup Verified',
      customTitle: 'This is a test verification email from your BharatBasket Admin Panel. Sample OTP code:',
    });

    if (!result.sent) {
      return res.status(503).json({
        success: false,
        message: 'No saved email & password found. Please save your sender email and password first.',
      });
    }

    res.json({
      success: true,
      message: `Test email sent successfully to ${targetEmail} via ${result.provider}!`,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: `Email delivery failed: ${error.message}`,
    });
  }
};
