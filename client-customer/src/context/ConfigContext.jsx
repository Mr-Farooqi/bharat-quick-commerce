import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import { DEFAULT_BOTTOM_NAV_ITEMS } from '../utils/navConfig';

export const DEFAULT_CUSTOMER_CONFIG = {
  brandPrefix: 'Bharat',
  brandSuffix: 'Basket',
  logoUrl: '/logo.webp',
  sellerLogoUrl: '/logo.webp',
  searchPlaceholder: 'Search "milk", "lays", "onions"...',
  productsSectionTitle: 'Bestsellers',
  productsSectionSubtitle: '',
  footerTagline: 'BharatBasket - 10-Minute Quick Commerce',
  footerCopyright: '© 2027 BharatBasket • Adil. All rights reserved.',
  announcementEnabled: false,
  announcementText: '🎉 Free delivery on orders above ₹199 • Fresh groceries in 10-15 mins!',
  announcementBg: '#06371B',
  showBanner: true,
  bannerTheme: 'emerald',
  bannerBadge: 'Daily Essentials',
  bannerTitle: 'Fresh Groceries in 10–30 Minutes',
  bannerSubtitle: 'Dispatched from verified partner stores within 5 km of your location.',
  deliveryAvgMins: '10',
  promoBanners: [
    {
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
      subtitle: 'Dispatched from verified partner stores within 5 km.',
      stat1Value: '10',
      stat1Label: 'Minutes avg',
      stat2Value: '0₹',
      stat2Label: 'Free delivery > ₹199',
      showStats: false,
      ctaText: 'Shop Now',
    },
    {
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
    },
  ],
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
  bestsellersItems: [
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
  ],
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
  enforceApkBrowserLock: true,
  maintenanceMode: false,
  maintenanceTitle: 'Quick Maintenance Break',
  maintenanceMessage:
    'We are upgrading BharatBasket to serve you faster. Please check back in a few minutes!',
};

const ConfigContext = createContext({
  config: DEFAULT_CUSTOMER_CONFIG,
  refreshConfig: () => {},
});

const mergeCustomerConfig = (incoming) => {
  if (!incoming || typeof incoming !== 'object') return DEFAULT_CUSTOMER_CONFIG;
  const fallbackBanner = {
    ...DEFAULT_CUSTOMER_CONFIG.promoBanners[0],
    theme: incoming.bannerTheme || DEFAULT_CUSTOMER_CONFIG.promoBanners[0].theme,
    badge: incoming.bannerBadge ?? DEFAULT_CUSTOMER_CONFIG.promoBanners[0].badge,
    title: incoming.bannerTitle ?? DEFAULT_CUSTOMER_CONFIG.promoBanners[0].title,
    subtitle: incoming.bannerSubtitle ?? DEFAULT_CUSTOMER_CONFIG.promoBanners[0].subtitle,
    stat1Value: incoming.deliveryAvgMins ?? DEFAULT_CUSTOMER_CONFIG.promoBanners[0].stat1Value,
    stat2Label: `Free delivery > ₹${incoming.freeDeliveryThreshold ?? 199}`,
  };
  return {
    ...DEFAULT_CUSTOMER_CONFIG,
    ...incoming,
    pageBackground:
      !incoming.pageBackground || incoming.pageBackground === '#F4F6FB' || incoming.pageBackground === '#F2FAF4'
        ? '#F8FAF7'
        : incoming.pageBackground,
    headerSkyMode:
      !incoming.headerSkyMode || incoming.headerSkyMode === 'auto'
        ? 'mint'
        : incoming.headerSkyMode,
    headerSkySchedule: {
      ...DEFAULT_CUSTOMER_CONFIG.headerSkySchedule,
      ...(incoming.headerSkySchedule && typeof incoming.headerSkySchedule === 'object'
        ? incoming.headerSkySchedule
        : {}),
    },
    promoBanners:
      Array.isArray(incoming.promoBanners) && incoming.promoBanners.length > 0
        ? incoming.promoBanners
        : [fallbackBanner],
    bestsellersItems:
      Array.isArray(incoming.bestsellersItems) && incoming.bestsellersItems.length > 0
        ? incoming.bestsellersItems
        : DEFAULT_CUSTOMER_CONFIG.bestsellersItems,
  };
};

export const ConfigProvider = ({ children }) => {
  const [config, setConfig] = useState(() => {
    try {
      const cached = localStorage.getItem('bharat_customer_live_config');
      if (cached) {
        return mergeCustomerConfig(JSON.parse(cached));
      }
    } catch {}
    return DEFAULT_CUSTOMER_CONFIG;
  });

  const applyConfig = (incoming) => {
    if (!incoming || typeof incoming !== 'object') return;
    const merged = mergeCustomerConfig(incoming);
    setConfig(merged);
    try {
      localStorage.setItem('bharat_customer_live_config', JSON.stringify(merged));
    } catch {}
  };

  const fetchLiveConfig = async () => {
    try {
      const res = await api.get(`/customer/config?t=${Date.now()}`);
      if (res.data?.success && res.data?.config) {
        applyConfig(res.data.config);
      }
    } catch {
      // Fall back silently to cached/default config if offline
    }
  };

  useEffect(() => {
    fetchLiveConfig();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchLiveConfig();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('customerConfigUpdated', (updatedConfig) => {
      applyConfig(updatedConfig);
    });

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const iconUrl = String(config?.logoUrl || '').trim() || '/logo.webp';
    const isCustom = iconUrl !== '/logo.webp' && iconUrl !== '/logo.png';
    const apiBase = (api?.defaults?.baseURL || 'https://bharat-backend-ccd0.onrender.com/api').replace(/\/+$/, '');
    const absoluteIconUrl = isCustom
      ? `${apiBase}/customer/logo/customer.png?v=${encodeURIComponent(config?.updatedAt || '1')}`
      : iconUrl;

    try {
      const links = document.querySelectorAll("link[rel='icon'], link[rel='apple-touch-icon']");
      links.forEach((el) => {
        el.setAttribute('href', iconUrl);
      });

      const manifestLink = document.querySelector("link[rel='manifest']");
      if (manifestLink && isCustom) {
        manifestLink.setAttribute(
          'href',
          `${apiBase}/customer/manifest/customer.json?v=${encodeURIComponent(config?.updatedAt || '1')}`
        );
      } else if (manifestLink) {
        manifestLink.setAttribute('href', '/manifest.json');
      }
    } catch {}

    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.setAppTaskIcon) {
        window.BharatAndroid.setAppTaskIcon(isCustom ? absoluteIconUrl : '/logo.webp');
      }
    } catch {}
  }, [config?.logoUrl, config?.updatedAt]);

  return (
    <ConfigContext.Provider value={{ config, refreshConfig: fetchLiveConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
