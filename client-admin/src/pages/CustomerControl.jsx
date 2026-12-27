import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Palette,
  Sun,
  Layers,
  Eye,
  IndianRupee,
  Wrench,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  Clock,
  Plus,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Megaphone,
  Grid,
  ShoppingBag,
  Compass,
  Zap,
  Upload,
  Gift
} from 'lucide-react';
import {
  DEFAULT_SKY_SCHEDULE,
  SKY_SLOTS,
  SKY_VISUALS,
  ANNOUNCEMENT_COLORS,
  computeSkyRanges,
  getBannerPresentation
} from '../components/customer-control/bannerUtils';
import BannerCardEditor from '../components/customer-control/BannerCardEditor';
import BestsellerCardEditor from '../components/customer-control/BestsellerCardEditor';
import BottomNavControlSection from '../components/customer-control/BottomNavControlSection';
import LogoUploadSection from '../components/customer-control/LogoUploadSection';
import ReferralControlSection from '../components/customer-control/ReferralControlSection';

const STUDIO_TABS = [
  { id: 'identity', label: 'Logos & Identity', icon: Palette },
  { id: 'sky', label: 'Sky Header Theme', icon: Sun },
  { id: 'banners', label: 'Banners & Posters', icon: Layers },
  { id: 'bestsellers', label: 'Bestsellers & Deals', icon: Grid },
  { id: 'referral', label: 'Refer & Earn', icon: Gift },
  { id: 'navigation', label: 'Bottom Navigation', icon: Compass },
  { id: 'toggles', label: 'Offers & Toggles', icon: Eye },
  { id: 'pricing', label: 'Pricing & Delivery', icon: IndianRupee },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
];

const CustomerControl = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [activeSection, setActiveSection] = useState('banners');
  const [previewBannerIdx, setPreviewBannerIdx] = useState(0);
  const [expandedBannerId, setExpandedBannerId] = useState('banner-1');
  const [expandedBestsellerId, setExpandedBestsellerId] = useState(null);
  const [storeCategories, setStoreCategories] = useState([]);
  const [posterDims, setPosterDims] = useState({});
  const [feedback, setFeedback] = useState(null);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const [cfgRes, catsRes] = await Promise.all([
        api.get('/admin/customer-config'),
        api.get('/customer/categories').catch(() => ({ data: { categories: [] } })),
      ]);
      if (catsRes.data?.categories) {
        setStoreCategories(catsRes.data.categories);
      }
      if (cfgRes.data?.success && cfgRes.data?.config) {
        const cfg = cfgRes.data.config;
        setConfig(cfg);
        if (Array.isArray(cfg.promoBanners) && cfg.promoBanners[0]?.id) {
          setExpandedBannerId(cfg.promoBanners[0].id);
        }
        if (Array.isArray(cfg.bestsellersItems) && cfg.bestsellersItems[0]?.id) {
          setExpandedBestsellerId(cfg.bestsellersItems[0].id);
        }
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
        setPreviewBannerIdx(0);
        setExpandedBannerId(res.data.config?.promoBanners?.[0]?.id || 'banner-1');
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
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const bannersList =
    Array.isArray(config.promoBanners) && config.promoBanners.length > 0
      ? config.promoBanners
      : [
          {
            id: 'banner-1',
            active: true,
            bannerType: 'card',
            imageUrl: '',
            imageFit: 'cover',
            theme: config.bannerTheme || 'amber',
            customBgColor: '#fbbf24',
            customBgColorEnd: '#fcd34d',
            bgOpacity: 100,
            customTextColor: 'auto',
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
    const newId = `banner-${Date.now()}`;
    const created = {
      id: newId,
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
    setExpandedBannerId(newId);
    setPreviewBannerIdx(bannersList.length);
  };

  const addPosterBanner = () => {
    const nextNum = bannersList.length + 1;
    const newId = `poster-${Date.now()}`;
    const created = {
      id: newId,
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
    setExpandedBannerId(newId);
    setPreviewBannerIdx(bannersList.length);
  };

  const handlePosterUpload = (index, file, keepCardMode = false) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WebP, GIF).' });
      return;
    }
    const targetBannerType = keepCardMode ? 'card' : 'image';
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (file.type === 'image/gif') {
        updateBannerAt(index, { bannerType: targetBannerType, imageUrl: String(rawDataUrl || '') });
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
          updateBannerAt(index, { bannerType: targetBannerType, imageUrl: String(rawDataUrl || '') });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        updateBannerAt(index, {
          bannerType: targetBannerType,
          imageUrl: compressed,
          title: bannersList[index]?.title || file.name.replace(/\.[^/.]+$/, ''),
        });
      };
      img.onerror = () => {
        updateBannerAt(index, { bannerType: targetBannerType, imageUrl: String(rawDataUrl || '') });
      };
      img.src = String(rawDataUrl || '');
    };
    reader.readAsDataURL(file);
  };

  const applyMockupBannerDefaults = () => {
    const heroSlide1 = {
      id: 'banner-1',
      active: true,
      bannerType: 'card',
      imageUrl: '/hero-emerald-banner.jpg',
      imageFit: 'cover',
      theme: 'custom',
      customBgColor: '#063B1A',
      customBgColorEnd: '#18863C',
      bgOpacity: 100,
      customTextColor: 'light',
      badge: 'Daily Essentials',
      title: 'Fresh Groceries in 10–30 Minutes',
      subtitle: 'Dispatched from verified partner stores within 5 km of your location.',
      stat1Value: '10',
      stat1Label: 'Minutes avg',
      stat2Value: '0₹',
      stat2Label: 'Free delivery > ₹199',
      showStats: false,
      ctaText: 'Shop Now',
    };
    const heroSlide2 = {
      id: 'banner-2',
      active: true,
      bannerType: 'card',
      imageUrl: '/veggie-cream-banner.jpg',
      imageFit: 'cover',
      theme: 'custom',
      customBgColor: '#FDF4E7',
      customBgColorEnd: '#FDE9D1',
      bgOpacity: 100,
      customTextColor: 'dark',
      badge: 'Farm Fresh',
      title: 'Fresh Fruits & Vegetables',
      subtitle: 'Farm Fresh at Your Doorstep',
      stat1Value: '',
      stat1Label: '',
      stat2Value: '',
      stat2Label: '',
      showStats: false,
      ctaText: 'Shop Now',
    };
    setBanners([heroSlide1, heroSlide2]);
    setExpandedBannerId('banner-1');
    setPreviewBannerIdx(0);
    setConfig((prev) => ({
      ...prev,
      showFlashSaleBanner: true,
      flashSaleTitle: 'Flash Sale',
      flashSaleSubtitle: 'Limited Time Offers',
      flashSaleCtaText: 'Shop Now',
      flashSaleImageUrl: '/flash-sale-banner.jpg',
      showBigSavingsBanner: true,
      bigSavingsBadge: 'Daily Saver',
      bigSavingsTitle: 'Big Savings on Your Daily Needs',
      bigSavingsDiscountText: 'Up to 50% OFF',
      showTrustStrip: true,
      showBestDealsSection: true,
      bestDealsTitle: "Today's Best Deals",
      headerSkyMode: 'mint',
    }));
    setFeedback({
      type: 'success',
      text: 'Loaded BharatBasket Mockup banners & sections! Click "Save Changes" to publish live.',
    });
  };

  const handleFlashSaleUpload = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 1200;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > MAX_WIDTH) {
          h = Math.round((h * MAX_WIDTH) / w);
          w = MAX_WIDTH;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          updateField('flashSaleImageUrl', canvas.toDataURL('image/jpeg', 0.86));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const duplicateBanner = (index) => {
    const src = bannersList[index];
    if (!src) return;
    const newId = `banner-${Date.now()}`;
    const copy = {
      ...src,
      id: newId,
      title: `${src.title || 'Banner'} (Copy)`,
    };
    const next = [...bannersList];
    next.splice(index + 1, 0, copy);
    setBanners(next);
    setExpandedBannerId(newId);
  };

  const removeBanner = (index) => {
    if (bannersList.length <= 1) return;
    const next = bannersList.filter((_, i) => i !== index);
    setBanners(next);
    setPreviewBannerIdx(0);
    setExpandedBannerId(next[0]?.id || null);
  };

  const moveBanner = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= bannersList.length) return;
    const next = [...bannersList];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setBanners(next);
  };

  // Bestsellers Categories State & Helpers
  const bestsellersList = Array.isArray(config.bestsellersItems) ? config.bestsellersItems : [];

  const updateBestsellerAt = (index, patch) => {
    const next = bestsellersList.map((item, i) => (i === index ? { ...item, ...patch } : item));
    updateField('bestsellersItems', next);
  };

  const importCategoriesToBestsellers = () => {
    if (!Array.isArray(storeCategories) || storeCategories.length === 0) {
      setFeedback({ type: 'error', text: 'No store categories found to import.' });
      return;
    }
    const mapped = storeCategories.map((cat, idx) => ({
      id: `bs-cat-${cat.slug || idx}`,
      active: true,
      title: cat.name,
      moreText: '',
      categorySlug: cat.slug || 'all',
      images: [cat.image || '', '', '', ''],
    }));
    updateField('bestsellersItems', mapped);
    updateField('showBestsellersSection', true);
    if (mapped[0]?.id) setExpandedBestsellerId(mapped[0].id);
    setFeedback({
      type: 'success',
      text: `Imported ${mapped.length} categories into Bestsellers! Click "Save Changes" to publish.`,
    });
  };

  const addBestsellerCategory = () => {
    const newId = `bs-${Date.now()}`;
    const created = {
      id: newId,
      active: true,
      title: `New Card #${bestsellersList.length + 1}`,
      moreText: '',
      categorySlug: 'all',
      images: ['', '', '', ''],
    };
    updateField('bestsellersItems', [...bestsellersList, created]);
    setExpandedBestsellerId(newId);
  };

  const duplicateBestsellerCategory = (index) => {
    const src = bestsellersList[index];
    if (!src) return;
    const newId = `bs-${Date.now()}`;
    const copy = {
      ...src,
      id: newId,
      title: `${src.title} (Copy)`,
      images: [...(src.images || ['', '', '', ''])],
    };
    const next = [...bestsellersList];
    next.splice(index + 1, 0, copy);
    updateField('bestsellersItems', next);
    setExpandedBestsellerId(newId);
  };

  const removeBestsellerCategory = (index) => {
    const next = bestsellersList.filter((_, i) => i !== index);
    updateField('bestsellersItems', next);
    setExpandedBestsellerId(next[0]?.id || null);
  };

  const moveBestsellerCategory = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= bestsellersList.length) return;
    const next = [...bestsellersList];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateField('bestsellersItems', next);
  };

  const handleBestsellerSlotUpload = (catIndex, slotIdx, file) => {
    if (!file || !file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WebP).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 520;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const finalUrl = ctx
          ? (ctx.drawImage(img, 0, 0, width, height), canvas.toDataURL('image/jpeg', 0.85))
          : rawDataUrl;

        const targetItem = bestsellersList[catIndex];
        const nextImgs = [0, 1, 2, 3].map((i) => targetItem?.images?.[i] || '');
        nextImgs[slotIdx] = finalUrl;
        updateBestsellerAt(catIndex, { images: nextImgs });
      };
      img.onerror = () => {
        const targetItem = bestsellersList[catIndex];
        const nextImgs = [0, 1, 2, 3].map((i) => targetItem?.images?.[i] || '');
        nextImgs[slotIdx] = rawDataUrl;
        updateBestsellerAt(catIndex, { images: nextImgs });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const currentSchedule = { ...DEFAULT_SKY_SCHEDULE, ...(config.headerSkySchedule || {}) };
  const { rangeMap, activeKey } = computeSkyRanges(currentSchedule);
  const previewSkyKey =
    config.headerSkyMode && config.headerSkyMode !== 'auto' ? config.headerSkyMode : activeKey;
  const previewSkyVisual = SKY_VISUALS[previewSkyKey] || SKY_VISUALS.night;

  return (
    <form onSubmit={handleSave} className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Modern Studio Command Bar */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0B0F19] via-slate-900 to-slate-950 text-white p-5 sm:p-6 border border-white/10 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Real-Time Sync • Webapp + Android APK</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">
            Customer Storefront &amp; APK Studio
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Manage branding, sky themes, multi-banner posters, pricing, popups, and maintenance cleanly from organized tabs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting || saving}
            className="px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 border border-white/10 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving || resetting}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 text-xs font-black inline-flex items-center gap-2 shadow-lg shadow-amber-400/20 cursor-pointer disabled:opacity-60 transition-all"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Pushing Live...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save &amp; Push Live</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-xs sm:text-sm font-bold shadow-xs ${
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

      {/* Clean Horizontal Pill Sub-Navigation */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto flex items-center gap-1.5 no-scrollbar">
        {STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all inline-flex items-center gap-2 shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-amber-400 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'banners' && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    active ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {bannersList.length}
                </span>
              )}
              {tab.id === 'bestsellers' && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    active ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {bestsellersList.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: IDENTITY & COPY */}
      {activeSection === 'identity' && (
        <div className="space-y-5">
          {/* Mini Header + Heading Live Preview */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Brand Header &amp; Copy Preview
              </span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Instant Sync
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <img
                  src={config.logoUrl || '/logo.webp'}
                  alt="Logo"
                  className="w-8 h-8 rounded-xl object-contain border border-slate-200 bg-white"
                />
                <span className="text-base font-black text-slate-900">
                  {config.brandPrefix}
                  <span style={{ color: config.primaryAccent }}>{config.brandSuffix}</span>
                </span>
              </div>
              <div className="text-xs bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 font-medium truncate max-w-[240px]">
                🔍 {config.searchPlaceholder}
              </div>
            </div>
            <div className="px-2 pt-1">
              <div className="text-sm font-black text-slate-900">
                {String(config.productsSectionTitle || '').trim() || 'Bestsellers'}
              </div>
              {String(config.productsSectionSubtitle || '').trim() && (
                <div className="text-xs text-slate-500">{config.productsSectionSubtitle}</div>
              )}
            </div>
          </div>

          <LogoUploadSection
            config={config}
            updateField={updateField}
            onError={(msg) => setFeedback({ type: 'error', text: msg })}
          />

          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Brand Identity, Storefront Headings &amp; Footer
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
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Search Bar Placeholder</label>
                <input
                  type="text"
                  value={config.searchPlaceholder}
                  onChange={(e) => updateField('searchPlaceholder', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Products Section Heading</label>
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
                  Products Section Subtitle (Optional — leave empty to hide)
                </label>
                <input
                  type="text"
                  value={config.productsSectionSubtitle ?? ''}
                  onChange={(e) => updateField('productsSectionSubtitle', e.target.value)}
                  placeholder="Leave empty to keep Bestsellers clean"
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
        </div>
      )}

      {/* TAB 2: SKY HEADER THEME & 24H SCHEDULE */}
      {activeSection === 'sky' && (
        <div className="space-y-5">
          {/* Live Visual Sky Header Preview */}
          <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs bg-white">
            <div
              className={`px-5 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-500 ${previewSkyVisual.text}`}
              style={{ background: previewSkyVisual.gradient }}
            >
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-80 block">
                  Active Header Sky Preview
                </span>
                <h3 className="text-xl font-black mt-0.5">{previewSkyVisual.label}</h3>
                <p className="text-xs font-semibold opacity-85 mt-0.5">
                  Extends smoothly behind the logo, location, search bar &amp; transparent category icons.
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-black/25 backdrop-blur-xs text-white text-xs font-extrabold self-start sm:self-center">
                Mode: {(config.headerSkyMode || 'auto') === 'auto' ? `Auto (${activeKey})` : config.headerSkyMode}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
            <div>
              <label className="text-xs font-black text-slate-800 uppercase tracking-wider block mb-2.5">
                Header Theme Mode (Mockup Mint, Auto Clock, or Force Sky)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {[
                  { id: 'mint', label: '🌿 Mint (Mockup)' },
                  { id: 'auto', label: 'Auto (By Clock)' },
                  { id: 'morning', label: '🌅 Morning (Yellow)' },
                  { id: 'afternoon', label: '☀️ Afternoon (Orange)' },
                  { id: 'evening', label: '🌇 Evening (Peach)' },
                  { id: 'night', label: '🌙 Night (Gray)' },
                ].map((sky) => (
                  <button
                    key={sky.id}
                    type="button"
                    onClick={() => updateField('headerSkyMode', sky.id)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                      (config.headerSkyMode || 'mint') === sky.id
                        ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sky.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-700" />
                  <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                    24-Hour Auto-Switch Schedule
                  </span>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                    Now by clock: {activeKey}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => updateField('headerSkySchedule', { ...DEFAULT_SKY_SCHEDULE })}
                  className="text-xs font-bold text-slate-600 hover:text-slate-950 underline cursor-pointer"
                >
                  Reset Default Timings
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SKY_SLOTS.map((slot) => (
                  <div key={slot.key} className={`rounded-xl border p-3.5 space-y-2 ${slot.cardBg}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-slate-900">{slot.label}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${slot.dot}`} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Starts At
                      </label>
                      <input
                        type="time"
                        value={currentSchedule[slot.key] || DEFAULT_SKY_SCHEDULE[slot.key]}
                        onChange={(e) =>
                          updateField('headerSkySchedule', {
                            ...currentSchedule,
                            [slot.key]: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div className="text-[10px] font-bold text-slate-700">
                      Active: {rangeMap[slot.key]}
                    </div>
                  </div>
                ))}
              </div>

              {(config.headerSkyMode || 'auto') !== 'auto' && (
                <p className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 border border-amber-200 rounded-xl px-3.5 py-2">
                  Note: Manual override (<strong className="capitalize">{config.headerSkyMode}</strong>) is currently active. Switch to <strong>Auto (By Clock)</strong> above to run this 24-hour schedule live.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BANNERS & POSTERS STUDIO */}
      {activeSection === 'banners' && (
        <div className="space-y-5">
          {/* Live Carousel Preview */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Live Banner Carousel Preview
                </span>
                {activePreviewBanners.length > 1 && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    Slide {safePreviewIdx + 1} / {activePreviewBanners.length}
                  </span>
                )}
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={config.showBanner}
                  onChange={(e) => updateField('showBanner', e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Show Hero Banners on App</span>
              </label>
            </div>

            {config.showBanner && activePreviewBanners.length > 0 && previewBanner ? (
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
                        Upload a poster image below to preview it here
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
                    className={`relative overflow-hidden min-h-[168px] ${previewPresentation.textClass} p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}
                  >
                    {previewBanner.imageUrl && (
                      <>
                        <img
                          src={previewBanner.imageUrl}
                          alt={previewBanner.title || 'Hero Artwork'}
                          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none"
                        />
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background: previewPresentation.useDarkText
                              ? 'linear-gradient(90deg, rgba(253,244,231,0.96) 0%, rgba(253,244,231,0.82) 55%, rgba(253,244,231,0) 100%)'
                              : 'linear-gradient(90deg, rgba(6,59,26,0.94) 0%, rgba(6,59,26,0.72) 55%, rgba(6,59,26,0) 100%)',
                          }}
                        />
                      </>
                    )}
                    <div className="relative z-10 space-y-1.5 max-w-md">
                      {previewBanner.badge && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#84CC16] text-white text-[10px] font-extrabold uppercase inline-block">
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
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#06371B] text-[10px] font-black shadow-xs">
                          <span>{previewBanner.ctaText}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    {!previewBanner.imageUrl && previewBanner.showStats !== false && (
                      <div className="relative z-10 flex items-center gap-2.5 shrink-0">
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
                    <span>Auto-slides one by one every 4.5s on Customer App</span>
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
            ) : (
              <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                Hero banners are currently hidden or none are active.
              </div>
            )}
          </div>

          {/* Add Actions Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Banner &amp; Poster Slides ({bannersList.length})
              </h3>
              <p className="text-xs text-slate-500">
                Click any slide below to edit its content, upload a poster image, or change color &amp; opacity.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={applyMockupBannerDefaults}
                className="px-3.5 py-2 rounded-xl bg-[#E9F9EC] hover:bg-emerald-100 text-[#06371B] border border-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Load Mockup Banners</span>
              </button>
              <button
                type="button"
                onClick={addNewBanner}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Text Banner</span>
              </button>
              <button
                type="button"
                onClick={addPosterBanner}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Add Poster Image</span>
              </button>
            </div>
          </div>

          {/* Accordion Banner List */}
          <div className="space-y-3">
            {bannersList.map((banner, idx) => {
              const keyId = banner.id || `idx-${idx}`;
              return (
                <BannerCardEditor
                  key={keyId}
                  banner={banner}
                  index={idx}
                  totalCount={bannersList.length}
                  isExpanded={expandedBannerId === keyId}
                  onToggleExpand={() =>
                    setExpandedBannerId((prev) => (prev === keyId ? null : keyId))
                  }
                  onUpdate={(patch) => updateBannerAt(idx, patch)}
                  onMove={(dir) => moveBanner(idx, dir)}
                  onDuplicate={() => duplicateBanner(idx)}
                  onRemove={() => removeBanner(idx)}
                  onUploadPoster={(file, keepCardMode) => handlePosterUpload(idx, file, keepCardMode)}
                  posterDims={posterDims[keyId]}
                  onImageLoadDims={(w, h) =>
                    setPosterDims((prev) =>
                      prev[keyId]?.w === w && prev[keyId]?.h === h
                        ? prev
                        : { ...prev, [keyId]: { w, h } }
                    )
                  }
                />
              );
            })}
          </div>

          {/* Lower Promo Cards Studio: Flash Sale & Big Savings */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Promo Strip Banners (Flash Sale &amp; Big Savings)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize the two highlight banners shown below Today&apos;s Best Deals on Customer App.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Flash Sale Card Editor */}
              <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-black text-slate-900 uppercase">
                      Flash Sale Banner
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showFlashSaleBanner !== false}
                      onChange={(e) => updateField('showFlashSaleBanner', e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span>Show</span>
                  </label>
                </div>

                <div className="relative rounded-xl overflow-hidden h-28 bg-[#0F7B2D]">
                  <img
                    src={config.flashSaleImageUrl || '/flash-sale-banner.jpg'}
                    alt="Flash Sale Preview"
                    className="w-full h-full object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0F7B2D] via-[#0F7B2D]/70 to-transparent" />
                  <div className="absolute inset-0 p-3.5 flex flex-col justify-center items-start space-y-1 max-w-[65%]">
                    <div className="flex items-center gap-1 text-white font-black text-sm italic">
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                      <span>{config.flashSaleTitle || 'Flash Sale'}</span>
                    </div>
                    <p className="text-[11px] text-emerald-100 font-semibold">
                      {config.flashSaleSubtitle || 'Limited Time Offers'}
                    </p>
                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#06371B] text-[10px] font-black">
                      {config.flashSaleCtaText || 'Shop Now'} →
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={config.flashSaleTitle ?? 'Flash Sale'}
                    onChange={(e) => updateField('flashSaleTitle', e.target.value)}
                    placeholder="Title (Flash Sale)"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={config.flashSaleCtaText ?? 'Shop Now'}
                    onChange={(e) => updateField('flashSaleCtaText', e.target.value)}
                    placeholder="Button Text"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={config.flashSaleSubtitle ?? 'Limited Time Offers'}
                    onChange={(e) => updateField('flashSaleSubtitle', e.target.value)}
                    placeholder="Subtitle"
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Flash Graphic</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFlashSaleUpload(f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => updateField('flashSaleImageUrl', '/flash-sale-banner.jpg')}
                    className="text-[11px] font-bold text-slate-600 hover:underline cursor-pointer"
                  >
                    Use Default Bag
                  </button>
                </div>
              </div>

              {/* Big Savings Card Editor */}
              <div className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 uppercase">
                    Big Savings Banner
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showBigSavingsBanner !== false}
                      onChange={(e) => updateField('showBigSavingsBanner', e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span>Show</span>
                  </label>
                </div>

                <div className="rounded-xl h-28 bg-gradient-to-r from-[#FFF6D6] via-[#FFE58F] to-[#FBBF24] p-3.5 flex items-center justify-between">
                  <div className="space-y-1 max-w-[60%]">
                    <span className="px-2 py-0.5 rounded-full bg-[#B45309]/15 text-[#92400E] text-[9px] font-black uppercase">
                      {config.bigSavingsBadge || 'Daily Saver'}
                    </span>
                    <h4 className="text-sm font-black text-[#451A03] leading-tight">
                      {config.bigSavingsTitle || 'Big Savings on Your Daily Needs'}
                    </h4>
                  </div>
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white flex items-center justify-center text-center px-1 text-[10px] font-black -rotate-6 shadow border-2 border-white">
                    {config.bigSavingsDiscountText || 'Up to 50% OFF'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={config.bigSavingsBadge ?? 'Daily Saver'}
                    onChange={(e) => updateField('bigSavingsBadge', e.target.value)}
                    placeholder="Top Pill (Daily Saver)"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={config.bigSavingsDiscountText ?? 'Up to 50% OFF'}
                    onChange={(e) => updateField('bigSavingsDiscountText', e.target.value)}
                    placeholder="Discount Pill (Up to 50% OFF)"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={config.bigSavingsTitle ?? 'Big Savings on Your Daily Needs'}
                    onChange={(e) => updateField('bigSavingsTitle', e.target.value)}
                    placeholder="Headline"
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BESTSELLERS & TODAY'S BEST DEALS STUDIO */}
      {activeSection === 'bestsellers' && (
        <div className="space-y-5">
          {/* Today's Best Deals + Bestsellers Section Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Today's Best Deals Control */}
            <div className="bg-white rounded-2xl p-5 border border-[#06371B]/10 shadow-xs space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-[#0B2917]">
                    Today&apos;s Best Deals Strip
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Horizontal discounted products row with live countdown timer &amp; square + button.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField('showBestDealsSection', config.showBestDealsSection === false)
                  }
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 cursor-pointer ${
                    config.showBestDealsSection !== false
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {config.showBestDealsSection !== false ? 'ENABLED' : 'HIDDEN'}
                </button>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Deals Section Heading
                </label>
                <input
                  type="text"
                  value={config.bestDealsTitle ?? "Today's Best Deals"}
                  onChange={(e) => updateField('bestDealsTitle', e.target.value)}
                  placeholder="Today's Best Deals"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                />
              </div>
            </div>

            {/* Bestsellers Section Toggle & Heading */}
            <div className="bg-white rounded-2xl p-5 border border-[#06371B]/10 shadow-xs space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-[#0B2917]">
                    Bestsellers Showcase Grid
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Optional curated 4-column Mint-White cards matching the new BharatBasket UI.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField('showBestsellersSection', config.showBestsellersSection === false)
                  }
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 cursor-pointer ${
                    config.showBestsellersSection !== false
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {config.showBestsellersSection !== false ? 'ENABLED' : 'HIDDEN'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Heading</label>
                  <input
                    type="text"
                    value={config.productsSectionTitle ?? 'Bestsellers'}
                    onChange={(e) => updateField('productsSectionTitle', e.target.value)}
                    placeholder="Bestsellers"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Subtitle (Optional)</label>
                  <input
                    type="text"
                    value={config.productsSectionSubtitle ?? ''}
                    onChange={(e) => updateField('productsSectionSubtitle', e.target.value)}
                    placeholder="Optional subtitle"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live 4-Column Mint-White Storefront Preview */}
          <div className="bg-[#F8FAF7] rounded-2xl p-5 border border-[#06371B]/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#06371B]/70">
                Live Customer App Preview (4-Column Mint-White Cards)
              </span>
              <span
                className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                  config.showBestsellersSection !== false
                    ? 'bg-[#E9F9EC] text-[#16A34A] border border-[#16A34A]/20'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {config.showBestsellersSection !== false ? 'Visible Live' : 'Currently Hidden'}
              </span>
            </div>

            {config.showBestsellersSection !== false ? (
              <div className="space-y-2.5">
                <h4 className="text-base font-black text-[#0B2917]">
                  {String(config.productsSectionTitle || '').trim() || 'Bestsellers'}
                </h4>
                <div className="grid grid-cols-4 md:grid-cols-6 gap-2.5">
                  {bestsellersList
                    .filter((item) => item && item.active !== false)
                    .map((item, idx) => {
                      const cover = item.images?.[0] || item.images?.find(Boolean) || '';
                      return (
                        <div
                          key={item.id || idx}
                          className="bg-white rounded-2xl p-2 flex flex-col items-center text-center border border-[#06371B]/[0.07] shadow-[0_2px_8px_rgba(6,55,27,0.03)] relative"
                        >
                          <div className="w-full aspect-square rounded-xl bg-[#F4FBF5] overflow-hidden flex items-center justify-center mb-1.5 relative">
                            {cover ? (
                              <img src={cover} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <ShoppingBag className="w-5 h-5 text-[#16A34A]/50" />
                            )}
                            {String(item.moreText || '').trim() && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-[#16A34A] text-white text-[8.5px] font-black shadow-2xs">
                                {item.moreText === 'auto' ? 'Live' : item.moreText}
                              </span>
                            )}
                          </div>
                          <span className="text-[10.5px] font-bold text-[#0B2917] leading-tight line-clamp-2 min-h-[26px] flex items-center">
                            {item.title}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 bg-white rounded-xl">
                Bestsellers Showcase is hidden. Turn ON the toggle above to show curated cards on Customer App.
              </div>
            )}
          </div>

          {/* Add Category Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#0B2917]">
                Bestseller Cards ({bestsellersList.length})
              </h3>
              <p className="text-xs text-slate-500">
                Single crisp cover image per card — matches the new Customer App UI.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={importCategoriesToBestsellers}
                className="px-3.5 py-2 rounded-xl bg-[#E9F9EC] hover:bg-emerald-100 text-[#06371B] border border-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Sync From Categories</span>
              </button>
              <button
                type="button"
                onClick={addBestsellerCategory}
                className="px-4 py-2 rounded-xl bg-[#06371B] hover:bg-[#0A4D27] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Bestseller Card</span>
              </button>
            </div>
          </div>

          {/* Collapsible Bestseller Categories */}
          <div className="space-y-3">
            {bestsellersList.map((item, idx) => {
              const keyId = item.id || `bs-${idx}`;
              return (
                <BestsellerCardEditor
                  key={keyId}
                  item={item}
                  index={idx}
                  totalCount={bestsellersList.length}
                  categories={storeCategories}
                  isExpanded={expandedBestsellerId === keyId}
                  onToggleExpand={() =>
                    setExpandedBestsellerId((prev) => (prev === keyId ? null : keyId))
                  }
                  onUpdate={(patch) => updateBestsellerAt(idx, patch)}
                  onMove={(dir) => moveBestsellerCategory(idx, dir)}
                  onDuplicate={() => duplicateBestsellerCategory(idx)}
                  onRemove={() => removeBestsellerCategory(idx)}
                  onUploadSlotImage={(slotIdx, file) => handleBestsellerSlotUpload(idx, slotIdx, file)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: OFFERS & SECTION TOGGLES */}
      {activeSection === 'toggles' && (
        <div className="space-y-5">
          {/* Announcement Strip Card */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Top Announcement Strip</h3>
                  <p className="text-xs text-slate-500">Live offer bar displayed above the app header</p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={config.announcementEnabled}
                  onChange={(e) => updateField('announcementEnabled', e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>{config.announcementEnabled ? 'Enabled' : 'Disabled'}</span>
              </label>
            </div>

            {config.announcementEnabled && (
              <div
                className="px-4 py-2 rounded-xl text-center text-xs font-bold text-white"
                style={{ backgroundColor: config.announcementBg }}
              >
                {config.announcementText}
              </div>
            )}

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
                <div className="flex items-center gap-2 pt-0.5">
                  {ANNOUNCEMENT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateField('announcementBg', c.hex)}
                      title={c.label}
                      className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                        config.announcementBg === c.hex
                          ? 'border-slate-950 scale-110 shadow-xs'
                          : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* App Section Visibility Toggles */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                UI Sections &amp; Mobile Browser Controls
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Instantly turn Customer App modules and browser prompts on or off.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  key: 'showTrustStrip',
                  title: 'Show 4-Icon Trust Strip',
                  desc: 'Fast Delivery, Best Quality, Great Offers & Safe Payments.',
                },
                {
                  key: 'showBestDealsSection',
                  title: "Show Today's Best Deals",
                  desc: 'Countdown timer deals carousel below Shop by Category.',
                },
                {
                  key: 'showFlashSaleBanner',
                  title: 'Show Flash Sale Banner',
                  desc: 'Vibrant green Flash Sale banner with orange % bag.',
                },
                {
                  key: 'showBigSavingsBanner',
                  title: 'Show Big Savings Banner',
                  desc: 'Golden "Big Savings on Your Daily Needs" promotional banner.',
                },
                {
                  key: 'showCategoriesBar',
                  title: 'Show Shop by Category (4×2 Grid)',
                  desc: 'Visual category tile showcase below trust badges.',
                },
                {
                  key: 'showBestsellersSection',
                  title: 'Show Legacy Bestsellers Grid',
                  desc: 'Optional 4-image multi-category showcase cards.',
                },
                {
                  key: 'showStoreSelector',
                  title: 'Show Store Switcher',
                  desc: 'Lets customers switch between nearby 5km stores.',
                },
                {
                  key: 'showLoginButton',
                  title: 'Show Login / Profile Menu',
                  desc: 'Display Login & My Orders button in top-right.',
                },
                {
                  key: 'showBottomCartBar',
                  title: 'Show Floating Cart Pill',
                  desc: 'Green "View cart" floating bar at bottom center.',
                },
                {
                  key: 'showAndroidDownloadPopup',
                  title: 'Mobile Home Screen Shortcut Prompt',
                  desc: 'Show "Add to Home Screen" browser shortcut prompt on mobile browsers (no APK).',
                },
                {
                  key: 'enforceApkBrowserLock',
                  title: 'Legacy Browser Lock (Disabled on Customer Web)',
                  desc: 'Customer web now stays open on mobile browsers with Add-to-Home-Screen shortcut.',
                },
              ].map((item) => {
                const enabled = Boolean(config[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => updateField(item.key, !enabled)}
                    className={`flex items-center justify-between gap-4 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      enabled
                        ? 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/70'
                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <div>
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                        enabled ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PRICING & DELIVERY */}
      {activeSection === 'pricing' && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-black text-slate-900">Delivery Radius, Fees &amp; Order Rules</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enforced across Customer App UI and Server Checkout API in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1.5">
                Store Radius (km)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={config.deliveryRadiusKm}
                onChange={(e) => updateField('deliveryRadiusKm', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
              />
              <span className="text-[10px] text-slate-500 block mt-1.5">Default: 5 km</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1.5">
                Delivery Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.deliveryFee}
                onChange={(e) => updateField('deliveryFee', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
              />
              <span className="text-[10px] text-slate-500 block mt-1.5">Set 0 for free delivery</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1.5">
                Free Delivery Above (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.freeDeliveryThreshold}
                onChange={(e) => updateField('freeDeliveryThreshold', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
              />
              <span className="text-[10px] text-slate-500 block mt-1.5">Default: ₹199</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="text-xs font-extrabold text-slate-700 block mb-1.5">
                Minimum Order (₹)
              </label>
              <input
                type="number"
                min="0"
                value={config.minOrderAmount}
                onChange={(e) => updateField('minOrderAmount', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
              />
              <span className="text-[10px] text-slate-500 block mt-1.5">0 = No minimum limit</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Allowed Checkout Payment Methods
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  key: 'codEnabled',
                  title: 'Cash on Delivery (COD)',
                  desc: 'Pay cash/UPI at customer doorstep',
                },
                {
                  key: 'onlinePaymentEnabled',
                  title: 'UPI / Online Payment',
                  desc: 'Pay online directly at checkout',
                },
              ].map((pay) => {
                const active = Boolean(config[pay.key]);
                return (
                  <button
                    key={pay.key}
                    type="button"
                    onClick={() => updateField(pay.key, !active)}
                    className={`flex items-center justify-between p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                      active
                        ? 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{pay.title}</div>
                      <div className="text-[11px] text-slate-500">{pay.desc}</div>
                    </div>
                    <div
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                        active ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          active ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: REFER & EARN CONTROLLER */}
      {activeSection === 'referral' && (
        <ReferralControlSection config={config} updateField={updateField} />
      )}

      {/* TAB: BOTTOM NAVIGATION CONTROLLER */}
      {activeSection === 'navigation' && (
        <BottomNavControlSection config={config} updateField={updateField} />
      )}

      {/* TAB 6: MAINTENANCE MODE */}
      {activeSection === 'maintenance' && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-rose-50 border border-rose-200">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-rose-950">
                  Emergency Storefront Maintenance Mode
                </h3>
                <p className="text-xs text-rose-800/90 mt-0.5">
                  Locks Customer Webapp &amp; APK with a custom maintenance screen and blocks new orders.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateField('maintenanceMode', !config.maintenanceMode)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                config.maintenanceMode
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'bg-white text-slate-800 border border-rose-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  config.maintenanceMode ? 'bg-white animate-ping' : 'bg-emerald-500'
                }`}
              />
              <span>{config.maintenanceMode ? 'ACTIVE (LOCKED)' : 'OFF (STORE LIVE)'}</span>
            </button>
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
                rows={3}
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
