const crypto = require('crypto');
const nodemailer = require('nodemailer');
const EmailSettings = require('../models/EmailSettings');

const ENC_KEY = crypto
  .createHash('sha256')
  .update(process.env.JWT_SECRET || 'super_secret_jwt_key_blinkit_production_2026_secure')
  .digest();

function encryptSecret(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(stored) {
  if (!stored || typeof stored !== 'string') return '';
  const parts = stored.split(':');
  if (parts.length !== 3) return stored;
  try {
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const data = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENC_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function buildOtpHtml({ name, otp, maskedPhone, customTitle }) {
  const safeName = String(name || 'Customer').replace(/[<>&"]/g, '');
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F3FAF4; padding:28px 16px;">
      <div style="max-width:460px; margin:0 auto; background:#FFFFFF; border-radius:20px; overflow:hidden; border:1px solid #D9EFE0; box-shadow:0 12px 30px rgba(6,55,27,0.08);">
        <div style="background:#06371B; padding:22px 24px; text-align:center;">
          <div style="font-size:22px; font-weight:900; letter-spacing:-0.4px; color:#FFFFFF;">
            Bharat<span style="color:#F97316;">Basket</span>
          </div>
          <p style="margin:6px 0 0; font-size:12px; color:#BBF7D0; font-weight:600;">
            Fresh Groceries, Delivered Fast
          </p>
        </div>
        <div style="padding:26px 24px; color:#0F172A;">
          <p style="margin:0 0 10px; font-size:15px; font-weight:700;">Hi ${safeName},</p>
          <p style="margin:0 0 18px; font-size:13px; line-height:1.6; color:#475569;">
            ${
              customTitle ||
              `Use this 6-digit verification code to log into your BharatBasket account${
                maskedPhone ? ` linked to mobile <strong>${maskedPhone}</strong>` : ''
              }:`
            }
          </p>
          <div style="background:#F0FDF4; border:2px dashed #16A34A; border-radius:14px; padding:16px; text-align:center; margin-bottom:18px;">
            <span style="font-size:32px; font-weight:900; letter-spacing:8px; color:#06371B;">${otp}</span>
          </div>
          <p style="margin:0; font-size:12px; color:#64748B;">
            This code expires in <strong>10 minutes</strong>. Do not share this code with anyone.
          </p>
        </div>
      </div>
    </div>
  `;
}

async function getMailConfig() {
  // 1. Primary source: Persistent Admin-configured EmailSettings in MongoDB
  try {
    const dbCfg = await EmailSettings.findOne({ key: 'default' }).select('+encryptedSecret').lean();
    if (dbCfg && dbCfg.senderEmail && dbCfg.encryptedSecret) {
      const secret = decryptSecret(dbCfg.encryptedSecret);
      if (secret) {
        const displayName = dbCfg.senderName || 'BharatBasket';
        if (dbCfg.provider === 'resend') {
          return {
            provider: 'resend',
            apiKey: secret,
            from: `${displayName} <${dbCfg.senderEmail}>`,
          };
        }
        if (dbCfg.provider === 'smtp' && dbCfg.smtpHost) {
          const port = Number(dbCfg.smtpPort || 587);
          return {
            provider: 'smtp',
            transportOptions: {
              host: dbCfg.smtpHost,
              port,
              secure: Boolean(dbCfg.smtpSecure) || port === 465,
              auth: { user: dbCfg.senderEmail, pass: secret },
            },
            from: `"${displayName}" <${dbCfg.senderEmail}>`,
          };
        }
        return {
          provider: 'gmail',
          transportOptions: {
            service: 'gmail',
            auth: { user: dbCfg.senderEmail, pass: secret },
          },
          from: `"${displayName}" <${dbCfg.senderEmail}>`,
        };
      }
    }
  } catch (err) {
    console.warn('[OTP Email] Failed reading EmailSettings from DB:', err.message);
  }

  // 2. Fallback: Server environment variables if Admin Panel has not overridden them
  if (process.env.RESEND_API_KEY) {
    return {
      provider: 'resend',
      apiKey: process.env.RESEND_API_KEY.trim(),
      from: process.env.SMTP_FROM || process.env.EMAIL_FROM || 'BharatBasket <onboarding@resend.dev>',
    };
  }

  const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '';
  const smtpPass =
    process.env.SMTP_PASS ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.GMAIL_PASS ||
    process.env.EMAIL_PASS ||
    '';

  if (process.env.SMTP_HOST && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 587);
    return {
      provider: 'smtp',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === 'true' || port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      },
      from: process.env.SMTP_FROM || `"BharatBasket" <${smtpUser}>`,
    };
  }

  if (smtpUser && smtpPass) {
    return {
      provider: 'gmail',
      transportOptions: {
        service: 'gmail',
        auth: { user: smtpUser, pass: smtpPass },
      },
      from: process.env.SMTP_FROM || `"BharatBasket" <${smtpUser}>`,
    };
  }

  return null;
}

async function sendOtpEmail({ to, name, otp, maskedPhone, customSubject, customTitle }) {
  const cfg = await getMailConfig();
  if (!cfg) {
    console.warn(`[OTP Email] No email credentials set in Admin Panel or .env. Intended recipient=${to}`);
    return { sent: false, configured: false };
  }

  const subject = customSubject || `${otp} is your BharatBasket Login OTP`;
  const text = `Hi ${name || 'Customer'}, your BharatBasket 6-digit verification code is ${otp}. Valid for 10 minutes.`;
  const html = buildOtpHtml({ name, otp, maskedPhone, customTitle });

  if (cfg.provider === 'resend') {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: cfg.from,
        to: [to],
        subject,
        text,
        html,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Resend API error (${resp.status}): ${errText}`);
    }
    return { sent: true, configured: true, provider: 'resend' };
  }

  const transporter = nodemailer.createTransport(cfg.transportOptions);
  await transporter.sendMail({
    from: cfg.from,
    to,
    subject,
    text,
    html,
  });
  return { sent: true, configured: true, provider: cfg.provider };
}

module.exports = {
  sendOtpEmail,
  encryptSecret,
  decryptSecret,
  hasEmailProvider: async () => Boolean(await getMailConfig()),
};
