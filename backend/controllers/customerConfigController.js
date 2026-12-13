const CustomerAppConfig = require('../models/CustomerAppConfig');

const DEFAULT_BANNER = {
  id: 'banner-1',
  active: true,
  bannerType: 'card',
  imageUrl: '',
  imageFit: 'cover',
  theme: 'amber',
  customBgColor: '#fbbf24',
  customBgColorEnd: '#fcd34d',
  bgOpacity: 100,
  customTextColor: 'auto',
  badge: 'Superfast 5km Hyperlocal Delivery',
  title: 'Fresh Daily Groceries & Milk in 10-15 Minutes!',
  subtitle: 'Dispatched from verified partner stores within 5 km of your location.',
  stat1Value: '10',
  stat1Label: 'Minutes avg',
  stat2Value: '0₹',
  stat2Label: 'Free delivery > ₹199',
  showStats: true,
  ctaText: '',
};

const VALID_THEMES = ['amber', 'emerald', 'indigo', 'rose', 'dark', 'custom'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const DEFAULT_CONFIG = {
  configKey: 'main',
  brandPrefix: 'Bharat',
  brandSuffix: 'Basket',
  logoUrl: '/logo.webp',
  searchPlaceholder: 'Search "milk", "lays", "onions"...',
  productsSectionTitle: 'Bestsellers',
  productsSectionSubtitle: '',
  footerTagline: 'BharatBasket - 10-Minute Quick Commerce',
  footerCopyright: '© 2027 BharatBasket • Adil. All rights reserved.',
  announcementEnabled: false,
  announcementText: '🎉 Free delivery on orders above ₹199 • Fresh groceries in 10-15 mins!',
  announcementBg: '#064e3b',
  showBanner: true,
  bannerTheme: 'amber',
  bannerBadge: 'Superfast 5km Hyperlocal Delivery',
  bannerTitle: 'Fresh Daily Groceries & Milk in 10-15 Minutes!',
  bannerSubtitle: 'Dispatched from verified partner stores within 5 km of your location.',
  deliveryAvgMins: '10',
  promoBanners: [DEFAULT_BANNER],
  pageBackground: '#F4F6FB',
  primaryAccent: '#0c831f',
  headerSkyMode: 'auto',
  headerSkySchedule: {
    morningStart: '05:00',
    afternoonStart: '12:00',
    eveningStart: '17:00',
    nightStart: '20:00',
  },
  showCategoriesBar: true,
  showStoreSelector: true,
  showLoginButton: true,
  showBottomCartBar: true,
  deliveryRadiusKm: 5,
  deliveryFee: 15,
  freeDeliveryThreshold: 199,
  minOrderAmount: 0,
  codEnabled: true,
  onlinePaymentEnabled: true,
  showAndroidDownloadPopup: true,
  enforceApkBrowserLock: true,
  maintenanceMode: false,
  maintenanceTitle: 'Quick Maintenance Break',
  maintenanceMessage:
    'We are upgrading BharatBasket to serve you faster. Please check back in a few minutes!',
  updatedBy: 'Super Admin',
};

async function getOrCreateCustomerConfig() {
  let config = await CustomerAppConfig.findOne({ configKey: 'main' });
  if (!config) {
    config = await CustomerAppConfig.create(DEFAULT_CONFIG);
  } else if (!Array.isArray(config.promoBanners) || config.promoBanners.length === 0) {
    config.promoBanners = [
      {
        ...DEFAULT_BANNER,
        theme: VALID_THEMES.includes(config.bannerTheme) ? config.bannerTheme : 'amber',
        badge: config.bannerBadge || DEFAULT_BANNER.badge,
        title: config.bannerTitle || DEFAULT_BANNER.title,
        subtitle: config.bannerSubtitle || DEFAULT_BANNER.subtitle,
        stat1Value: config.deliveryAvgMins || DEFAULT_BANNER.stat1Value,
        stat2Label: `Free delivery > ₹${config.freeDeliveryThreshold ?? 199}`,
      },
    ];
    await config.save();
  }
  return config;
}

exports.getOrCreateCustomerConfig = getOrCreateCustomerConfig;
exports.DEFAULT_CUSTOMER_CONFIG = DEFAULT_CONFIG;

// @desc    Public endpoint to get live Customer App & Webapp config
// @route   GET /api/customer/config
// @access  Public
exports.getPublicCustomerConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateCustomerConfig();
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, config });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin endpoint to get Customer App config
// @route   GET /api/admin/customer-config
// @access  Private (Admin only)
exports.getAdminCustomerConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateCustomerConfig();
    res.json({ success: true, config });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin endpoint to update ANY Customer App / Webapp config & broadcast live
// @route   PUT /api/admin/customer-config
// @access  Private (Admin only)
exports.updateCustomerConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateCustomerConfig();
    const allowedFields = Object.keys(DEFAULT_CONFIG).filter((k) => k !== 'configKey' && k !== 'updatedBy');

    const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'headerSkySchedule' && typeof req.body[field] === 'object' && req.body[field] !== null) {
          const prev = config.headerSkySchedule || DEFAULT_CONFIG.headerSkySchedule;
          const nextSched = {};
          for (const key of ['morningStart', 'afternoonStart', 'eveningStart', 'nightStart']) {
            const val = String(req.body[field][key] || '').trim();
            nextSched[key] = TIME_RE.test(val)
              ? val
              : (TIME_RE.test(prev[key]) ? prev[key] : DEFAULT_CONFIG.headerSkySchedule[key]);
          }
          config.headerSkySchedule = nextSched;
        } else if (field === 'promoBanners' && Array.isArray(req.body[field])) {
          const sanitized = req.body[field]
            .filter((b) => b && typeof b === 'object')
            .slice(0, 15)
            .map((b, idx) => ({
              id: String(b.id || `banner-${idx + 1}`).trim() || `banner-${idx + 1}`,
              active: b.active !== false,
              bannerType: b.bannerType === 'image' ? 'image' : 'card',
              imageUrl: String(b.imageUrl ?? '').trim(),
              imageFit: b.imageFit === 'contain' ? 'contain' : 'cover',
              theme: VALID_THEMES.includes(b.theme) ? b.theme : 'amber',
              customBgColor: HEX_COLOR_RE.test(String(b.customBgColor || ''))
                ? String(b.customBgColor)
                : '#7c3aed',
              customBgColorEnd: HEX_COLOR_RE.test(String(b.customBgColorEnd || ''))
                ? String(b.customBgColorEnd)
                : HEX_COLOR_RE.test(String(b.customBgColor || ''))
                ? String(b.customBgColor)
                : '#ec4899',
              bgOpacity: Math.min(100, Math.max(0, Number(b.bgOpacity ?? 100) || 0)),
              customTextColor: ['auto', 'dark', 'light'].includes(b.customTextColor)
                ? b.customTextColor
                : 'auto',
              badge: String(b.badge ?? ''),
              title: String(b.title ?? ''),
              subtitle: String(b.subtitle ?? ''),
              stat1Value: String(b.stat1Value ?? ''),
              stat1Label: String(b.stat1Label ?? ''),
              stat2Value: String(b.stat2Value ?? ''),
              stat2Label: String(b.stat2Label ?? ''),
              showStats: b.showStats !== false,
              ctaText: String(b.ctaText ?? ''),
            }));
          config.promoBanners = sanitized.length > 0 ? sanitized : [DEFAULT_BANNER];
          // Keep legacy single-banner fields aligned with Banner #1
          const first = config.promoBanners[0];
          if (first) {
            config.bannerTheme = ['amber', 'emerald', 'indigo', 'rose', 'dark'].includes(first.theme)
              ? first.theme
              : 'amber';
            config.bannerBadge = first.badge;
            config.bannerTitle = first.title;
            config.bannerSubtitle = first.subtitle;
            config.deliveryAvgMins = first.stat1Value || config.deliveryAvgMins;
          }
        } else {
          config[field] = req.body[field];
        }
      }
    }

    // Ensure at least one payment method stays active
    if (!config.codEnabled && !config.onlinePaymentEnabled) {
      config.codEnabled = true;
    }

    config.updatedBy = req.user?.name || req.user?.email || 'Super Admin';
    await config.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('customerConfigUpdated', config.toObject());
    }

    res.json({
      success: true,
      config,
      message: 'Customer App & Webapp settings updated live across all devices!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Customer App config back to defaults & broadcast live
// @route   POST /api/admin/customer-config/reset
// @access  Private (Admin only)
exports.resetCustomerConfig = async (req, res, next) => {
  try {
    await CustomerAppConfig.deleteOne({ configKey: 'main' });
    const config = await CustomerAppConfig.create({
      ...DEFAULT_CONFIG,
      updatedBy: req.user?.name || req.user?.email || 'Super Admin',
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('customerConfigUpdated', config.toObject());
    }

    res.json({
      success: true,
      config,
      message: 'Customer App & Webapp settings reset to defaults!',
    });
  } catch (error) {
    next(error);
  }
};
