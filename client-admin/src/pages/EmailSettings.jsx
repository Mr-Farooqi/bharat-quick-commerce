import React, { useState, useEffect } from 'react';
import {
  Mail,
  KeyRound,
  Server,
  Save,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import api from '../api';

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    MailApp.sendEmail({
      to: data.to,
      subject: data.subject,
      body: data.text || '',
      htmlBody: data.html || '',
      name: data.senderName || 'BharatBasket'
    });
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

const EmailSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [provider, setProvider] = useState('gas');
  const [senderName, setSenderName] = useState('BharatBasket');
  const [senderEmail, setSenderEmail] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [hasSecret, setHasSecret] = useState(false);
  const [secretHint, setSecretHint] = useState('');
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [envProvider, setEnvProvider] = useState(null);

  const [testEmail, setTestEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text }

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/admin/email-settings');
      if (data?.success && data.settings) {
        const s = data.settings;
        setProvider(s.provider || 'gas');
        setSenderName(s.senderName || 'BharatBasket');
        setSenderEmail(s.senderEmail || '');
        setWebhookUrl(s.webhookUrl || '');
        setHasSecret(Boolean(s.hasSecret));
        setSecretHint(s.secretHint || '');
        setSmtpHost(s.smtpHost || '');
        setSmtpPort(s.smtpPort || 587);
        setSmtpSecure(Boolean(s.smtpSecure));
        setUpdatedAt(s.updatedAt || null);
        setEnvConfigured(Boolean(s.envConfigured));
        setEnvProvider(s.envProvider || null);
        if (!testEmail && s.senderEmail) setTestEmail(s.senderEmail);
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load email settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(null);
    setSaving(true);
    try {
      const { data } = await api.put('/admin/email-settings', {
        provider,
        senderName,
        senderEmail,
        appPassword,
        smtpHost,
        smtpPort: Number(smtpPort || 587),
        smtpSecure,
        webhookUrl,
      });
      if (data?.success) {
        setAppPassword('');
        setHasSecret(Boolean(data.settings?.hasSecret));
        setSecretHint(data.settings?.secretHint || '');
        setUpdatedAt(data.settings?.updatedAt || new Date().toISOString());
        setEnvConfigured(true);
        setEnvProvider(data.settings?.provider || provider);
        setStatusMsg({
          type: 'success',
          text:
            data.message ||
            'Saved! New OTP emails will use this sender immediately.',
        });
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save sender email settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!testEmail.trim()) {
      setStatusMsg({ type: 'error', text: 'Enter an email address for test OTP.' });
      return;
    }
    setStatusMsg(null);
    setTesting(true);
    try {
      const { data } = await api.post('/admin/email-settings/test', {
        testEmail: testEmail.trim(),
      });
      setStatusMsg({
        type: 'success',
        text: data?.message || `Test OTP sent to ${testEmail}!`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.message || 'Test email failed. Check credentials.',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[320px] text-slate-500 font-semibold">
        Loading Email OTP Setup...
      </div>
    );
  }

  const isGmailOrSmtp = provider === 'gmail' || provider === 'smtp';
  const isConfigured =
    (provider === 'gas' && Boolean(webhookUrl)) ||
    (provider !== 'gas' && hasSecret && (senderEmail || provider === 'resend'));

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5">
      {/* Header Card */}
      <div className="bg-gradient-to-br from-[#0B4619] via-[#0F5132] to-[#14532d] text-white rounded-3xl p-5 sm:p-6 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#b7f528] text-xs font-bold mb-2">
              <Mail className="w-3.5 h-3.5" />
              Customer Login OTP Email
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Email OTP Sender Settings
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl">
              Render Free server par SMTP ports (465/587) blocked hone ki wajah se OTP slow ya fail hota tha.
              <strong> Google Apps Script (Free Gmail HTTPS)</strong> ya <strong>Brevo / Resend API</strong> use karne se OTP <strong>&lt;1 second</strong> me jayega!
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl px-4 py-2.5 text-xs">
            <div className="text-emerald-200 font-semibold">Current Active Email</div>
            <div className="font-bold text-sm text-white mt-0.5 break-all">
              {provider === 'gas' && webhookUrl
                ? 'Google Apps Script (Gmail HTTPS)'
                : senderEmail
                ? `${senderEmail} (${provider.toUpperCase()})`
                : envConfigured
                ? `Using Server .env (${String(envProvider || '').toUpperCase()})`
                : 'Not configured yet'}
            </div>
            {updatedAt && (
              <div className="text-[11px] text-emerald-200/80 mt-0.5">
                Saved {new Date(updatedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Alert */}
      {statusMsg && (
        <div
          className={`flex items-start gap-2.5 p-4 rounded-2xl border text-sm font-semibold ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5"
      >
        {/* Provider Selector */}
        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
            Email Provider Choose Karein
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {[
              {
                id: 'gas',
                title: 'Gmail Apps Script',
                sub: 'Free • Fast (<1s) • Best for Render',
                badge: 'FASTEST',
              },
              {
                id: 'brevo',
                title: 'Brevo API',
                sub: '300 free/day • HTTPS 443',
                badge: 'HTTPS',
              },
              {
                id: 'resend',
                title: 'Resend API',
                sub: 'HTTPS 443 • API Key',
                badge: 'HTTPS',
              },
              {
                id: 'gmail',
                title: 'Gmail SMTP',
                sub: 'Port 465/587 (May block on Render)',
                badge: 'SMTP',
              },
              {
                id: 'smtp',
                title: 'Custom SMTP',
                sub: 'Hostinger / Zoho SMTP',
                badge: 'SMTP',
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProvider(item.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all relative ${
                  provider === item.id
                    ? 'border-[#16a34a] bg-emerald-50/70 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs sm:text-sm text-slate-900">{item.title}</span>
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                      item.badge === 'FASTEST'
                        ? 'bg-emerald-600 text-white'
                        : item.badge === 'HTTPS'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Warning for SMTP providers */}
        {isGmailOrSmtp && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Note:</strong> Render Free server outbound SMTP ports (465/587) block karta hai, jisse Gmail SMTP timeout ho sakta hai. Fast &amp; 100% reliable delivery ke liye upar <strong>Gmail Apps Script</strong> ya <strong>Brevo API</strong> select karein.
            </div>
          </div>
        )}

        {/* Google Apps Script Guide + URL Input */}
        {provider === 'gas' && (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-950 space-y-2.5">
              <div className="font-extrabold flex items-center gap-1.5 text-sm">
                <Zap className="w-4 h-4 text-emerald-700" />
                1-Minute Setup (Apne Gmail se bina kisi block ke fast OTP bhejein)
              </div>
              <ol className="list-decimal pl-4 space-y-1 text-emerald-900 leading-relaxed">
                <li>
                  Apne browser me <a href="https://script.google.com" target="_blank" rel="noreferrer" className="underline font-bold">script.google.com</a> open karein (apne Gmail ID se) aur <strong>New project</strong> par click karein.
                </li>
                <li>
                  Purana code delete karke niche diya gaya code paste karein aur Save (Ctrl+S) karein:
                </li>
                <li>
                  Top right me <strong>Deploy → New deployment</strong> par click karein → Type select karein: <strong>Web app</strong> → <strong>Execute as: Me</strong> → <strong>Who has access: Anyone</strong> → <strong>Deploy</strong> karein (Google permission allow karein) aur jo <code>https://script.google.com/macros/s/.../exec</code> URL mile use niche paste karein!
                </li>
              </ol>

              <div className="relative bg-slate-900 text-emerald-300 rounded-xl p-3 font-mono text-[11px] overflow-x-auto">
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied!' : 'Copy Code'}
                </button>
                <pre className="whitespace-pre pr-20">{APPS_SCRIPT_SNIPPET}</pre>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Sender Display Name
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="BharatBasket"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Your Gmail ID (Reference ke liye)
                </label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
              />
            </div>
          </div>
        )}

        {/* Non-GAS fields */}
        {provider !== 'gas' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Sender Display Name
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="BharatBasket"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {provider === 'resend'
                    ? 'From Email (Verified Domain / Leave blank for sandbox)'
                    : provider === 'brevo'
                    ? 'Brevo Verified Sender Email (e.g. your Gmail)'
                    : 'Sender Email Address'}
                </label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder={provider === 'resend' ? 'onboarding@resend.dev' : 'example@gmail.com'}
                  required={provider !== 'resend'}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
                />
              </div>
            </div>

            {provider === 'smtp' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    SMTP Host
                  </label>
                  <div className="relative">
                    <Server className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    <input
                      type="text"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.hostinger.com"
                      required
                      className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-300 focus:border-emerald-600 outline-none text-sm font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    SMTP Port
                  </label>
                  <input
                    type="number"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                    placeholder="587"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 outline-none text-sm font-medium"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={smtpSecure}
                      onChange={(e) => setSmtpSecure(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600 rounded"
                    />
                    Use SSL / TLS (Port 465)
                  </label>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {provider === 'resend'
                    ? 'Resend API Key'
                    : provider === 'brevo'
                    ? 'Brevo v3 API Key (xkeysib-...)'
                    : provider === 'gmail'
                    ? 'Gmail 16-Digit App Password'
                    : 'SMTP Password / App Password'}
                </label>
                {hasSecret && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    Saved: {secretHint || '••••'} (leave blank to keep)
                  </span>
                )}
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={appPassword}
                  onChange={(e) => setAppPassword(e.target.value)}
                  placeholder={
                    hasSecret
                      ? 'Enter new password/API key only if you want to replace it'
                      : provider === 'resend'
                      ? 're_xxxxxxxxxxxxx'
                      : provider === 'brevo'
                      ? 'xkeysib-xxxxxxxxxxxxx'
                      : 'xxxx xxxx xxxx xxxx'
                  }
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle visibility"
                >
                  {showSecret ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {provider === 'gmail' && (
                <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  Google Account → Security → 2-Step Verification ON → Search &quot;App Passwords&quot; → Create 16-digit password.
                </p>
              )}
              {provider === 'brevo' && (
                <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  Free Brevo account banayein → Senders me apna Gmail verify karein → SMTP &amp; API → API Keys se v3 key paste karein (300 OTP/day free!).
                </p>
              )}
            </div>
          </>
        )}

        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Credentials encrypted with AES-256-GCM before saving.</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#0B4619] hover:bg-[#083512] disabled:opacity-60 text-[#b7f528] font-extrabold text-sm px-6 py-3 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Sender Email Settings'}
          </button>
        </div>
      </form>

      {/* Test Email Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-slate-900">Send Test OTP Email</h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-3">
          Settings save karne ke baad test OTP bhej kar verify karein — yahan turant speed aur success dikh jayega.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter email to receive test OTP"
            className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 outline-none text-sm font-medium"
          />
          <button
            type="button"
            onClick={handleSendTest}
            disabled={testing || (!isConfigured && !envConfigured)}
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm px-5 h-11 rounded-xl transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {testing ? 'Sending Test...' : 'Send Test OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailSettings;
