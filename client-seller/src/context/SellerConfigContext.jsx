import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

const STORAGE_KEY = 'bharat_seller_live_branding';

const SellerConfigContext = createContext({
  sellerLogoUrl: '/logo.webp',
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

  const applyBranding = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    const nextLogo = String(cfg.sellerLogoUrl || '').trim() || '/logo.webp';
    setSellerLogoUrl(nextLogo);
    try {
      localStorage.setItem(STORAGE_KEY, nextLogo);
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
    try {
      const links = document.querySelectorAll("link[rel='icon'], link[rel='apple-touch-icon']");
      links.forEach((el) => {
        el.setAttribute('href', iconUrl);
      });
    } catch {}
  }, [sellerLogoUrl]);

  return (
    <SellerConfigContext.Provider value={{ sellerLogoUrl, refreshBranding: fetchBranding }}>
      {children}
    </SellerConfigContext.Provider>
  );
};

export const useSellerConfig = () => useContext(SellerConfigContext);
