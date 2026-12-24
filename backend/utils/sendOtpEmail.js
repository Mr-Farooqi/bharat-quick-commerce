const crypto = require('crypto');
const nodemailer = require('nodemailer');
const EmailSettings = require('../models/EmailSettings');

const DEFAULT_SENDER_FROM = 'onboarding@resend.dev';

function getEncryptionKey() {
  const raw =
    process.env.EMAIL_SECRET_KEY ||
    process.env.JWT_SECRET ||
    'bharatbasket_default_email_key_2027';
  return crypto.createHash('sha256').update(String(raw)).digest();
}

function encryptSecret(plainText) {
  const clean = String(plainText || '').trim();
  if (!clean) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload) {
  if (!payload || !String(payload).includes(':')) return '';
  try {
    const [ivHex, tagHex, dataHex] = String(payload).split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

function buildOtpHtml({ name, otp, maskedPhone }) {
  const firstName = String(name || 'Customer').trim().split(' ')[0] || 'Customer';
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 16px;">
      <div style="background: #ffffff; border-radius: 16px; padding: 28px 24px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; margin-bottom: 18px;">
          <div style="display: inline-block; background: #0c3b20; color: #b7f528; font-weight: 800; font-size: 18px; padding: 8px 18px; border-radius: 999px; letter-spacing: 0.3px;">
            BharatBasket
          </div>
        </div>
        <h2 style="margin: 0 0 8px; color: #0f172a; font-size: 20px; text-align: center;">Your Login OTP</h2>
        <p style="margin: 0 0 18px; color: #475569; font-size: 14px; line-height: 1.5; text-align: center;">
          Hi <strong>${firstName}</strong>, use this 6-digit code to verify your BharatBasket login for mobile <strong>${maskedPhone || ''}</strong>.
        </p>
        <div style="background: #f0fdf4; border: 2px dashed #16a34a; border-radius: 12px; padding: 16px; text-align: center; margin: 0 0 18px;">
          <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #14532d; font-family: monospace;">${otp}</span>
        </div>
        <p style="margin: 0; color: #64748b; font-size: 12px; text-align: center; line-height: 1.5;">
          This code expires in <strong>10 minutes</strong>. Do not share this OTP with anyone.
        </p>
      </div>
    </div>
  `;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Email provider HTTPS request timed out after 10s.');
      timeoutErr.code = 'HTTPS_TIMEOUT';
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function getMailConfig() {
  // 1. Admin Panel saved DB settings take priority so the owner can change email anytime
  try {
    const dbCfg = await EmailSettings.findOne({ key: 'default' }).lean();
    if (dbCfg) {
      const displayName = (dbCfg.senderName || 'BharatBasket').trim();
      const rawSecret = decryptSecret(dbCfg.encryptedSecret);

      if (dbCfg.provider === 'gas' && dbCfg.webhookUrl) {
        return {
          provider: 'gas',
          webhookUrl: dbCfg.webhookUrl.trim(),
          secret: rawSecret,
          senderName: displayName,
          senderEmail: (dbCfg.senderEmail || '').trim(),
          source: 'admin_db',
        };
      }

      if (dbCfg.provider === 'brevo' && dbCfg.senderEmail && rawSecret) {
        return {
          provider: 'brevo',
          apiKey: rawSecret,
          senderName: displayName,
          senderEmail: dbCfg.senderEmail.trim(),
          source: 'admin_db',
        };
      }

      if (dbCfg.provider === 'resend' && rawSecret) {
        const fromEmail = dbCfg.senderEmail ? dbCfg.senderEmail.trim() : DEFAULT_SENDER_FROM;
        return {
          provider: 'resend',
          apiKey: rawSecret,
          from: `${displayName} <${fromEmail}>`,
          source: 'admin_db',
        };
      }

      if (dbCfg.provider === 'smtp' && dbCfg.smtpHost && dbCfg.senderEmail && rawSecret) {
        const port = Number(dbCfg.smtpPort || 587);
        return {
          provider: 'smtp',
          transportOptions: {
            host: dbCfg.smtpHost.trim(),
            port,
            secure: Boolean(dbCfg.smtpSecure) || port === 465,
            auth: { user: dbCfg.senderEmail.trim(), pass: rawSecret },
            family: 4,
            connectionTimeout: 7000,
            greetingTimeout: 7000,
            socketTimeout: 9000,
            dnsTimeout: 5000,
          },
          from: `"${displayName}" <${dbCfg.senderEmail.trim()}>`,
          source: 'admin_db',
        };
      }

      if (dbCfg.provider === 'gmail' && dbCfg.senderEmail && rawSecret) {
        const cleanPass = rawSecret.replace(/\s+/g, '');
        return {
          provider: 'gmail',
          senderEmail: dbCfg.senderEmail.trim(),
          pass: cleanPass,
          from: `"${displayName}" <${dbCfg.senderEmail.trim()}>`,
          source: 'admin_db',
        };
      }
    }
  } catch (err) {
    console.warn('Could not read EmailSettings from DB, falling back to env:', err.message);
  }

  // 2. Fallback to environment variables
  if (process.env.GAS_WEBHOOK_URL) {
    return {
      provider: 'gas',
      webhookUrl: process.env.GAS_WEBHOOK_URL.trim(),
      secret: (process.env.GAS_WEBHOOK_SECRET || '').trim(),
      senderName: process.env.EMAIL_SENDER_NAME || 'BharatBasket',
      senderEmail: '',
      source: 'env',
    };
  }

  if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
    return {
      provider: 'brevo',
      apiKey: process.env.BREVO_API_KEY.trim(),
      senderName: process.env.EMAIL_SENDER_NAME || 'BharatBasket',
      senderEmail: process.env.BREVO_SENDER_EMAIL.trim(),
      source: 'env',
    };
  }

  if (process.env.RESEND_API_KEY) {
    return {
      provider: 'resend',
      apiKey: process.env.RESEND_API_KEY.trim(),
      from: process.env.RESEND_FROM_EMAIL || `BharatBasket <${DEFAULT_SENDER_FROM}>`,
      source: 'env',
    };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT || 587);
    return {
      provider: 'smtp',
      transportOptions: {
        host: process.env.SMTP_HOST.trim(),
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER.trim(), pass: process.env.SMTP_PASS },
        family: 4,
        connectionTimeout: 7000,
        greetingTimeout: 7000,
        socketTimeout: 9000,
        dnsTimeout: 5000,
      },
      from: process.env.SMTP_FROM || `"BharatBasket" <${process.env.SMTP_USER.trim()}>`,
      source: 'env',
    };
  }

  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return {
      provider: 'gmail',
      senderEmail: process.env.GMAIL_USER.trim(),
      pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, ''),
      from: `"BharatBasket" <${process.env.GMAIL_USER.trim()}>`,
      source: 'env',
    };
  }

  return null;
}

async function sendViaGmailFast(cfg, mailPayload) {
  const attempts = [
    {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: cfg.senderEmail, pass: cfg.pass },
      family: 4,
      connectionTimeout: 6500,
      greetingTimeout: 6500,
      socketTimeout: 8000,
      dnsTimeout: 4500,
    },
    {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user: cfg.senderEmail, pass: cfg.pass },
      family: 4,
      connectionTimeout: 5500,
      greetingTimeout: 5500,
      socketTimeout: 7000,
      dnsTimeout: 4500,
    },
  ];

  let lastErr = null;
  for (const transportOptions of attempts) {
    try {
      const transporter = nodemailer.createTransport(transportOptions);
      await transporter.sendMail(mailPayload);
      return;
    } catch (err) {
      lastErr = err;
      const code = String(err.code || '').toUpperCase();
      // Do not retry port 587 if credentials themselves are rejected
      if (code === 'EAUTH' || err.responseCode === 535 || err.responseCode === 534) {
        const authErr = new Error(
          'Gmail rejected the Email or 16-digit App Password. Generate a fresh Gmail App Password (not your normal Gmail password) and save it in Admin Panel.'
        );
        authErr.statusCode = 400;
        authErr.code = 'SMTP_AUTH_FAILED';
        throw authErr;
      }
    }
  }

  const msg = String(lastErr?.message || '');
  if (
    lastErr?.code === 'ETIMEDOUT' ||
    lastErr?.code === 'ECONNREFUSED' ||
    lastErr?.code === 'ENETUNREACH' ||
    lastErr?.code === 'ESOCKET' ||
    /timeout/i.test(msg)
  ) {
    const blockedErr = new Error(
      'Gmail SMTP ports (465/587) timed out — cloud servers like Render Free block outbound SMTP ports. In Admin Panel -> Email OTP Setup, switch to "Google Apps Script (Free Gmail HTTPS)" or "Brevo / Resend API" (works in <1s over HTTPS).'
    );
    blockedErr.statusCode = 502;
    blockedErr.code = 'SMTP_PORT_BLOCKED';
    throw blockedErr;
  }

  throw lastErr;
}

async function sendOtpEmail({ to, name, otp, maskedPhone, subjectOverride }) {
  const cfg = await getMailConfig();
  if (!cfg) {
    return { sent: false, configured: false };
  }

  const subject = subjectOverride || `${otp} is your BharatBasket Login OTP`;
  const text = `Your BharatBasket OTP is ${otp}. Valid for 10 minutes.`;
  const html = buildOtpHtml({ name, otp, maskedPhone });

  if (cfg.provider === 'gas') {
    const res = await fetchWithTimeout(
      cfg.webhookUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to,
          subject,
          text,
          html,
          senderName: cfg.senderName || 'BharatBasket',
          secret: cfg.secret || '',
        }),
      },
      12000
    );

    const rawBody = await res.text();
    if (res.url && res.url.includes('accounts.google.com')) {
      const err = new Error(
        'Google Apps Script URL is not public. Redeploy Web App with "Who has access: Anyone" and save the new /exec URL.'
      );
      err.statusCode = 400;
      throw err;
    }

    let parsed = null;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      // Apps Script occasionally wraps responses; check HTTP status below
    }

    if (!res.ok || (parsed && parsed.ok === false)) {
      const err = new Error(
        parsed?.error || parsed?.message || `Google Apps Script relay error (${res.status}).`
      );
      err.statusCode = 502;
      throw err;
    }
    return { sent: true, configured: true, provider: 'gas' };
  }

  if (cfg.provider === 'brevo') {
    const res = await fetchWithTimeout(
      'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',
        headers: {
          'api-key': cfg.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: cfg.senderName || 'BharatBasket', email: cfg.senderEmail },
          to: [{ email: to, name: name || to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      },
      10000
    );

    if (!res.ok) {
      const errBody = await res.text();
      const err = new Error(`Brevo API error (${res.status}): ${errBody}`);
      err.statusCode = res.status === 401 ? 400 : 502;
      throw err;
    }
    return { sent: true, configured: true, provider: 'brevo' };
  }

  if (cfg.provider === 'resend') {
    const res = await fetchWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.from,
          to: [to],
          subject,
          html,
        }),
      },
      10000
    );

    if (!res.ok) {
      const errBody = await res.text();
      const err = new Error(`Resend API error (${res.status}): ${errBody}`);
      err.statusCode = res.status === 401 || res.status === 403 ? 400 : 502;
      throw err;
    }
    return { sent: true, configured: true, provider: 'resend' };
  }

  if (cfg.provider === 'gmail') {
    await sendViaGmailFast(cfg, { from: cfg.from, to, subject, text, html });
    return { sent: true, configured: true, provider: 'gmail' };
  }

  // Custom SMTP
  try {
    const transporter = nodemailer.createTransport(cfg.transportOptions);
    await transporter.sendMail({
      from: cfg.from,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, configured: true, provider: cfg.provider };
  } catch (err) {
    const msg = String(err.message || '');
    if (
      err.code === 'ETIMEDOUT' ||
      err.code === 'ECONNREFUSED' ||
      err.code === 'ENETUNREACH' ||
      /timeout/i.test(msg)
    ) {
      const blockedErr = new Error(
        'SMTP server connection timed out. Cloud hosts like Render Free block SMTP ports — use Google Apps Script (HTTPS) or Brevo/Resend API instead.'
      );
      blockedErr.statusCode = 502;
      blockedErr.code = 'SMTP_PORT_BLOCKED';
      throw blockedErr;
    }
    throw err;
  }
}

module.exports = {
  encryptSecret,
  decryptSecret,
  getMailConfig,
  sendOtpEmail,
};
