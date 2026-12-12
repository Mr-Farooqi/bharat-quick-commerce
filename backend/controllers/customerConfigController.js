const CustomerAppConfig = require('../models/CustomerAppConfig');

const DEFAULT_CONFIG = {
  configKey: 'main',
  brandPrefix: 'Bharat',
  brandSuffix: 'Basket',
  logoUrl: '/logo.webp',
  searchPlaceholder: 'Search "milk", "lays", "onions"...',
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
