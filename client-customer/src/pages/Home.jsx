import React, { useState, useEffect, useRef, useMemo, useDeferredValue } from 'react';
import api from '../api';
import ProductCard from '../components/ProductCard';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';
import {
  Clock,
  Sparkles,
  MapPin,
  Search,
  AlertTriangle,
  Navigation,
  Compass,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Store,
  X
} from 'lucide-react';

const PRESET_BANNER_COLORS = {
  amber: { c1: '#fbbf24', c2: '#fcd34d', darkText: true },
  emerald: { c1: '#059669', c2: '#14b8a6', darkText: false },
  indigo: { c1: '#4f46e5', c2: '#9333ea', darkText: false },
  rose: { c1: '#f43f5e', c2: '#fb923c', darkText: false },
  dark: { c1: '#0f172a', c2: '#1e293b', darkText: false },
};

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 251, g: 191, b: 36 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function getBannerPresentation(banner) {
  const opacityPct = Math.min(100, Math.max(0, Number(banner?.bgOpacity ?? 100)));
  const alpha = opacityPct / 100;

  let c1;
  let c2;
  let presetDarkText = true;

  if (banner?.theme === 'custom') {
    c1 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColor || '') ? banner.customBgColor : '#7c3aed';
    c2 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColorEnd || '') ? banner.customBgColorEnd : c1;
  } else {
    const preset = PRESET_BANNER_COLORS[banner?.theme] || PRESET_BANNER_COLORS.amber;
    c1 = preset.c1;
    c2 = preset.c2;
    presetDarkText = preset.darkText;
  }

  const rgb1 = hexToRgb(c1);
  const rgb2 = hexToRgb(c2);
  const style = {
    background: `linear-gradient(135deg, rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha}), rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${alpha}))`,
  };

  let useDarkText;
  if (banner?.customTextColor === 'dark') {
    useDarkText = true;
  } else if (banner?.customTextColor === 'light') {
    useDarkText = false;
  } else if (banner?.theme !== 'custom' && opacityPct >= 65) {
    useDarkText = presetDarkText;
  } else {
    // Composite midpoint color over light storefront background (#F4F6FB) for readability check
    const midR = ((rgb1.r + rgb2.r) / 2) * alpha + 244 * (1 - alpha);
    const midG = ((rgb1.g + rgb2.g) / 2) * alpha + 246 * (1 - alpha);
    const midB = ((rgb1.b + rgb2.b) / 2) * alpha + 251 * (1 - alpha);
    const luminance = (0.299 * midR + 0.587 * midG + 0.114 * midB) / 255;
    useDarkText = luminance > 0.6;
  }

  return {
    style,
    textClass: useDarkText ? 'text-slate-950' : 'text-white',
    subtitleClass: useDarkText ? 'text-slate-800/90' : 'text-white/90',
  };
}

const Home = ({ search, setSearch, activeCategory = 'all', setActiveCategory = () => {} }) => {
  const { location, setShowLocationModal, presetLocations, updateLocation } = useLocation();
  const { shops, activeShop, selectShop, isServiceAvailable, loadingShops } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const freeThreshold = Number(config?.freeDeliveryThreshold ?? 199);

  const rawBanners =
    Array.isArray(config?.promoBanners) && config.promoBanners.length > 0
      ? config.promoBanners
      : [
          {
            id: 'banner-1',
            active: true,
            theme: config?.bannerTheme || 'amber',
            badge: config?.bannerBadge || `Superfast ${radiusKm}km Hyperlocal Delivery`,
            title: config?.bannerTitle || 'Fresh Daily Groceries & Milk in 10-15 Minutes!',
            subtitle:
              config?.bannerSubtitle ||
              `Dispatched from verified partner stores within ${radiusKm} km of your location.`,
            stat1Value: config?.deliveryAvgMins || '10',
            stat1Label: 'Minutes avg',
            stat2Value: '0₹',
            stat2Label: `Free delivery > ₹${freeThreshold}`,
            showStats: true,
            ctaText: '',
          },
        ];
  const activeBanners = rawBanners.filter((b) => {
    if (!b || b.active === false) return false;
    if (b.bannerType === 'image') {
      return Boolean(String(b.imageUrl || '').trim());
    }
    return true;
  });

  const [bannerIndex, setBannerIndex] = useState(0);
  const touchStartXRef = useRef(null);
  const [allProducts, setAllProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('bharat_cached_products_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.products)) return parsed.products;
      }
    } catch {}
    return [];
  });
  const [dealsOnly, setDealsOnly] = useState(false);
  const [loading, setLoading] = useState(() => {
    try {
      const saved = localStorage.getItem('bharat_cached_products_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.products)) return false;
      }
    } catch {}
    return true;
  });
  const deferredSearch = useDeferredValue(search);

  const safeBannerIndex = activeBanners.length > 0 ? bannerIndex % activeBanners.length : 0;

  useEffect(() => {
    if (activeBanners.length <= 1) {
      setBannerIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  // Fetch products across all nearby shops by default, or only the selected shop when activeShop is picked (Stale-While-Revalidate)
  useEffect(() => {
    if (!isServiceAvailable || (!activeShop?._id && shops.length === 0)) {
      if (!loadingShops) {
        setAllProducts([]);
        setLoading(false);
      }
      return;
    }

    const cacheKey = activeShop?._id
      ? `shop:${activeShop._id}`
      : location?.coordinates?.length === 2
      ? `geo:${Number(location.coordinates[0]).toFixed(3)},${Number(location.coordinates[1]).toFixed(3)},${radiusKm}`
      : '';

    let hasCacheForKey = false;
    if (cacheKey) {
      try {
        const saved = localStorage.getItem('bharat_cached_products_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.key === cacheKey && Array.isArray(parsed.products)) {
            setAllProducts(parsed.products);
            setLoading(false);
            hasCacheForKey = true;
          }
        }
      } catch {}
    }

    const fetchProducts = async () => {
      if (!hasCacheForKey) {
        setLoading(true);
      }
      try {
        let fetched = [];
        if (activeShop?._id) {
          const res = await api.get(`/customer/shops/${activeShop._id}/products`);
          fetched = res.data.products || [];
        } else if (location?.coordinates?.length === 2) {
          const res = await api.get(
            `/customer/products?lng=${location.coordinates[0]}&lat=${location.coordinates[1]}&distance=${radiusKm}`
          );
          fetched = res.data.products || [];
        }
        setAllProducts(fetched);
        if (cacheKey) {
          try {
            localStorage.setItem(
              'bharat_cached_products_v1',
              JSON.stringify({ key: cacheKey, products: fetched, ts: Date.now() })
            );
          } catch {}
        }
      } catch (err) {
        console.error('Failed to load products:', err);
        if (!hasCacheForKey) {
          setAllProducts([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [
    activeShop?._id,
    location?.coordinates?.[0],
    location?.coordinates?.[1],
    radiusKm,
    shops.length,
    isServiceAvailable,
    loadingShops,
  ]);

  // Compute exact live product count per category slug for the active shop
  const categoryCounts = useMemo(() => {
    return allProducts.reduce((acc, item) => {
      const slug = item.product?.category?.slug;
      if (slug) {
        acc[slug] = (acc[slug] || 0) + 1;
      }
      return acc;
    }, {});
  }, [allProducts]);

  const products = useMemo(() => {
    return activeCategory === 'all'
      ? allProducts
      : allProducts.filter((item) => item.product?.category?.slug === activeCategory);
  }, [allProducts, activeCategory]);

  const filteredProducts = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return products.filter((item) => {
      if (dealsOnly && !(item.discountPrice && item.discountPrice < item.price)) {
        return false;
      }
      if (!q) return true;
      const nameMatch = String(item.product?.name || '').toLowerCase().includes(q);
      const brandMatch = String(item.product?.brand || '').toLowerCase().includes(q);
      return nameMatch || brandMatch;
    });
  }, [products, dealsOnly, deferredSearch]);

  return (
    <div className="pt-4 sm:pt-6 space-y-6 pb-20">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4 sm:space-y-6">
        
        {/* Promotional Banner (Single or Auto-Sliding Carousel for 2+ Active Banners) */}
        {config.showBanner !== false && activeBanners.length > 0 && !search.trim() && (
          <div
            className={`relative rounded-2xl sm:rounded-3xl overflow-hidden group ${
              (activeBanners[safeBannerIndex]?.bgOpacity ?? 100) === 0 &&
              activeBanners[safeBannerIndex]?.bannerType !== 'image'
                ? 'shadow-none'
                : 'shadow-md'
            }`}
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null || activeBanners.length <= 1) return;
              const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
              const diff = touchStartXRef.current - endX;
              if (Math.abs(diff) > 40) {
                setBannerIndex((prev) =>
                  diff > 0
                    ? (prev + 1) % activeBanners.length
                    : (prev - 1 + activeBanners.length) % activeBanners.length
                );
              }
              touchStartXRef.current = null;
            }}
          >
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${safeBannerIndex * 100}%)` }}
            >
              {activeBanners.map((banner, idx) => {
                const presentation = getBannerPresentation(banner);
                const isImageBanner = banner.bannerType === 'image' && Boolean(String(banner.imageUrl || '').trim());

                if (isImageBanner) {
                  return (
                    <div
                      key={banner.id || idx}
                      style={presentation.style}
                      className="w-full shrink-0 relative flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src={banner.imageUrl}
                        alt={banner.title || banner.badge || `Offer Poster ${idx + 1}`}
                        className={`w-full h-44 sm:h-56 md:h-64 block ${
                          banner.imageFit === 'contain' ? 'object-contain p-1.5 sm:p-2' : 'object-cover'
                        }`}
                      />
                      {String(banner.ctaText || '').trim() && (
                        <span className="absolute bottom-4 left-4 sm:bottom-5 sm:left-6 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 text-slate-950 font-black text-[11px] uppercase tracking-wide shadow-md">
                          <span>{banner.ctaText}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  );
                }

                const hasBadge = Boolean(String(banner.badge || '').trim());
                const hasTitle = Boolean(String(banner.title || '').trim());
                const hasSubtitle = Boolean(String(banner.subtitle || '').trim());
                const hasCta = Boolean(String(banner.ctaText || '').trim());

                return (
                  <div
                    key={banner.id || idx}
                    style={presentation.style}
                    className={`w-full shrink-0 ${presentation.textClass} p-4 sm:p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6 relative ${
                      activeBanners.length > 1 ? 'pb-9 sm:pb-10' : ''
                    }`}
                  >
                    <div className="space-y-2 max-w-lg z-10">
                      {hasBadge && (
                        <span className="px-3 py-1 rounded-full bg-[#052E16]/90 text-[#D9F99D] font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm border border-white/15">
                          <Sparkles className="w-3 h-3 text-[#D9F99D]" />
                          <span>{banner.badge}</span>
                        </span>
                      )}
                      {hasTitle && (
                        <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
                          {banner.title}
                        </h2>
                      )}
                      {hasSubtitle && (
                        <p className={`text-xs font-semibold ${presentation.subtitleClass}`}>{banner.subtitle}</p>
                      )}
                      {hasCta && (
                        <div className="pt-1">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 text-slate-950 font-black text-[11px] uppercase tracking-wide shadow-sm">
                            <span>{banner.ctaText}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      )}
                    </div>

                    {banner.showStats !== false && (
                      <div className="flex items-center gap-3 sm:gap-4 z-10">
                        {(banner.stat1Value || banner.stat1Label) && (
                          <div className="p-3 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-sm border border-white/60 shadow-md text-center min-w-[92px]">
                            <span className="text-2xl sm:text-3xl font-black text-slate-900 block">
                              {banner.stat1Value}
                            </span>
                            <span className="text-[10px] font-extrabold text-slate-600 uppercase">
                              {banner.stat1Label}
                            </span>
                          </div>
                        )}
                        {(banner.stat2Value || banner.stat2Label) && (
                          <div className="p-3 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-sm border border-white/60 shadow-md text-center min-w-[92px]">
                            <span className="text-2xl sm:text-3xl font-black text-emerald-700 block">
                              {banner.stat2Value}
                            </span>
                            <span className="text-[10px] font-extrabold text-slate-600 uppercase">
                              {banner.stat2Label}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Carousel Controls (Only shown when 2+ active banners exist) */}
            {activeBanners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setBannerIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
                  }
                  aria-label="Previous banner"
                  className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBannerIndex((prev) => (prev + 1) % activeBanners.length)}
                  aria-label="Next banner"
                  className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1.5 z-20">
                  {activeBanners.map((b, i) => (
                    <button
                      key={b.id || i}
                      type="button"
                      onClick={() => setBannerIndex(i)}
                      aria-label={`Show banner ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === safeBannerIndex ? 'w-6 bg-slate-950/90' : 'w-1.5 bg-slate-950/35 hover:bg-slate-950/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* CONDITION 1: SERVICE NOT ALLOWED ON THIS LOCATION */}
        {!loading && (!isServiceAvailable || shops.length === 0) ? (
          <div className="bg-white rounded-3xl p-6 sm:p-12 text-center border-2 border-rose-200/90 shadow-xl max-w-2xl mx-auto my-6 space-y-4 animate-fade-in">
            <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider">
                OUT OF {radiusKm}KM DELIVERY RADIUS
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2.5">
                Service Not Allowed On This Location
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
                {config.brandPrefix}{config.brandSuffix} superfast 10-minute grocery delivery is currently active strictly within a <strong>{radiusKm} km radius</strong> of our verified partner dark stores. We don't have an active merchant within {radiusKm} km of:
              </p>
            </div>

            {/* Current rejected address pill */}
            <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200 text-xs text-slate-800 flex items-center justify-between max-w-md mx-auto">
              <div className="flex items-center gap-2.5 truncate pr-2 text-left">
                <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="truncate">
                  <span className="font-extrabold truncate block">
                    {location.gali ? `${location.gali}, ${location.area}` : location.title}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate block">
                    {location.city} {location.pincode ? `• ${location.pincode}` : ''}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-black bg-rose-200 text-rose-800 px-2.5 py-1 rounded-md shrink-0">
                &gt; {radiusKm} km Away
              </span>
            </div>

            {/* CTAs to Change Location */}
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>Change Delivery Location</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const cp = presetLocations.find((l) => l.title.includes('Connaught Place')) || presetLocations[0];
                  if (cp) updateLocation(cp);
                }}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Compass className="w-4 h-4 text-amber-600" />
                <span>Try Connaught Place (&lt; 1 km)</span>
              </button>
            </div>
          </div>
        ) : (
          /* CONDITION 2: SERVICE ALLOWED (SHOPS AVAILABLE WITHIN 5KM) */
          <>
            {/* Bestsellers Multi-Category 4-Image Showcase (Blinkit-style) */}
            {config?.showBestsellersSection !== false &&
              activeCategory === 'all' &&
              !search.trim() &&
              Array.isArray(config?.bestsellersItems) &&
              config.bestsellersItems.some((item) => item && item.active !== false) && (
                <section className="space-y-3">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-black text-lg sm:text-xl text-slate-900 tracking-tight">
                        {String(config?.productsSectionTitle || '').trim() || 'Bestsellers'}
                      </h3>
                      {String(config?.productsSectionSubtitle || '').trim() && (
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          {config.productsSectionSubtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5">
                    {config.bestsellersItems
                      .filter((item) => item && item.active !== false)
                      .map((item, idx) => {
                        const imgs = [0, 1, 2, 3].map((slot) => item.images?.[slot] || '');
                        const liveCount =
                          item.categorySlug && item.categorySlug !== 'all'
                            ? categoryCounts[item.categorySlug] || 0
                            : allProducts.length;
                        const rawBadge = String(item.moreText ?? '').trim();
                        const legacyStarter = ['+389 more', '+172 more', '+133 more', '+158 more', '+135 more', '+67 more'].includes(rawBadge);

                        let pillText = '';
                        if (rawBadge === 'auto' || legacyStarter) {
                          pillText = `${liveCount} ${liveCount === 1 ? 'item' : 'items'}`;
                        } else if (rawBadge.includes('{count}')) {
                          pillText = rawBadge.replace(/\{count\}/g, String(liveCount));
                        } else {
                          pillText = rawBadge;
                        }

                        return (
                          <button
                            key={item.id || idx}
                            type="button"
                            onClick={() => {
                              if (item.categorySlug && item.categorySlug !== 'all') {
                                setActiveCategory(item.categorySlug);
                              }
                              const el = document.getElementById('customer-products-grid');
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="bg-white hover:bg-[#FAFDFB] rounded-2xl p-2 sm:p-2.5 flex flex-col items-center text-center transition-all duration-200 cursor-pointer active:scale-[0.98] border border-[#06371B]/[0.08] shadow-[0_2px_10px_rgba(6,55,27,0.04)] hover:shadow-[0_8px_18px_rgba(6,55,27,0.08)]"
                          >
                            <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F7F4]">
                              {imgs.map((src, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="aspect-square rounded-lg bg-white overflow-hidden flex items-center justify-center shadow-[0_1px_2px_rgba(6,55,27,0.05)]"
                                >
                                  {src ? (
                                    <img
                                      src={src}
                                      alt=""
                                      loading="lazy"
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <ShoppingBag className="w-4 h-4 text-[#9BB5A2]" />
                                  )}
                                </div>
                              ))}
                            </div>

                            {pillText && (
                              <span className="-mt-2.5 relative z-10 px-2.5 py-0.5 rounded-full bg-white border border-[#06371B]/12 shadow-xs text-[10px] font-extrabold text-[#06371B] whitespace-nowrap">
                                {pillText}
                              </span>
                            )}

                            <span className="mt-1.5 px-0.5 text-[11px] sm:text-xs font-extrabold text-[#0B2917] leading-tight line-clamp-2 min-h-[28px] flex items-center justify-center">
                              {item.title}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </section>
              )}

            {/* Products Grid */}
            <div id="customer-products-grid">
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-[#06371B] to-[#15803D] shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-base sm:text-lg text-[#0B2917] tracking-tight capitalize">
                        {activeCategory === 'all'
                          ? (config?.showBestsellersSection === false
                              ? String(config?.productsSectionTitle || '').trim() || 'Bestsellers'
                              : 'Fresh Picks For You')
                          : activeCategory.replace(/-/g, ' ')}
                      </h3>
                      <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white text-[#06371B] border border-[#06371B]/12 shadow-2xs">
                        {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    {activeCategory === 'all' &&
                      config?.showBestsellersSection === false &&
                      String(config?.productsSectionSubtitle || '').trim() && (
                        <p className="text-xs text-slate-500 font-medium">
                          {config.productsSectionSubtitle}
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {activeShop && (
                    <button
                      type="button"
                      onClick={() => selectShop(null)}
                      className="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer inline-flex items-center gap-1.5"
                      title="Clear store filter and show products from all nearby shops"
                    >
                      <Store className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="max-w-[140px] truncate">{activeShop.name}</span>
                      <X className="w-3 h-3 text-emerald-700 shrink-0" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDealsOnly((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs ${
                      dealsOnly
                        ? 'bg-gradient-to-r from-[#06371B] to-[#0D522B] text-[#D9F99D] border-[#06371B]'
                        : 'bg-white text-[#0B2917] border-[#06371B]/12 hover:border-[#06371B]/30 hover:bg-[#F4F7F4]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Deals Only</span>
                  </button>

                  {activeCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="text-[11px] font-extrabold text-[#D9F99D] bg-gradient-to-r from-[#06371B] to-[#0D522B] hover:brightness-110 px-3 py-1.5 rounded-xl shadow-xs cursor-pointer"
                    >
                      View All
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl border border-[#D5EBD9] overflow-hidden animate-pulse"
                    >
                      <div className="h-36 sm:h-40 bg-[#E8F7EA]" />
                      <div className="p-3 space-y-2.5">
                        <div className="h-3 w-14 bg-[#E8F7EA] rounded" />
                        <div className="h-4 w-5/6 bg-slate-100 rounded" />
                        <div className="pt-2 flex items-center justify-between">
                          <div className="h-4 w-12 bg-slate-100 rounded" />
                          <div className="h-7 w-14 bg-[#E8F7EA] rounded-xl" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-[#D5EBD9]">
                  <Search className="w-12 h-12 text-[#86C596] mx-auto mb-3" />
                  <h4 className="font-bold text-[#06371B] text-sm">No items found matching search</h4>
                  <p className="text-xs text-[#14532D]/60 mt-1">Try another keyword or select All Categories.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                  {filteredProducts.map((item) => (
                    <ProductCard
                      key={item._id}
                      item={item}
                      shop={item.shop || activeShop}
                      showShopBadge={!activeShop}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default Home;
