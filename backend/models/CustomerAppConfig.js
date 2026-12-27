const mongoose = require('mongoose');

const CustomerAppConfigSchema = new mongoose.Schema(
  {
    configKey: {
      type: String,
      default: 'main',
      unique: true,
    },
    // Branding & Header
    brandPrefix: { type: String, default: 'Bharat' },
    brandSuffix: { type: String, default: 'Basket' },
    logoUrl: { type: String, default: '/logo.webp' },
    sellerLogoUrl: { type: String, default: '/logo.webp' },
    sellerMode: {
      type: String,
      enum: ['single', 'multiple'],
      default: 'single',
    },
    searchPlaceholder: { type: String, default: 'Search "milk", "lays", "onions"...' },
    productsSectionTitle: { type: String, default: 'Bestsellers' },
    productsSectionSubtitle: { type: String, default: '' },
    footerTagline: { type: String, default: 'BharatBasket - 10-Minute Quick Commerce' },
    footerCopyright: { type: String, default: '© 2027 BharatBasket • Adil. All rights reserved.' },

    // Live Announcement Strip
    announcementEnabled: { type: Boolean, default: false },
    announcementText: {
      type: String,
      default: '🎉 Free delivery on orders above ₹199 • Fresh groceries in 10-15 mins!',
    },
    announcementBg: { type: String, default: '#064e3b' },

    // Hero Promo Banner & Theme
    showBanner: { type: Boolean, default: true },
    bannerTheme: {
      type: String,
      enum: ['amber', 'emerald', 'indigo', 'rose', 'dark'],
      default: 'amber',
    },
    bannerBadge: { type: String, default: 'Superfast 5km Hyperlocal Delivery' },
    bannerTitle: { type: String, default: 'Fresh Daily Groceries & Milk in 10-15 Minutes!' },
    bannerSubtitle: {
      type: String,
      default: 'Dispatched from verified partner stores within 5 km of your location.',
    },
    deliveryAvgMins: { type: String, default: '10' },
    promoBanners: {
      type: [
        {
          id: { type: String, required: true },
          active: { type: Boolean, default: true },
          bannerType: {
            type: String,
            enum: ['card', 'image'],
            default: 'card',
          },
          imageUrl: { type: String, default: '' },
          imageFit: {
            type: String,
            enum: ['cover', 'contain'],
            default: 'cover',
          },
          theme: {
            type: String,
            enum: ['amber', 'emerald', 'indigo', 'rose', 'dark', 'custom'],
            default: 'amber',
          },
          customBgColor: { type: String, default: '#7c3aed' },
          customBgColorEnd: { type: String, default: '#ec4899' },
          bgOpacity: { type: Number, default: 100, min: 0, max: 100 },
          customTextColor: {
            type: String,
            enum: ['auto', 'dark', 'light'],
            default: 'auto',
          },
          badge: { type: String, default: 'Superfast 5km Hyperlocal Delivery' },
          title: { type: String, default: 'Fresh Daily Groceries & Milk in 10-15 Minutes!' },
          subtitle: {
            type: String,
            default: 'Dispatched from verified partner stores within 5 km of your location.',
          },
          stat1Value: { type: String, default: '10' },
          stat1Label: { type: String, default: 'Minutes avg' },
          stat2Value: { type: String, default: '0₹' },
          stat2Label: { type: String, default: 'Free delivery > ₹199' },
          showStats: { type: Boolean, default: true },
          ctaText: { type: String, default: '' },
        },
      ],
      default: [
        {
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
        },
      ],
    },
    pageBackground: { type: String, default: '#F8FAF7' },
    primaryAccent: { type: String, default: '#16A34A' },
    headerSkyMode: {
      type: String,
      enum: ['mint', 'auto', 'morning', 'afternoon', 'evening', 'night'],
      default: 'mint',
    },
    headerSkySchedule: {
      morningStart: { type: String, default: '05:00' },
      afternoonStart: { type: String, default: '12:00' },
      eveningStart: { type: String, default: '17:00' },
      nightStart: { type: String, default: '20:00' },
    },

    // UI Visibility & Storefront Promo Sections
    showCategoriesBar: { type: Boolean, default: true },
    showTrustStrip: { type: Boolean, default: true },
    showBestDealsSection: { type: Boolean, default: true },
    bestDealsTitle: { type: String, default: "Today's Best Deals" },
    showFlashSaleBanner: { type: Boolean, default: true },
    flashSaleTitle: { type: String, default: 'Flash Sale' },
    flashSaleSubtitle: { type: String, default: 'Limited Time Offers' },
    flashSaleCtaText: { type: String, default: 'Shop Now' },
    flashSaleImageUrl: { type: String, default: '/flash-sale-banner.jpg' },
    showBigSavingsBanner: { type: Boolean, default: true },
    bigSavingsBadge: { type: String, default: 'Daily Saver' },
    bigSavingsTitle: { type: String, default: 'Big Savings on Your Daily Needs' },
    bigSavingsDiscountText: { type: String, default: 'Up to 50% OFF' },
    showBestsellersSection: { type: Boolean, default: false },
    bestsellersItems: {
      type: [
        {
          id: { type: String, required: true },
          active: { type: Boolean, default: true },
          title: { type: String, required: true },
          moreText: { type: String, default: '+99 more' },
          categorySlug: { type: String, default: 'all' },
          images: {
            type: [String],
            default: ['', '', '', ''],
          },
        },
      ],
      default: [],
    },
    showStoreSelector: { type: Boolean, default: true },
    showLoginButton: { type: Boolean, default: true },
    showBottomCartBar: { type: Boolean, default: true },
    showBottomNav: { type: Boolean, default: true },
    bottomNavItems: {
      type: [
        {
          id: {
            type: String,
            enum: ['home', 'categories', 'deals', 'orders', 'profile', 'specialStore', 'support'],
            required: true,
          },
          label: { type: String, default: '' },
          visible: { type: Boolean, default: true },
          status: {
            type: String,
            enum: ['active', 'coming_soon', 'maintenance'],
            default: 'active',
          },
          badgeText: { type: String, default: '' },
          statusTitle: { type: String, default: '' },
          statusMessage: { type: String, default: '' },
        },
      ],
      default: undefined,
    },

    // Pricing, Radius & Payment Rules
    deliveryRadiusKm: { type: Number, default: 5, min: 1, max: 50 },
    deliveryFee: { type: Number, default: 15, min: 0 },
    freeDeliveryThreshold: { type: Number, default: 199, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    codEnabled: { type: Boolean, default: true },
    onlinePaymentEnabled: { type: Boolean, default: true },

    // Refer & Earn Controls
    referralEnabled: { type: Boolean, default: true },
    referralRewardType: {
      type: String,
      enum: ['wallet_cash', 'order_discount', 'free_delivery'],
      default: 'wallet_cash',
    },
    referrerRewardAmount: { type: Number, default: 50, min: 0 },
    refereeRewardAmount: { type: Number, default: 25, min: 0 },
    referralTrigger: {
      type: String,
      enum: ['signup', 'first_order'],
      default: 'signup',
    },
    referralMinOrderAmount: { type: Number, default: 199, min: 0 },
    maxWalletRedeemPerOrder: { type: Number, default: 100, min: 0 },
    referralHeadline: {
      type: String,
      default: 'Invite Friends & Earn Rewards',
    },
    referralDescription: {
      type: String,
      default: 'Share your referral code with friends. When they join BharatBasket, both of you earn instant rewards!',
    },
    referralShareText: {
      type: String,
      default: 'Order fresh groceries in 10 mins on BharatBasket! Use my referral code {CODE} & get {REWARD}.',
    },

    // Mobile & Maintenance Controls
    showAndroidDownloadPopup: { type: Boolean, default: true },
    enforceApkBrowserLock: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceTitle: { type: String, default: 'Quick Maintenance Break' },
    maintenanceMessage: {
      type: String,
      default: 'We are upgrading BharatBasket to serve you faster. Please check back in a few minutes!',
    },

    updatedBy: { type: String, default: 'Super Admin' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CustomerAppConfig', CustomerAppConfigSchema);
