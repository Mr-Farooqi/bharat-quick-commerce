import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Mail,
  KeyRound,
  ShieldCheck,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  Server,
  Info
} from 'lucide-react';

const EmailSettings = () => {
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [provider, setProvider] = useState('gmail');
  const [senderName, setSenderName] = useState('BharatBasket');
  const [senderEmail, setSenderEmail] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [testEmail, setTestEmail] = useState('');

  const loadSettings = async () => {
    try {
      const res = await api.get('/admin/email-settings');
      const s = res.data?.settings || null;
      setSavedSettings(s);
      if (s) {
        setProvider(s.provider || 'gmail');
        setSenderName(s.senderName || 'BharatBasket');
        setSenderEmail(s.senderEmail || '');
        setSmtpHost(s.smtpHost || '');
        setSmtpPort(s.smtpPort || 587);
        setSmtpSecure(Boolean(s.smtpSecure));
        if (!testEmail && s.senderEmail) setTestEmail(s.senderEmail);
      }
    } catch (err) {
      setFeedback({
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

  const isReplacingEmail =
    Boolean(savedSettings?.senderEmail) &&
    senderEmail.trim().toLowerCase() !== savedSettings.senderEmail.toLowerCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await api.put('/admin/email-settings', {
        provider,
        senderName,
        senderEmail: senderEmail.trim(),
        appPassword,
        smtpHost,
        smtpPort: Number(smtpPort || 587),
        smtpSecure,
      });
      if (res.data?.success) {
        setSavedSettings(res.data.settings);
        setAppPassword('');
        setShowPassword(false);
        if (res.data.settings?.senderEmail && !testEmail) {
          setTestEmail(res.data.settings.senderEmail);
        }
        setFeedback({ type: 'success', text: res.data.message });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save email settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setTesting(true);
    try {
      const res = await api.post('/admin/email-settings/test', {
        testEmail: testEmail.trim(),
      });
      setFeedback({
        type: 'success',
        text: res.data?.message || 'Test email delivered successfully!',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Test email failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
      {feedback && (
        <div
          className={`p-3.5 sm:p-4 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-bold shadow-2xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Active Persistent Email Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              savedSettings?.senderEmail
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Mail className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Active OTP Sender Email
              </span>
              {savedSettings?.senderEmail ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  Active &amp; Locked
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                  Not Configured Yet
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 truncate mt-0.5">
              {savedSettings?.senderEmail || 'No sender email configured yet'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {savedSettings?.senderEmail
                ? `Provider: ${savedSettings.provider?.toUpperCase()} • Saved Secret: ${savedSettings.secretHint} • Stays saved until you replace it with another email.`
                : 'Set your Gmail & App Password below so Customer OTPs send automatically.'}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-extrabold shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>AES-256 Encrypted</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Configure / Replace Email Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div>
            <h3 className="text-base font-black text-slate-900">
              {savedSettings?.senderEmail ? 'Change / Update OTP Sender Email' : 'Configure OTP Sender Email'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Aapka saved email kabhi remove nahi hoga jab tak aap khud yahan naya email set na karein.
            </p>
          </div>

          {/* Provider Selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">
              Email Provider
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'gmail', label: 'Gmail SMTP' },
                { id: 'smtp', label: 'Custom SMTP' },
                { id: 'resend', label: 'Resend API' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProvider(p.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    provider === p.id
                      ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">
              Sender Display Name
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="BharatBasket"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-amber-400"
            />
          </div>

          {/* Sender Email */}
          <div>
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">
              Sender Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="yourstore@gmail.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-amber-400"
              />
            </div>
            {isReplacingEmail && (
              <p className="text-[11px] font-bold text-amber-700 mt-1">
                Naya email set karne par purana email replace ho jayega — naye email ka App Password enter karein.
              </p>
            )}
          </div>

          {/* Password / App Password / API Key */}
          <div>
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-1">
              {provider === 'resend'
                ? 'Resend API Key'
                : provider === 'smtp'
                  ? 'SMTP Password'
                  : 'Gmail 16-Digit App Password'}{' '}
              {(!savedSettings?.hasPassword || isReplacingEmail) && '*'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required={!savedSettings?.hasPassword || isReplacingEmail}
                value={appPassword}
                onChange={(e) => setAppPassword(e.target.value)}
                placeholder={
                  savedSettings?.hasPassword && !isReplacingEmail
                    ? 'Leave blank to keep existing saved password'
                    : provider === 'resend'
                      ? 're_xxxxxxxxxxxxxxxxx'
                      : 'xxxx xxxx xxxx xxxx'
                }
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Custom SMTP fields */}
          {provider === 'smtp' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1">
                  SMTP Host *
                </label>
                <div className="relative">
                  <Server className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    placeholder="smtp.hostinger.com"
                    className="w-full pl-8.5 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1">
                  SMTP Port
                </label>
                <input
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  placeholder="587"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? 'Saving Permanently...'
                : isReplacingEmail
                  ? 'Replace with New Email & Password'
                  : 'Save Email & Password'}
            </span>
          </button>
        </form>

        {/* Right: Test Email + Gmail App Password Guide */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleSendTest}
            className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">Send Test OTP Email</h4>
                <p className="text-[11px] text-slate-500">Check whether OTP emails deliver cleanly</p>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-1">
                Recipient Test Email
              </label>
              <input
                type="email"
                required
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter any email to test..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={testing || !savedSettings?.senderEmail}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testing ? 'Sending Test Email...' : 'Send Test Email'}</span>
            </button>
          </form>

          <div className="bg-amber-50/70 rounded-3xl border border-amber-200/80 p-5 space-y-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-black text-sm">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Gmail App Password Kaise Banayein?</span>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] font-medium text-amber-900/90 leading-relaxed">
              <li>Apne Google Account me <strong>2-Step Verification</strong> ON karein.</li>
              <li>Google Account → Security → <strong>App passwords</strong> par jayein.</li>
              <li>App name me <strong>BharatBasket</strong> likh kar <strong>Create</strong> karein.</li>
              <li>Jo <strong>16-digit password</strong> milega, wahi yahan paste karke Save karein (normal Gmail password use na karein).</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailSettings;
