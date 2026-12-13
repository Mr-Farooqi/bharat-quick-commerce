import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

export const DEFAULT_CUSTOMER_CONFIG = {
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
  promoBanners: [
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

  return (
    <ConfigContext.Provider value={{ config, refreshConfig: fetchLiveConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
