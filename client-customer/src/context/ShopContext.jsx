import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';
import { useLocation } from './LocationContext';
import { useConfig } from './ConfigContext';

const ShopContext = createContext();

export const ShopProvider = ({ children }) => {
  const { location } = useLocation();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const [shops, setShops] = useState(() => {
    try {
      const saved = localStorage.getItem('bharat_cached_shops_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.shops)) return parsed.shops;
      }
    } catch {}
    return [];
  });
  const [activeShop, setActiveShop] = useState(() => {
    try {
      const saved = localStorage.getItem('bharat_manual_shop');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isServiceAvailable, setIsServiceAvailable] = useState(true);
  const [loadingShops, setLoadingShops] = useState(() => {
    try {
      const saved = localStorage.getItem('bharat_cached_shops_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.shops)) return false;
      }
    } catch {}
    return true;
  });
  const [showShopModal, setShowShopModal] = useState(false);

  // Fetch approved & open shops strictly within Admin-configured radius (Stale-While-Revalidate)
  const fetchNearbyShops = async () => {
    if (!location?.coordinates || location.coordinates.length !== 2) return;
    const cacheKey = `${Number(location.coordinates[0]).toFixed(3)},${Number(location.coordinates[1]).toFixed(3)},${radiusKm}`;
    let hasCachedForCoord = false;
    try {
      const saved = localStorage.getItem('bharat_cached_shops_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.key === cacheKey && Array.isArray(parsed.shops)) {
          setShops(parsed.shops);
          setIsServiceAvailable(parsed.shops.length > 0);
          setLoadingShops(false);
          hasCachedForCoord = true;
        }
      }
    } catch {}

    if (!hasCachedForCoord) {
      setLoadingShops(true);
    }
    try {
      const res = await api.get(
        `/customer/shops?lng=${location.coordinates[0]}&lat=${location.coordinates[1]}&distance=${radiusKm}`
      );
      const loadedShops = res.data.shops || [];
      const serviceAllowed = res.data.isServiceAvailable !== false && loadedShops.length > 0;

      setShops(loadedShops);
      setIsServiceAvailable(serviceAllowed);
      try {
        localStorage.setItem(
          'bharat_cached_shops_v1',
          JSON.stringify({ key: cacheKey, shops: loadedShops, ts: Date.now() })
        );
      } catch {}

      if (loadedShops.length > 0) {
        setActiveShop((prev) => {
          if (prev && loadedShops.some((s) => s._id === prev._id)) {
            const updated = loadedShops.find((s) => s._id === prev._id);
            return updated || prev;
          }
          // By default (no shop manually picked), keep activeShop = null so ALL nearby shops' products load
          return null;
        });
      } else {
        setActiveShop(null);
      }
    } catch (err) {
      console.error('Failed to fetch nearby 5km shops:', err);
      if (!hasCachedForCoord) {
        setShops([]);
        setActiveShop(null);
        setIsServiceAvailable(false);
      }
    } finally {
      setLoadingShops(false);
    }
  };

  useEffect(() => {
    fetchNearbyShops();
  }, [location?.coordinates, radiusKm]);

  // Persist manually selected shop (or clear when switched back to All Nearby Stores)
  useEffect(() => {
    try {
      if (activeShop) {
        localStorage.setItem('bharat_manual_shop', JSON.stringify(activeShop));
      } else {
        localStorage.removeItem('bharat_manual_shop');
      }
    } catch {}
  }, [activeShop]);

  const selectShop = (shop) => {
    setActiveShop(shop);
    setShowShopModal(false);
  };

  return (
    <ShopContext.Provider
      value={{
        shops,
        activeShop,
        setActiveShop,
        selectShop,
        isServiceAvailable,
        loadingShops,
        showShopModal,
        setShowShopModal,
        fetchNearbyShops,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => useContext(ShopContext);
