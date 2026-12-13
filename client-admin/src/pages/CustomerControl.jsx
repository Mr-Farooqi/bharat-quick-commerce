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
  Clock,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  ArrowRight,
  Image as ImageIcon,
  Upload,
  FileText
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
  { id: 'amber', label: 'Amber Gold', preview: 'from-amber-400 via-yellow-400 to-amber-300 text-slate-950', c1: '#fbbf24', c2: '#fcd34d', darkText: true },
  { id: 'emerald', label: 'Emerald Fresh', preview: 'from-emerald-500 via-emerald-600 to-teal-600 text-white', c1: '#059669', c2: '#14b8a6', darkText: false },
  { id: 'indigo', label: 'Royal Indigo', preview: 'from-indigo-600 via-violet-600 to-purple-600 text-white', c1: '#4f46e5', c2: '#9333ea', darkText: false },
  { id: 'rose', label: 'Berry Rose', preview: 'from-rose-500 via-pink-500 to-orange-400 text-white', c1: '#f43f5e', c2: '#fb923c', darkText: false },
  { id: 'dark', label: 'Midnight Pro', preview: 'from-slate-900 via-slate-800 to-slate-950 text-white', c1: '#0f172a', c2: '#1e293b', darkText: false },
];

const PALETTE_SWATCHES = [
  { hex: '#ef4444', end: '#f97316', name: 'Red Flame' },
  { hex: '#f97316', end: '#facc15', name: 'Sunset Orange' },
  { hex: '#f59e0b', end: '#fde047', name: 'Golden Yellow' },
  { hex: '#16a34a', end: '#4ade80', name: 'Fresh Green' },
  { hex: '#0c831f', end: '#15803d', name: 'Bharat Green' },
  { hex: '#0d9488', end: '#2dd4bf', name: 'Ocean Teal' },
  { hex: '#2563eb', end: '#38bdf8', name: 'Sky Blue' },
  { hex: '#7c3aed', end: '#ec4899', name: 'Vibrant Violet' },
  { hex: '#db2777', end: '#fb7185', name: 'Hot Pink' },
  { hex: '#1e293b', end: '#475569', name: 'Slate Charcoal' },
  { hex: '#000000', end: '#18181b', name: 'Jet Black' },
  { hex: '#ffffff', end: '#f1f5f9', name: 'Clean White' },
];

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 251, g: 191, b: 36 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function getBannerPresentation(banner) {
  const opacityPct = Math.min(100, Math.max(0, Number(banner?.bgOpacity ?? 100)));
  const alpha = opacityPct / 100;

  let c1;
  let c2;
  let presetDarkText = true;

  if (banner?.theme === 'custom') {
    c1 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColor || '') ? banner.customBgColor : '#7c3aed';
    c2 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColorEnd || '') ? banner.customBgColorEnd : c1;
  } else {
    const preset = BANNER_THEMES.find((t) => t.id === banner?.theme) || BANNER_THEMES[0];
    c1 = preset.c1;
    c2 = preset.c2;
    presetDarkText = preset.darkText;
  }

  const rgb1 = hexToRgb(c1);
  const rgb2 = hexToRgb(c2);
  const background = `linear-gradient(135deg, rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha}), rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${alpha}))`;

  let useDarkText;
  if (banner?.customTextColor === 'dark') {
    useDarkText = true;
  } else if (banner?.customTextColor === 'light') {
    useDarkText = false;
  } else if (banner?.theme !== 'custom' && opacityPct >= 65) {
    useDarkText = presetDarkText;
  } else {
    const midR = ((rgb1.r + rgb2.r) / 2) * alpha + 244 * (1 - alpha);
    const midG = ((rgb1.g + rgb2.g) / 2) * alpha + 246 * (1 - alpha);
    const midB = ((rgb1.b + rgb2.b) / 2) * alpha + 251 * (1 - alpha);
    const luminance = (0.299 * midR + 0.587 * midG + 0.114 * midB) / 255;
    useDarkText = luminance > 0.6;
  }

  return {
    style: { background },
    textClass: useDarkText ? 'text-slate-950' : 'text-white',
    subtitleClass: useDarkText ? 'text-slate-800/90' : 'text-white/90',
  };
}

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
  const [previewBannerIdx, setPreviewBannerIdx] = useState(0);
  const [posterDims, setPosterDims] = useState({});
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

  const bannersList =
    Array.isArray(config.promoBanners) && config.promoBanners.length > 0
      ? config.promoBanners
      : [
          {
            id: 'banner-1',
            active: true,
            theme: config.bannerTheme || 'amber',
            badge: config.bannerBadge || 'Superfast 5km Hyperlocal Delivery',
            title: config.bannerTitle || 'Fresh Daily Groceries & Milk in 10-15 Minutes!',
            subtitle:
              config.bannerSubtitle ||
              'Dispatched from verified partner stores within 5 km of your location.',
            stat1Value: config.deliveryAvgMins || '10',
            stat1Label: 'Minutes avg',
            stat2Value: '0₹',
            stat2Label: `Free delivery > ₹${config.freeDeliveryThreshold ?? 199}`,
            showStats: true,
            ctaText: '',
          },
        ];

  const activePreviewBanners = bannersList.filter((b) => b && b.active !== false);
  const safePreviewIdx =
    activePreviewBanners.length > 0 ? previewBannerIdx % activePreviewBanners.length : 0;
  const previewBanner = activePreviewBanners[safePreviewIdx] || bannersList[0];
  const previewPresentation = getBannerPresentation(previewBanner);

  const setBanners = (nextBanners) => {
    const first = nextBanners[0];
    setConfig((prev) => ({
      ...prev,
      promoBanners: nextBanners,
      ...(first
        ? {
            bannerTheme: ['amber', 'emerald', 'indigo', 'rose', 'dark'].includes(first.theme)
              ? first.theme
              : 'amber',
            bannerBadge: first.badge,
            bannerTitle: first.title,
            bannerSubtitle: first.subtitle,
            deliveryAvgMins: first.stat1Value || prev.deliveryAvgMins,
          }
        : {}),
    }));
  };

  const updateBannerAt = (index, patch) => {
    const next = bannersList.map((b, i) => (i === index ? { ...b, ...patch } : b));
    setBanners(next);
  };

  const addNewBanner = () => {
    const themeOrder = ['emerald', 'indigo', 'rose', 'dark', 'amber'];
    const nextTheme = themeOrder[(bannersList.length - 1) % themeOrder.length];
    const nextNum = bannersList.length + 1;
    const created = {
      id: `banner-${Date.now()}`,
      active: true,
      bannerType: 'card',
      imageUrl: '',
      imageFit: 'cover',
      theme: nextTheme,
      customBgColor: '#7c3aed',
      customBgColorEnd: '#ec4899',
      bgOpacity: 100,
      customTextColor: 'auto',
      badge: `Special Offer #${nextNum}`,
      title: 'Flat ₹50 Off on Fresh Fruits & Vegetables!',
      subtitle: 'Limited time festive savings delivered straight to your doorstep in minutes.',
      stat1Value: '₹50',
      stat1Label: 'Instant Off',
      stat2Value: '100%',
      stat2Label: 'Farm Fresh Quality',
      showStats: true,
      ctaText: 'ORDER NOW',
    };
    setBanners([...bannersList, created]);
    setPreviewBannerIdx(bannersList.length);
  };

  const addPosterBanner = () => {
    const nextNum = bannersList.length + 1;
    const created = {
      id: `poster-${Date.now()}`,
      active: true,
      bannerType: 'image',
      imageUrl: '',
      imageFit: 'cover',
      theme: 'amber',
      customBgColor: '#fbbf24',
      customBgColorEnd: '#fcd34d',
      bgOpacity: 100,
      customTextColor: 'auto',
      badge: '',
      title: `Ad Poster #${nextNum}`,
      subtitle: '',
      stat1Value: '',
      stat1Label: '',
      stat2Value: '',
      stat2Label: '',
      showStats: false,
      ctaText: '',
    };
    setBanners([...bannersList, created]);
    setPreviewBannerIdx(bannersList.length);
  };

  const handlePosterUpload = (index, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WebP, GIF).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (file.type === 'image/gif') {
        updateBannerAt(index, { bannerType: 'image', imageUrl: String(rawDataUrl || '') });
        return;
      }
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 1400;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          updateBannerAt(index, { bannerType: 'image', imageUrl: String(rawDataUrl || '') });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        updateBannerAt(index, {
          bannerType: 'image',
          imageUrl: compressed,
          title: bannersList[index]?.title || file.name.replace(/\.[^/.]+$/, ''),
        });
      };
      img.onerror = () => {
        updateBannerAt(index, { bannerType: 'image', imageUrl: String(rawDataUrl || '') });
      };
      img.src = String(rawDataUrl || '');
    };
    reader.readAsDataURL(file);
  };

  const duplicateBanner = (index) => {
    const src = bannersList[index];
    if (!src) return;
    const copy = {
      ...src,
      id: `banner-${Date.now()}`,
      title: `${src.title} (Copy)`,
    };
    const next = [...bannersList];
    next.splice(index + 1, 0, copy);
    setBanners(next);
  };

  const removeBanner = (index) => {
    if (bannersList.length <= 1) return;
    const next = bannersList.filter((_, i) => i !== index);
    setBanners(next);
    setPreviewBannerIdx(0);
  };

  const moveBanner = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= bannersList.length) return;
    const next = [...bannersList];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setBanners(next);
  };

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

            {config.showBanner && activePreviewBanners.length > 0 && previewBanner && (
              <div className="space-y-2">
                <div
                  className={`relative rounded-2xl overflow-hidden ${
                    (previewBanner.bgOpacity ?? 100) === 0 && previewBanner.bannerType !== 'image'
                      ? 'shadow-none border border-dashed border-slate-300'
                      : 'shadow-xs'
                  }`}
                >
                  {previewBanner.bannerType === 'image' ? (
                    <div
                      style={previewPresentation.style}
                      className="relative flex items-center justify-center overflow-hidden min-h-[160px]"
                    >
                      {previewBanner.imageUrl ? (
                        <img
                          src={previewBanner.imageUrl}
                          alt={previewBanner.title || 'Offer Poster'}
                          className={`w-full h-44 sm:h-52 block ${
                            previewBanner.imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                          }`}
                        />
                      ) : (
                        <div className="py-10 text-center text-xs font-bold opacity-75">
                          No poster image uploaded yet for this slide
                        </div>
                      )}
                      {previewBanner.ctaText && (
                        <span className="absolute bottom-3 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 text-slate-950 text-[10px] font-black uppercase shadow">
                          <span>{previewBanner.ctaText}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  ) : (
                    <div
                      style={previewPresentation.style}
                      className={`${previewPresentation.textClass} p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}
                    >
                    <div className="space-y-1.5 max-w-lg">
                      {previewBanner.badge && (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-950/90 text-yellow-300 text-[10px] font-extrabold uppercase inline-block">
                          {previewBanner.badge}
                        </span>
                      )}
                      {previewBanner.title && (
                        <h4 className="text-lg font-black leading-tight">{previewBanner.title}</h4>
                      )}
                      {previewBanner.subtitle && (
                        <p className={`text-xs font-medium ${previewPresentation.subtitleClass}`}>
                          {previewBanner.subtitle}
                        </p>
                      )}
                      {previewBanner.ctaText && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 text-slate-950 text-[10px] font-black uppercase">
                          <span>{previewBanner.ctaText}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    {previewBanner.showStats !== false && (
                      <div className="flex items-center gap-2.5 shrink-0">
                        {(previewBanner.stat1Value || previewBanner.stat1Label) && (
                          <div className="px-3.5 py-2 rounded-xl bg-white/90 text-slate-900 text-center">
                            <div className="text-lg font-black">{previewBanner.stat1Value}</div>
                            <div className="text-[9px] font-bold uppercase">{previewBanner.stat1Label}</div>
                          </div>
                        )}
                        {(previewBanner.stat2Value || previewBanner.stat2Label) && (
                          <div className="px-3.5 py-2 rounded-xl bg-white/90 text-emerald-700 text-center">
                            <div className="text-lg font-black">{previewBanner.stat2Value}</div>
                            <div className="text-[9px] font-bold uppercase text-slate-600">
                              {previewBanner.stat2Label}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    </div>
                  )}

                  {activePreviewBanners.length > 1 && (
                    <div className="bg-slate-900/5 px-3 py-1.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>
                        Carousel Preview: Banner {safePreviewIdx + 1} of {activePreviewBanners.length} (auto-slides every 4.5s)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewBannerIdx(
                              (safePreviewIdx - 1 + activePreviewBanners.length) % activePreviewBanners.length
                            )
                          }
                          className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewBannerIdx((safePreviewIdx + 1) % activePreviewBanners.length)
                          }
                          className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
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
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Products Section Heading
                </label>
                <input
                  type="text"
                  value={config.productsSectionTitle ?? 'Bestsellers'}
                  onChange={(e) => updateField('productsSectionTitle', e.target.value)}
                  placeholder="Bestsellers"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Products Section Subtitle (Optional — leave empty to keep clean)
                </label>
                <input
                  type="text"
                  value={config.productsSectionSubtitle ?? ''}
                  onChange={(e) => updateField('productsSectionSubtitle', e.target.value)}
                  placeholder="Leave empty for only Bestsellers heading"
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

            <div className="pt-2 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Multi-Banner Carousel Builder ({bannersList.length}{' '}
                      {bannersList.length === 1 ? 'Banner' : 'Banners'})
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Edit every banner field freely. Add 2 or more active banners to display them one-by-one in a slider on the Customer App &amp; Webapp.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={addNewBanner}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-yellow-400 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Text Banner</span>
                  </button>
                  <button
                    type="button"
                    onClick={addPosterBanner}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Add Poster Image</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {bannersList.map((banner, idx) => {
                  const bTheme = BANNER_THEMES.find((t) => t.id === banner.theme) || BANNER_THEMES[0];
                  return (
                    <div
                      key={banner.id || idx}
                      className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all ${
                        banner.active !== false
                          ? 'bg-slate-50/70 border-slate-200'
                          : 'bg-slate-100/60 border-dashed border-slate-300 opacity-80'
                      }`}
                    >
                      {/* Banner Card Toolbar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-7 rounded-full shrink-0 border border-slate-300/60"
                            style={getBannerPresentation(banner).style}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-900">
                                Banner #{idx + 1}
                              </span>
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                  banner.active !== false
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {banner.active !== false ? 'Active' : 'Hidden'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate max-w-[260px] sm:max-w-md">
                              {banner.title || '(No headline)'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={banner.active !== false}
                              onChange={(e) => updateBannerAt(idx, { active: e.target.checked })}
                              className="w-3.5 h-3.5 accent-emerald-600"
                            />
                            <span>Show</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => moveBanner(idx, -1)}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => moveBanner(idx, 1)}
                            disabled={idx === bannersList.length - 1}
                            title="Move Down"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => duplicateBanner(idx)}
                            title="Duplicate Banner"
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Clone</span>
                          </button>

                          {bannersList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeBanner(idx)}
                              title="Delete Banner"
                              className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Banner Type Switcher: Text Offer Card vs Image Poster */}
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 pl-1">
                          Banner Style
                        </span>
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                          <button
                            type="button"
                            onClick={() => updateBannerAt(idx, { bannerType: 'card' })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                              (banner.bannerType || 'card') === 'card'
                                ? 'bg-slate-900 text-yellow-400 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Editable Offer Card</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBannerAt(idx, { bannerType: 'image' })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                              banner.bannerType === 'image'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Image Poster / Ad</span>
                          </button>
                        </div>
                      </div>

                      {banner.bannerType === 'image' ? (
                        <div className="space-y-4 bg-white rounded-2xl border border-slate-200 p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h5 className="text-xs font-black text-slate-900">
                                Upload Advertisement Poster / Offer Image
                              </h5>
                              <p className="text-[11px] text-slate-500">
                                Auto-compressed for fast loading on Customer APK &amp; Webapp.
                              </p>
                            </div>
                            <label className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer shrink-0">
                              <Upload className="w-4 h-4" />
                              <span>{banner.imageUrl ? 'Replace Image' : 'Upload Poster Image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handlePosterUpload(idx, f);
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                          </div>

                          {/* Exact Recommended Banner Width & Height Guide */}
                          <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 text-[11px] text-emerald-950 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-black uppercase tracking-wide text-emerald-900">
                                📐 Proper Fit Banner Size Guide
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold">
                                Best: 1200 × 450 px (8:3 Ratio)
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 text-[11px]">
                              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                                <span className="text-[10px] font-bold text-slate-500 block uppercase">Recommended Width</span>
                                <span className="font-black text-slate-900">1200 px</span> <span className="text-slate-500">(Min 800 px)</span>
                              </div>
                              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                                <span className="text-[10px] font-bold text-slate-500 block uppercase">Recommended Height / Length</span>
                                <span className="font-black text-slate-900">400 – 450 px</span> <span className="text-slate-500">(3:1 / 8:3)</span>
                              </div>
                              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                                <span className="text-[10px] font-bold text-slate-500 block uppercase">Text Safe Zone</span>
                                <span className="font-black text-slate-900">Center 900 × 360 px</span>
                              </div>
                            </div>
                            <p className="text-[10px] font-semibold text-emerald-900/85 leading-relaxed">
                              Tip: Wide horizontal banner (<strong>1200 × 450 px</strong>) Mobile APK aur Desktop dono par full proper fit dikhega. Agar aap square ya tall poster upload karein, toh neeche <strong>Full Poster (No Crop)</strong> select karein.
                            </p>
                          </div>

                          {banner.imageUrl && (() => {
                            const dimKey = banner.id || idx;
                            const dims = posterDims[dimKey];
                            return (
                              <div
                                className="relative rounded-2xl overflow-hidden border border-slate-200"
                                style={getBannerPresentation(banner).style}
                              >
                                <img
                                  src={banner.imageUrl}
                                  alt={banner.title || `Poster ${idx + 1}`}
                                  onLoad={(e) => {
                                    const w = e.currentTarget.naturalWidth;
                                    const h = e.currentTarget.naturalHeight;
                                    if (w && h) {
                                      setPosterDims((prev) =>
                                        prev[dimKey]?.w === w && prev[dimKey]?.h === h
                                          ? prev
                                          : { ...prev, [dimKey]: { w, h } }
                                      );
                                    }
                                  }}
                                  className={`w-full h-44 sm:h-52 block ${
                                    banner.imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                                  }`}
                                />
                                {dims && (
                                  <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[10px] font-extrabold backdrop-blur-xs">
                                    Uploaded Size: {dims.w} × {dims.h} px
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => updateBannerAt(idx, { imageUrl: '' })}
                                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Remove Image
                                </button>
                              </div>
                            );
                          })()}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="sm:col-span-2">
                              <label className="text-xs font-bold text-slate-700 block mb-1">
                                Or Paste Direct Image URL (Optional if uploaded above)
                              </label>
                              <input
                                type="text"
                                value={
                                  banner.imageUrl?.startsWith('data:image/')
                                    ? ''
                                    : banner.imageUrl || ''
                                }
                                onChange={(e) => updateBannerAt(idx, { imageUrl: e.target.value })}
                                placeholder={
                                  banner.imageUrl?.startsWith('data:image/')
                                    ? 'Uploaded image stored (paste https://... URL here to switch)'
                                    : 'https://example.com/offer-poster.jpg'
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <div>
                              <label className="text-xs font-bold text-slate-700 block mb-1">
                                Poster Name / Alt Label
                              </label>
                              <input
                                type="text"
                                value={banner.title || ''}
                                onChange={(e) => updateBannerAt(idx, { title: e.target.value })}
                                placeholder="e.g. Weekend Mega Fruit Sale"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <div>
                              <label className="text-xs font-bold text-slate-700 block mb-1">
                                Image Fit Mode
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateBannerAt(idx, { imageFit: 'cover' })}
                                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                                    (banner.imageFit || 'cover') === 'cover'
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  Fill Box (Cover)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBannerAt(idx, { imageFit: 'contain' })}
                                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                                    banner.imageFit === 'contain'
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  Full Poster (No Crop)
                                </button>
                              </div>
                            </div>

                            <div className="sm:col-span-2">
                              <label className="text-xs font-bold text-slate-700 block mb-1">
                                Optional Corner Tag / Coupon Pill (leave empty for pure image)
                              </label>
                              <input
                                type="text"
                                value={banner.ctaText || ''}
                                onChange={(e) => updateBannerAt(idx, { ctaText: e.target.value })}
                                placeholder="e.g. FLAT 30% OFF • SHOP NOW"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                      {/* Banner Color Theme + Custom Color Palette & Opacity */}
                      <div className="space-y-3 bg-white rounded-2xl border border-slate-200 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-black text-slate-800 uppercase tracking-wide">
                            Banner Color &amp; Opacity
                          </label>
                          <span className="text-[11px] font-extrabold text-slate-600">
                            Opacity: {banner.bgOpacity ?? 100}%
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                          {BANNER_THEMES.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => updateBannerAt(idx, { theme: t.id })}
                              className={`p-2 rounded-xl border bg-white text-center text-[11px] font-extrabold transition-all cursor-pointer ${
                                banner.theme === t.id
                                  ? 'ring-2 ring-slate-900 border-slate-900 shadow-sm'
                                  : 'border-slate-200 opacity-85 hover:opacity-100'
                              }`}
                            >
                              <div className={`h-4 w-full rounded-md bg-gradient-to-r ${t.preview} mb-1`} />
                              <span>{t.label}</span>
                            </button>
                          ))}

                          <button
                            type="button"
                            onClick={() =>
                              updateBannerAt(idx, {
                                theme: 'custom',
                                customBgColor: banner.customBgColor || '#7c3aed',
                                customBgColorEnd: banner.customBgColorEnd || '#ec4899',
                              })
                            }
                            className={`p-2 rounded-xl border bg-white text-center text-[11px] font-extrabold transition-all cursor-pointer ${
                              banner.theme === 'custom'
                                ? 'ring-2 ring-slate-900 border-slate-900 shadow-sm'
                                : 'border-slate-200 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <div
                              className="h-4 w-full rounded-md mb-1 border border-slate-200"
                              style={{
                                background: `linear-gradient(135deg, ${banner.customBgColor || '#7c3aed'}, ${
                                  banner.customBgColorEnd || '#ec4899'
                                })`,
                              }}
                            />
                            <span>🎨 Custom Palette</span>
                          </button>
                        </div>

                        {/* Opacity Slider (works for ALL presets & custom colors) */}
                        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
                          <label className="text-[11px] font-bold text-slate-700 shrink-0 min-w-[130px]">
                            Background Opacity: <span className="text-slate-950 font-black">{banner.bgOpacity ?? 100}%</span>
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="1"
                            value={banner.bgOpacity ?? 100}
                            onChange={(e) => updateBannerAt(idx, { bgOpacity: Number(e.target.value) })}
                            className="flex-1 accent-slate-900 cursor-pointer"
                          />
                        </div>

                        {/* Custom Color Palette Picker & Text Contrast */}
                        {banner.theme === 'custom' && (
                          <div className="pt-3 border-t border-slate-100 space-y-3">
                            <div>
                              <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                                Quick Color Swatches (1-click apply):
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {PALETTE_SWATCHES.map((sw) => (
                                  <button
                                    key={sw.name}
                                    type="button"
                                    title={sw.name}
                                    onClick={() =>
                                      updateBannerAt(idx, {
                                        theme: 'custom',
                                        customBgColor: sw.hex,
                                        customBgColorEnd: sw.end,
                                      })
                                    }
                                    className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                                      banner.customBgColor?.toLowerCase() === sw.hex.toLowerCase()
                                        ? 'border-slate-950 scale-110 shadow-sm'
                                        : 'border-slate-200'
                                    }`}
                                    style={{
                                      background: `linear-gradient(135deg, ${sw.hex}, ${sw.end})`,
                                    }}
                                  />
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                  Primary Color
                                </label>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={banner.customBgColor || '#7c3aed'}
                                    onChange={(e) =>
                                      updateBannerAt(idx, {
                                        theme: 'custom',
                                        customBgColor: e.target.value,
                                      })
                                    }
                                    className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                                  />
                                  <input
                                    type="text"
                                    value={banner.customBgColor || '#7c3aed'}
                                    onChange={(e) =>
                                      updateBannerAt(idx, {
                                        theme: 'custom',
                                        customBgColor: e.target.value,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold uppercase"
                                  />
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-[11px] font-bold text-slate-700">
                                    Gradient End Color
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBannerAt(idx, {
                                        customBgColorEnd: banner.customBgColor || '#7c3aed',
                                      })
                                    }
                                    className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                                  >
                                    Make Solid
                                  </button>
                                </div>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={banner.customBgColorEnd || '#ec4899'}
                                    onChange={(e) =>
                                      updateBannerAt(idx, {
                                        theme: 'custom',
                                        customBgColorEnd: e.target.value,
                                      })
                                    }
                                    className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                                  />
                                  <input
                                    type="text"
                                    value={banner.customBgColorEnd || '#ec4899'}
                                    onChange={(e) =>
                                      updateBannerAt(idx, {
                                        theme: 'custom',
                                        customBgColorEnd: e.target.value,
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold uppercase"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                  Banner Text Color
                                </label>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {[
                                    { id: 'auto', label: 'Auto' },
                                    { id: 'dark', label: 'Dark' },
                                    { id: 'light', label: 'White' },
                                  ].map((tc) => (
                                    <button
                                      key={tc.id}
                                      type="button"
                                      onClick={() => updateBannerAt(idx, { customTextColor: tc.id })}
                                      className={`py-2 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                        (banner.customTextColor || 'auto') === tc.id
                                          ? 'bg-slate-900 text-yellow-400 border-slate-900'
                                          : 'bg-slate-50 text-slate-700 border-slate-200'
                                      }`}
                                    >
                                      {tc.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Text Content Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">
                            Top Badge Pill
                          </label>
                          <input
                            type="text"
                            value={banner.badge || ''}
                            onChange={(e) => updateBannerAt(idx, { badge: e.target.value })}
                            placeholder="e.g. Superfast 5km Hyperlocal Delivery"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-slate-700 block mb-1">
                            Optional Action Tag / Coupon Pill
                          </label>
                          <input
                            type="text"
                            value={banner.ctaText || ''}
                            onChange={(e) => updateBannerAt(idx, { ctaText: e.target.value })}
                            placeholder="e.g. USE CODE: ADIL50 (leave empty to hide)"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-xs font-bold text-slate-700 block mb-1">
                            Main Headline
                          </label>
                          <input
                            type="text"
                            value={banner.title || ''}
                            onChange={(e) => updateBannerAt(idx, { title: e.target.value })}
                            placeholder="Main banner headline..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="text-xs font-bold text-slate-700 block mb-1">
                            Subtitle Description
                          </label>
                          <input
                            type="text"
                            value={banner.subtitle || ''}
                            onChange={(e) => updateBannerAt(idx, { subtitle: e.target.value })}
                            placeholder="Banner description..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                          />
                        </div>
                      </div>

                      {/* Stat Boxes Section */}
                      <div className="rounded-xl bg-white border border-slate-200/90 p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                            Right-Side Stat Cards (Box 1 &amp; Box 2)
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={banner.showStats !== false}
                              onChange={(e) => updateBannerAt(idx, { showStats: e.target.checked })}
                              className="w-4 h-4 accent-emerald-600"
                            />
                            <span>Show Stat Boxes</span>
                          </label>
                        </div>

                        {banner.showStats !== false && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                Box 1 Big Value
                              </label>
                              <input
                                type="text"
                                value={banner.stat1Value || ''}
                                onChange={(e) => updateBannerAt(idx, { stat1Value: e.target.value })}
                                placeholder="e.g. 10"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                Box 1 Label
                              </label>
                              <input
                                type="text"
                                value={banner.stat1Label || ''}
                                onChange={(e) => updateBannerAt(idx, { stat1Label: e.target.value })}
                                placeholder="e.g. Minutes avg"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                Box 2 Big Value
                              </label>
                              <input
                                type="text"
                                value={banner.stat2Value || ''}
                                onChange={(e) => updateBannerAt(idx, { stat2Value: e.target.value })}
                                placeholder="e.g. 0₹"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-black text-emerald-700"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                                Box 2 Label
                              </label>
                              <input
                                type="text"
                                value={banner.stat2Label || ''}
                                onChange={(e) => updateBannerAt(idx, { stat2Label: e.target.value })}
                                placeholder="e.g. Free delivery > ₹199"
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                        </>
                      )}
                    </div>
                  );
                })}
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
