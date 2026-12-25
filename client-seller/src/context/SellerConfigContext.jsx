import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

const STORAGE_KEY = 'bharat_seller_live_branding';
const MODE_STORAGE_KEY = 'bharat_seller_live_mode';

const SellerConfigContext = createContext({
  sellerLogoUrl: '/logo.webp',
  sellerMode: 'single',
  refreshBranding: () => {},
});

export const SellerConfigProvider = ({ children }) => {
  const [sellerLogoUrl, setSellerLogoUrl] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return saved;
    } catch {}
    return '/logo.webp';
  });
  const [sellerMode, setSellerMode] = useState(() => {
    try {
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
      if (savedMode === 'multiple' || savedMode === 'single') return savedMode;
    } catch {}
    return 'single';
  });
  const [configVersion, setConfigVersion] = useState('1');

  const applyBranding = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    const nextLogo = String(cfg.sellerLogoUrl || '').trim() || '/logo.webp';
    const nextMode = cfg.sellerMode === 'multiple' ? 'multiple' : 'single';
    setSellerLogoUrl(nextLogo);
    setSellerMode(nextMode);
    if (cfg.updatedAt) setConfigVersion(String(cfg.updatedAt));
    try {
      localStorage.setItem(STORAGE_KEY, nextLogo);
      localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {}
  };

  const fetchBranding = async () => {
    try {
      const res = await api.get(`/customer/config?t=${Date.now()}`);
      if (res.data?.success && res.data?.config) {
        applyBranding(res.data.config);
      }
    } catch {
      // keep cached fallback offline
    }
  };

  useEffect(() => {
    fetchBranding();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchBranding();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('customerConfigUpdated', (updatedConfig) => {
      applyBranding(updatedConfig);
    });

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const iconUrl = sellerLogoUrl || '/logo.webp';
    const isCustom = iconUrl !== '/logo.webp' && iconUrl !== '/logo.png';
    const apiBase = (api?.defaults?.baseURL || 'https://bharat-backend-ccd0.onrender.com/api').replace(/\/+$/, '');
    const absoluteIconUrl = isCustom
      ? `${apiBase}/customer/logo/seller.png?v=${encodeURIComponent(configVersion)}`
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
          `${apiBase}/customer/manifest/seller.json?v=${encodeURIComponent(configVersion)}`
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
  }, [sellerLogoUrl, configVersion]);

  return (
    <SellerConfigContext.Provider value={{ sellerLogoUrl, sellerMode, refreshBranding: fetchBranding }}>
      {children}
    </SellerConfigContext.Provider>
  );
};

export const useSellerConfig = () => useContext(SellerConfigContext);
