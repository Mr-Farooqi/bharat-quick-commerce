const nodemailer = require('nodemailer');

function buildOtpHtml({ name, otp, maskedPhone }) {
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
            Use this 6-digit verification code to log into your BharatBasket account${maskedPhone ? ` linked to mobile <strong>${maskedPhone}</strong>` : ''}:
          </p>
          <div style="background:#F0FDF4; border:2px dashed #16A34A; border-radius:14px; padding:16px; text-align:center; margin-bottom:18px;">
            <span style="font-size:32px; font-weight:900; letter-spacing:8px; color:#06371B;">${otp}</span>
          </div>
          <p style="margin:0; font-size:12px; color:#64748B;">
            This OTP expires in <strong>10 minutes</strong>. Do not share this code with anyone.
          </p>
        </div>
      </div>
    </div>
  `;
}

function getMailConfig() {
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

async function sendOtpEmail({ to, name, otp, maskedPhone }) {
  const cfg = getMailConfig();
  if (!cfg) {
    console.warn(`[OTP Email] No SMTP/Gmail/Resend credentials configured. Intended recipient=${to}, OTP=${otp}`);
    return { sent: false, configured: false };
  }

  const subject = `${otp} is your BharatBasket Login OTP`;
  const text = `Hi ${name || 'Customer'}, your BharatBasket 6-digit login OTP is ${otp}. Valid for 10 minutes.`;
  const html = buildOtpHtml({ name, otp, maskedPhone });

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

module.exports = { sendOtpEmail, hasEmailProvider: () => Boolean(getMailConfig()) };
