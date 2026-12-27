const CustomerAppConfig = require('../models/CustomerAppConfig');

const DEFAULT_BANNER = {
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

const DEFAULT_VEGGIE_BANNER = {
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

const DEFAULT_HERO_BANNERS = [DEFAULT_BANNER, DEFAULT_VEGGIE_BANNER];

const DEFAULT_BESTSELLERS = [
  {
    id: 'bs-chips',
    active: true,
    title: 'Chips & Namkeen',
    moreText: 'auto',
    categorySlug: 'snacks-munchies',
    images: [
      'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1621447504864-d8686e12698c?auto=format&fit=crop&w=300&q=80',
    ],
  },
  {
    id: 'bs-sweets',
    active: true,
    title: 'Sweets & Chocolates',
    moreText: 'auto',
    categorySlug: 'snacks-munchies',
    images: [
      'https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=300&q=80',
    ],
  },
  {
    id: 'bs-drinks',
    active: true,
    title: 'Drinks & Juices',
    moreText: 'auto',
    categorySlug: 'cold-drinks-juices',
    images: [
      'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=300&q=80',
    ],
  },
  {
    id: 'bs-bakery',
    active: true,
    title: 'Bakery & Biscuits',
    moreText: 'auto',
    categorySlug: 'dairy-bread-eggs',
    images: [
      'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=300&q=80',
    ],
  },
  {
    id: 'bs-veggies',
    active: true,
    title: 'Vegetables & Fruits',
    moreText: 'auto',
    categorySlug: 'vegetables-fruits',
    images: [
      'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=300&q=80',
    ],
  },
  {
    id: 'bs-icecream',
    active: true,
    title: 'Ice Creams & More',
    moreText: 'auto',
    categorySlug: 'dairy-bread-eggs',
    images: [
      'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=300&q=80',
      'https://images.unsplash.com/photo-1576506295286-5cda18df43e7?auto=format&fit=crop&w=300&q=80',
    ],
  },
];

const VALID_THEMES = ['amber', 'emerald', 'indigo', 'rose', 'dark', 'custom'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_NAV_IDS = ['home', 'categories', 'deals', 'orders', 'profile'];
const LEGACY_NAV_IDS = new Set(['specialStore', 'support']);
const VALID_NAV_STATUSES = ['active', 'coming_soon', 'maintenance'];

const DEFAULT_BOTTOM_NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'categories',
    label: 'Categories',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'deals',
    label: 'Deals',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'orders',
    label: 'Orders',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'profile',
    label: 'Profile',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
];

function normalizeBottomNavItems(rawItems) {
  const byId = new Map();
  if (Array.isArray(rawItems)) {
    for (const item of rawItems) {
      if (item && VALID_NAV_IDS.includes(item.id) && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
  }
  return DEFAULT_BOTTOM_NAV_ITEMS.map((def) => {
    const incoming = byId.get(def.id) || {};
    return {
      id: def.id,
      label: String(incoming.label ?? def.label).trim() || def.label,
      visible: incoming.visible !== false,
      status: VALID_NAV_STATUSES.includes(incoming.status) ? incoming.status : 'active',
      badgeText: String(incoming.badgeText ?? '').trim().slice(0, 14),
      statusTitle: String(incoming.statusTitle ?? '').trim().slice(0, 80),
      statusMessage: String(incoming.statusMessage ?? '').trim().slice(0, 260),
    };
  });
}

const DEFAULT_CONFIG = {
  configKey: 'main',
  brandPrefix: 'Bharat',
  brandSuffix: 'Basket',
  logoUrl: '/logo.webp',
  sellerLogoUrl: '/logo.webp',
  sellerMode: 'single',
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
  promoBanners: DEFAULT_HERO_BANNERS,
  pageBackground: '#F8FAF7',
  primaryAccent: '#16A34A',
  headerSkyMode: 'mint',
  headerSkySchedule: {
    morningStart: '05:00',
    afternoonStart: '12:00',
    eveningStart: '17:00',
    nightStart: '20:00',
  },
  showCategoriesBar: true,
  showTrustStrip: true,
  showBestDealsSection: true,
  bestDealsTitle: "Today's Best Deals",
  showFlashSaleBanner: true,
  flashSaleTitle: 'Flash Sale',
  flashSaleSubtitle: 'Limited Time Offers',
  flashSaleCtaText: 'Shop Now',
  flashSaleImageUrl: '/flash-sale-banner.jpg',
  showBigSavingsBanner: true,
  bigSavingsBadge: 'Daily Saver',
  bigSavingsTitle: 'Big Savings on Your Daily Needs',
  bigSavingsDiscountText: 'Up to 50% OFF',
  showBestsellersSection: false,
  bestsellersItems: DEFAULT_BESTSELLERS,
  showStoreSelector: true,
  showLoginButton: true,
  showBottomCartBar: true,
  showBottomNav: true,
  bottomNavItems: DEFAULT_BOTTOM_NAV_ITEMS,
  deliveryRadiusKm: 5,
  deliveryFee: 15,
  freeDeliveryThreshold: 199,
  minOrderAmount: 0,
  codEnabled: true,
  onlinePaymentEnabled: true,
  referralEnabled: true,
  referralRewardType: 'wallet_cash',
  referrerRewardAmount: 50,
  refereeRewardAmount: 25,
  referralTrigger: 'signup',
  referralMinOrderAmount: 199,
  maxWalletRedeemPerOrder: 100,
  referralHeadline: 'Invite Friends & Earn Rewards',
  referralDescription:
    'Share your referral code with friends. When they join BharatBasket, both of you earn instant rewards!',
  referralShareText:
    'Order fresh groceries in 10 mins on BharatBasket! Use my referral code {CODE} & get {REWARD}.',
  showAndroidDownloadPopup: true,
  enforceApkBrowserLock: false,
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
  } else {
    let dirty = false;
    if (
      !Array.isArray(config.promoBanners) ||
      config.promoBanners.length === 0 ||
      (config.promoBanners.length === 1 &&
        !config.promoBanners[0]?.imageUrl &&
        config.promoBanners[0]?.title === 'Fresh Daily Groceries & Milk in 10-15 Minutes!')
    ) {
      config.promoBanners = DEFAULT_HERO_BANNERS;
      dirty = true;
    }
    if (!config.headerSkyMode || config.headerSkyMode === 'auto') {
      config.headerSkyMode = 'mint';
      dirty = true;
    }
    if (!config.pageBackground || config.pageBackground === '#F4F6FB') {
      config.pageBackground = '#F8FAF7';
      dirty = true;
    }
    if (!Array.isArray(config.bestsellersItems) || config.bestsellersItems.length === 0) {
      config.bestsellersItems = DEFAULT_BESTSELLERS;
      dirty = true;
    } else {
      const legacyPlaceholders = new Set(['+389 more', '+172 more', '+133 more', '+158 more', '+135 more', '+67 more']);
      for (const item of config.bestsellersItems) {
        if (legacyPlaceholders.has(item.moreText)) {
          item.moreText = 'auto';
          dirty = true;
        }
      }
    }
    if (typeof config.showBottomNav !== 'boolean') {
      config.showBottomNav = true;
      dirty = true;
    }
    if (!config.sellerLogoUrl) {
      config.sellerLogoUrl = '/logo.webp';
      dirty = true;
    }
    if (!['single', 'multiple'].includes(config.sellerMode)) {
      config.sellerMode = 'single';
      dirty = true;
    }
    const hasLegacyNav =
      !Array.isArray(config.bottomNavItems) ||
      config.bottomNavItems.length < VALID_NAV_IDS.length ||
      config.bottomNavItems.some((item) => item && LEGACY_NAV_IDS.has(item.id));
    if (hasLegacyNav) {
      config.bottomNavItems = normalizeBottomNavItems(
        (config.bottomNavItems || []).map((item) =>
          item?.id === 'orders' && item.label === 'Order Again'
            ? { ...item, label: 'Orders' }
            : item
        )
      );
      dirty = true;
    }
    if (dirty) {
      await config.save();
    }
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

// @desc    Serve uploaded Customer or Seller logo as binary image (for PWA manifest, notifications, Android)
// @route   GET /api/customer/logo/:appKey
// @access  Public
exports.getPublicAppLogo = async (req, res, next) => {
  try {
    const rawKey = String(req.params.appKey || 'customer').replace(/\.(png|webp|jpg|jpeg|svg)$/i, '').toLowerCase();
    const isSeller = rawKey === 'seller';
    const config = await getOrCreateCustomerConfig();
    const rawLogo = String((isSeller ? config.sellerLogoUrl : config.logoUrl) || '').trim();

    if (rawLogo.startsWith('data:image/')) {
      const match = rawLogo.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match && match[2]) {
        const buf = Buffer.from(match[2], 'base64');
        res.set('Content-Type', match[1]);
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        return res.send(buf);
      }
    }

    if (rawLogo.startsWith('https://') || rawLogo.startsWith('http://')) {
      return res.redirect(302, rawLogo);
    }

    const fallbackBase = isSeller
      ? 'https://bharat-seller.vercel.app'
      : 'https://bharat-customer.vercel.app';
    return res.redirect(302, `${fallbackBase}/logo.png`);
  } catch (error) {
    next(error);
  }
};

// @desc    Dynamic Web App Manifest reflecting live uploaded Customer or Seller logo
// @route   GET /api/customer/manifest/:appKey
// @access  Public
exports.getDynamicWebManifest = async (req, res, next) => {
  try {
    const rawKey = String(req.params.appKey || 'customer').replace(/\.json$/i, '').toLowerCase();
    const isSeller = rawKey === 'seller';
    const config = await getOrCreateCustomerConfig();
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host');
    const apiOrigin = `${protocol}://${host}`;
    const ver = config.updatedAt ? new Date(config.updatedAt).getTime() : Date.now();
    const iconUrl = `${apiOrigin}/api/customer/logo/${isSeller ? 'seller' : 'customer'}.png?v=${ver}`;
    const appOrigin = isSeller ? 'https://bharat-seller.vercel.app' : 'https://bharat-customer.vercel.app';

    const manifest = isSeller
      ? {
          name: 'BharatBasket Merchant Portal',
          short_name: 'Bharat Seller',
          description: 'Store inventory management, order dispatch, and earnings for BharatBasket merchants.',
          start_url: `${appOrigin}/`,
          scope: `${appOrigin}/`,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#020617',
          theme_color: '#f59e0b',
          icons: [
            { src: iconUrl, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        }
      : {
          name: `${config.brandPrefix || 'Bharat'}${config.brandSuffix || 'Basket'} - 10-Minute Grocery Delivery`,
          short_name: `${config.brandPrefix || 'Bharat'}${config.brandSuffix || 'Basket'}`,
          description: 'Hyperlocal 10-minute grocery discovery, live tracking, and quick checkout.',
          start_url: `${appOrigin}/`,
          scope: `${appOrigin}/`,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#020617',
          theme_color: config.primaryAccent || '#10b981',
          icons: [
            { src: iconUrl, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        };

    res.set('Content-Type', 'application/manifest+json');
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(manifest);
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
        } else if (field === 'bestsellersItems' && Array.isArray(req.body[field])) {
          const sanitizedBs = req.body[field]
            .filter((item) => item && typeof item === 'object')
            .slice(0, 24)
            .map((item, idx) => {
              const rawImgs = Array.isArray(item.images) ? item.images : [];
              const imgs = [0, 1, 2, 3].map((i) => String(rawImgs[i] || '').trim());
              return {
                id: String(item.id || `bs-${idx + 1}`).trim() || `bs-${idx + 1}`,
                active: item.active !== false,
                title: String(item.title ?? '').trim() || `Category #${idx + 1}`,
                moreText: String(item.moreText ?? '').trim(),
                categorySlug: String(item.categorySlug || 'all').trim() || 'all',
                images: imgs,
              };
            });
          config.bestsellersItems = sanitizedBs;
        } else if (field === 'bottomNavItems' && Array.isArray(req.body[field])) {
          config.bottomNavItems = normalizeBottomNavItems(req.body[field]);
        } else if (field === 'referralRewardType') {
          config.referralRewardType = ['wallet_cash', 'order_discount', 'free_delivery'].includes(
            req.body[field]
          )
            ? req.body[field]
            : 'wallet_cash';
        } else if (field === 'referralTrigger') {
          config.referralTrigger = ['signup', 'first_order'].includes(req.body[field])
            ? req.body[field]
            : 'signup';
        } else if (
          field === 'referrerRewardAmount' ||
          field === 'refereeRewardAmount' ||
          field === 'referralMinOrderAmount' ||
          field === 'maxWalletRedeemPerOrder'
        ) {
          config[field] = Math.max(0, Number(req.body[field] ?? 0) || 0);
        } else if (
          field === 'referralHeadline' ||
          field === 'referralDescription' ||
          field === 'referralShareText'
        ) {
          config[field] = String(req.body[field] ?? '').trim().slice(0, 320);
        } else if (field === 'sellerMode') {
          config.sellerMode = req.body[field] === 'multiple' ? 'multiple' : 'single';
        } else if (field === 'logoUrl' || field === 'sellerLogoUrl' || field === 'flashSaleImageUrl') {
          const val = String(req.body[field] ?? '').trim();
          if (field === 'flashSaleImageUrl') {
            config[field] = val && val.length <= 800000 ? val : '/flash-sale-banner.jpg';
          } else {
            config[field] = val && val.length <= 600000 ? val : '/logo.webp';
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
