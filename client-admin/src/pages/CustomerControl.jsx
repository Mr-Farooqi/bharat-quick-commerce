import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Sliders,
  Palette,
  Megaphone,
  IndianRupee,
  Eye,
  Wrench,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Smartphone,
  ShieldAlert,
  Clock
} from 'lucide-react';

const DEFAULT_SKY_SCHEDULE = {
  morningStart: '05:00',
  afternoonStart: '12:00',
  eveningStart: '17:00',
  nightStart: '20:00',
};

const SKY_SLOTS = [
  { key: 'morningStart', themeKey: 'morning', label: '🌅 Morning (Yellow)', dot: 'bg-yellow-400', cardBg: 'bg-yellow-50/70 border-yellow-200' },
  { key: 'afternoonStart', themeKey: 'afternoon', label: '☀️ Afternoon (Orange)', dot: 'bg-orange-600', cardBg: 'bg-orange-50/70 border-orange-200' },
  { key: 'eveningStart', themeKey: 'evening', label: '🌇 Evening (Light Orange)', dot: 'bg-orange-300', cardBg: 'bg-amber-50/60 border-orange-200/80' },
  { key: 'nightStart', themeKey: 'night', label: '🌙 Night (Gray)', dot: 'bg-slate-700', cardBg: 'bg-slate-100/80 border-slate-300' },
];

function timeToMinutes(hhmm) {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

function format12Hour(totalMins) {
  const minsInDay = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(minsInDay / 60);
  const mm = String(minsInDay % 60).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${period}`;
}

function computeSkyRanges(schedule) {
  const merged = { ...DEFAULT_SKY_SCHEDULE, ...(schedule || {}) };
  const sorted = SKY_SLOTS.map((slot) => ({
    ...slot,
    startMins: timeToMinutes(merged[slot.key]),
  })).sort((a, b) => a.startMins - b.startMins);

  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  let activeKey = sorted[sorted.length - 1].themeKey;
  for (const s of sorted) {
    if (nowMins >= s.startMins) activeKey = s.themeKey;
  }

  const rangeMap = {};
  for (let i = 0; i < sorted.length; i += 1) {
    const curr = sorted[i];
    const next = sorted[(i + 1) % sorted.length];
    const endMins = next.startMins - 1;
    rangeMap[curr.key] = `${format12Hour(curr.startMins)} – ${format12Hour(endMins)}`;
  }

  return { rangeMap, activeKey };
}

const BANNER_THEMES = [
  { id: 'amber', label: 'Amber Gold', preview: 'from-amber-400 via-yellow-400 to-amber-300 text-slate-950' },
  { id: 'emerald', label: 'Emerald Fresh', preview: 'from-emerald-500 via-emerald-600 to-teal-600 text-white' },
  { id: 'indigo', label: 'Royal Indigo', preview: 'from-indigo-600 via-violet-600 to-purple-600 text-white' },
  { id: 'rose', label: 'Berry Rose', preview: 'from-rose-500 via-pink-500 to-orange-400 text-white' },
  { id: 'dark', label: 'Midnight Pro', preview: 'from-slate-900 via-slate-800 to-slate-950 text-white' },
];

const ANNOUNCEMENT_COLORS = [
  { hex: '#064e3b', label: 'Emerald Dark' },
  { hex: '#0f172a', label: 'Slate Midnight' },
  { hex: '#b45309', label: 'Warm Amber' },
  { hex: '#be123c', label: 'Crimson Alert' },
  { hex: '#4338ca', label: 'Indigo' },
];

const CustomerControl = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [activeSection, setActiveSection] = useState('branding'); // branding | pricing | toggles | maintenance
  const [feedback, setFeedback] = useState(null);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/customer-config');
      if (res.data?.success && res.data?.config) {
        setConfig(res.data.config);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load Customer App configuration.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const updateField = (key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await api.put('/admin/customer-config', config);
      if (res.data?.success) {
        setConfig(res.data.config);
        setFeedback({
          type: 'success',
          text: res.data.message || 'Customer App & Webapp updated live across all devices!',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all Customer App & Webapp settings back to default values?')) return;
    setResetting(true);
    setFeedback(null);

    try {
      const res = await api.post('/admin/customer-config/reset');
      if (res.data?.success) {
        setConfig(res.data.config);
        setFeedback({
          type: 'success',
          text: 'All Customer App & Webapp settings restored to defaults and synced live!',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to reset configuration.',
      });
    } finally {
      setResetting(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="p-10 flex justify-center">
        <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs = [
    { id: 'branding', label: 'Branding & Banner', icon: Palette },
    { id: 'pricing', label: 'Pricing, Radius & Pay', icon: IndianRupee },
    { id: 'toggles', label: 'App Controls & Popups', icon: Eye },
    { id: 'maintenance', label: 'Maintenance Mode', icon: Wrench },
  ];

  const selectedTheme = BANNER_THEMES.find((t) => t.id === config.bannerTheme) || BANNER_THEMES[0];

  return (
    <form onSubmit={handleSave} className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Top Action Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Real-Time Remote Control (Webapp + Android APK)</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">
            Customer Storefront & APK Full Control Center
          </h2>
          <p className="text-xs text-slate-300">
            Changes saved here immediately go live on both <strong className="text-yellow-400">bharat-customer.vercel.app</strong> and every installed <strong className="text-emerald-400">Customer APK</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting || saving}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving || resetting}
            className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg shadow-yellow-400/20 cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Pushing Live...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save & Push Live Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Message */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-xs sm:text-sm font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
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

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`flex-1 min-w-[140px] py-2.5 px-3.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-yellow-400 shadow-md'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BRANDING, ANNOUNCEMENT & BANNER */}
      {activeSection === 'branding' && (
        <div className="space-y-6">
          {/* Live Banner & Header Preview */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Live Storefront Preview
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Instant Sync
              </span>
            </div>

            {config.announcementEnabled && (
              <div
                className="px-4 py-2 rounded-xl text-center text-xs font-bold text-white"
                style={{ backgroundColor: config.announcementBg }}
              >
                {config.announcementText}
              </div>
            )}

            <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2">
                <img
                  src={config.logoUrl || '/logo.webp'}
                  alt="Logo"
                  className="w-8 h-8 rounded-xl object-contain border border-slate-100"
                />
                <span className="text-base font-black text-slate-900">
                  {config.brandPrefix}
                  <span style={{ color: config.primaryAccent }}>{config.brandSuffix}</span>
                </span>
              </div>
              <div className="text-[11px] bg-slate-100 px-3 py-1 rounded-lg text-slate-500 font-medium truncate max-w-[200px]">
                {config.searchPlaceholder}
              </div>
            </div>

            {config.showBanner && (
              <div className={`rounded-2xl bg-gradient-to-r ${selectedTheme.preview} p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-950/90 text-yellow-300 text-[10px] font-extrabold uppercase">
                    {config.bannerBadge}
                  </span>
                  <h4 className="text-lg font-black leading-tight">{config.bannerTitle}</h4>
                  <p className="text-xs opacity-90 font-medium">{config.bannerSubtitle}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="px-3.5 py-2 rounded-xl bg-white/90 text-slate-900 text-center">
                    <div className="text-lg font-black">{config.deliveryAvgMins}</div>
                    <div className="text-[9px] font-bold uppercase">Mins avg</div>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-white/90 text-emerald-700 text-center">
                    <div className="text-lg font-black">0₹</div>
                    <div className="text-[9px] font-bold uppercase text-slate-600">
                      Free &gt; ₹{config.freeDeliveryThreshold}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Identity Fields */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              Brand Identity & Footer
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Brand First Word</label>
                <input
                  type="text"
                  value={config.brandPrefix}
                  onChange={(e) => updateField('brandPrefix', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Brand Accent Word</label>
                <input
                  type="text"
                  value={config.brandSuffix}
                  onChange={(e) => updateField('brandSuffix', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Primary Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.primaryAccent}
                    onChange={(e) => updateField('primaryAccent', e.target.value)}
                    className="w-11 h-10 rounded-xl border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={config.primaryAccent}
                    onChange={(e) => updateField('primaryAccent', e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Logo URL</label>
                <input
                  type="text"
                  value={config.logoUrl}
                  onChange={(e) => updateField('logoUrl', e.target.value)}
                  placeholder="/logo.webp or https://..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Search Placeholder</label>
                <input
                  type="text"
                  value={config.searchPlaceholder}
                  onChange={(e) => updateField('searchPlaceholder', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Footer Tagline</label>
                <input
                  type="text"
                  value={config.footerTagline}
                  onChange={(e) => updateField('footerTagline', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Footer Copyright Text</label>
                <input
                  type="text"
                  value={config.footerCopyright}
                  onChange={(e) => updateField('footerCopyright', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Live Announcement Strip */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Top Live Offer / Announcement Bar
                </h3>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={config.announcementEnabled}
                  onChange={(e) => updateField('announcementEnabled', e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>{config.announcementEnabled ? 'Enabled (Visible)' : 'Disabled'}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Announcement Message</label>
                <input
                  type="text"
                  value={config.announcementText}
                  onChange={(e) => updateField('announcementText', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Strip Background</label>
                <div className="flex items-center gap-2">
                  {ANNOUNCEMENT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateField('announcementBg', c.hex)}
                      title={c.label}
                      className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                        config.announcementBg === c.hex ? 'border-slate-900 scale-110' : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Hero Promo Banner Editor */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                Hero Promotional Banner
              </h3>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={config.showBanner}
                  onChange={(e) => updateField('showBanner', e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Show Banner</span>
              </label>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 block">
                Header Sky Time Theme (Auto-changes Morning / Afternoon / Evening / Night)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: 'auto', label: 'Auto (By Clock)' },
                  { id: 'morning', label: '🌅 Morning (Yellow)' },
                  { id: 'afternoon', label: '☀️ Afternoon (Orange)' },
                  { id: 'evening', label: '🌇 Evening (Light Orange)' },
                  { id: 'night', label: '🌙 Night (Gray)' },
                ].map((sky) => (
                  <button
                    key={sky.id}
                    type="button"
                    onClick={() => updateField('headerSkyMode', sky.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                      (config.headerSkyMode || 'auto') === sky.id
                        ? 'bg-slate-900 text-yellow-400 border-slate-900 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sky.label}
                  </button>
                ))}
              </div>

              {(() => {
                const currentSchedule = { ...DEFAULT_SKY_SCHEDULE, ...(config.headerSkySchedule || {}) };
                const { rangeMap, activeKey } = computeSkyRanges(currentSchedule);
                const updateSkyTime = (key, value) => {
                  updateField('headerSkySchedule', {
                    ...currentSchedule,
                    [key]: value,
                  });
                };

                return (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-700" />
                        <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                          Auto-Switch Sky Timings (24-Hour Schedule)
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                          Now by clock: {activeKey}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateField('headerSkySchedule', { ...DEFAULT_SKY_SCHEDULE })}
                        className="text-[11px] font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                      >
                        Reset Default Timings
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {SKY_SLOTS.map((slot) => (
                        <div key={slot.key} className={`rounded-xl border p-3 space-y-1.5 ${slot.cardBg}`}>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">{slot.label}</span>
                            <span className={`w-2.5 h-2.5 rounded-full ${slot.dot}`} />
                          </div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase">
                            Starts At
                          </label>
                          <input
                            type="time"
                            value={currentSchedule[slot.key] || DEFAULT_SKY_SCHEDULE[slot.key]}
                            onChange={(e) => updateSkyTime(slot.key, e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                          />
                          <div className="text-[10px] font-bold text-slate-700 pt-0.5">
                            Active: {rangeMap[slot.key]}
                          </div>
                        </div>
                      ))}
                    </div>

                    {(config.headerSkyMode || 'auto') !== 'auto' && (
                      <p className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 border border-amber-200 rounded-xl px-3 py-1.5">
                        Note: Manual theme override (<strong className="capitalize">{config.headerSkyMode}</strong>) is selected above. Select <strong>Auto (By Clock)</strong> so customers see themes switch automatically using these timings.
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">Banner Theme</label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {BANNER_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateField('bannerTheme', t.id)}
                    className={`p-2.5 rounded-xl border text-center text-xs font-extrabold transition-all cursor-pointer ${
                      config.bannerTheme === t.id
                        ? 'ring-2 ring-slate-900 border-slate-900 shadow-md'
                        : 'border-slate-200 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className={`h-5 w-full rounded-lg bg-gradient-to-r ${t.preview} mb-1.5`} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Banner Top Badge</label>
                <input
                  type="text"
                  value={config.bannerBadge}
                  onChange={(e) => updateField('bannerBadge', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Avg Delivery Time Stat (Mins)</label>
                <input
                  type="text"
                  value={config.deliveryAvgMins}
                  onChange={(e) => updateField('deliveryAvgMins', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Main Headline</label>
                <input
                  type="text"
                  value={config.bannerTitle}
                  onChange={(e) => updateField('bannerTitle', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Subtitle Description</label>
                <input
                  type="text"
                  value={config.bannerSubtitle}
                  onChange={(e) => updateField('bannerSubtitle', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRICING, DELIVERY RADIUS & PAYMENT */}
      {activeSection === 'pricing' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              Delivery Radius, Fees & Order Rules
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              These rules are enforced both on Customer App UI and Server Checkout API in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Shop Discovery Radius (km)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={config.deliveryRadiusKm}
                onChange={(e) => updateField('deliveryRadiusKm', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900"
              />
              <span className="text-[10px] text-slate-500 block mt-1">Default: 5 km</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Delivery Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.deliveryFee}
                onChange={(e) => updateField('deliveryFee', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900"
              />
              <span className="text-[10px] text-slate-500 block mt-1">Set 0 for free delivery always</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Free Delivery Above (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.freeDeliveryThreshold}
                onChange={(e) => updateField('freeDeliveryThreshold', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900"
              />
              <span className="text-[10px] text-slate-500 block mt-1">Default: ₹199</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1">
                Minimum Order Value (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.minOrderAmount}
                onChange={(e) => updateField('minOrderAmount', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900"
              />
              <span className="text-[10px] text-slate-500 block mt-1">0 = No minimum limit</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Allowed Payment Options in Checkout
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <div>
                  <div className="text-sm font-extrabold text-slate-900">Cash on Delivery (COD)</div>
                  <div className="text-[11px] text-slate-500">Allow customers to pay cash/UPI at doorstep</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.codEnabled}
                  onChange={(e) => updateField('codEnabled', e.target.checked)}
                  className="w-5 h-5 accent-emerald-600"
                />
              </label>

              <label className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <div>
                  <div className="text-sm font-extrabold text-slate-900">UPI / Online Payment</div>
                  <div className="text-[11px] text-slate-500">Allow customers to pay online during checkout</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.onlinePaymentEnabled}
                  onChange={(e) => updateField('onlinePaymentEnabled', e.target.checked)}
                  className="w-5 h-5 accent-emerald-600"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VISIBILITY & MOBILE POPUP CONTROLS */}
      {activeSection === 'toggles' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
            UI Sections & Mobile Browser Behavior
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              {
                key: 'showCategoriesBar',
                title: 'Show Categories Bar',
                desc: 'Top horizontal category filter pills below the header.',
              },
              {
                key: 'showStoreSelector',
                title: 'Show Store Switcher in Header',
                desc: 'Lets customers switch between nearby shops in top header.',
              },
              {
                key: 'showLoginButton',
                title: 'Show Login / Account Button',
                desc: 'Display Login/Profile menu in top-right header.',
              },
              {
                key: 'showBottomCartBar',
                title: 'Show Floating Bottom Cart Pill',
                desc: 'Blinkit-style green "View cart" floating bar at bottom center.',
              },
              {
                key: 'showAndroidDownloadPopup',
                title: 'Show APK Download Popup on Android Browsers',
                desc: 'Show "Download App Now" popup on every visit/refresh on Android phones & tablets.',
              },
              {
                key: 'enforceApkBrowserLock',
                title: 'Block Mobile Browser When APK Is Installed',
                desc: 'Redirect & lock phone browser to "Open BharatBasket App" once APK is detected.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(config[item.key])}
                  onChange={(e) => updateField(item.key, e.target.checked)}
                  className="w-5 h-5 accent-emerald-600 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MAINTENANCE MODE */}
      {activeSection === 'maintenance' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-rose-50 border border-rose-200">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-black text-rose-950">
                  Emergency Storefront Maintenance Mode
                </h3>
                <p className="text-xs text-rose-800 mt-0.5">
                  Turning this ON immediately locks both Customer Webapp and Customer APK with a custom maintenance screen and blocks new orders.
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white border border-rose-300 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={Boolean(config.maintenanceMode)}
                onChange={(e) => updateField('maintenanceMode', e.target.checked)}
                className="w-5 h-5 accent-rose-600"
              />
              <span className="text-xs font-black text-rose-900">
                {config.maintenanceMode ? 'ACTIVE (LOCKED)' : 'OFF (LIVE)'}
              </span>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Maintenance Screen Title</label>
              <input
                type="text"
                value={config.maintenanceTitle}
                onChange={(e) => updateField('maintenanceTitle', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Maintenance Message</label>
              <textarea
                rows="3"
                value={config.maintenanceMessage}
                onChange={(e) => updateField('maintenanceMessage', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default CustomerControl;
