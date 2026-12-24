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
  Compass,
  ArrowRight,
  ShoppingBag,
  Store,
  X,
  Rocket,
  ShieldCheck,
  Percent,
  IndianRupee,
  LayoutGrid,
  Zap,
} from 'lucide-react';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 6, g: 59, b: 26 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

const PRESET_BANNER_COLORS = {
  amber: { c1: '#fbbf24', c2: '#fcd34d', darkText: true },
  emerald: { c1: '#063B1A', c2: '#18863C', darkText: false },
  indigo: { c1: '#4f46e5', c2: '#9333ea', darkText: false },
  rose: { c1: '#f43f5e', c2: '#fb923c', darkText: false },
  dark: { c1: '#0f172a', c2: '#1e293b', darkText: false },
};

function getBannerPresentation(banner) {
  const opacityPct = Math.min(100, Math.max(0, Number(banner?.bgOpacity ?? 100)));
  const alpha = opacityPct / 100;
  let c1;
  let c2;
  let presetDarkText = false;

  if (banner?.theme === 'custom') {
    c1 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColor || '') ? banner.customBgColor : '#063B1A';
    c2 = /^#[0-9a-fA-F]{6}$/.test(banner.customBgColorEnd || '') ? banner.customBgColorEnd : c1;
  } else {
    const preset = PRESET_BANNER_COLORS[banner?.theme] || PRESET_BANNER_COLORS.emerald;
    c1 = preset.c1;
    c2 = preset.c2;
    presetDarkText = preset.darkText;
  }

  const rgb1 = hexToRgb(c1);
  const rgb2 = hexToRgb(c2);
  const style = {
    background: `linear-gradient(125deg, rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha}), rgba(${rgb2.r}, ${rgb2.g}, ${rgb2.b}, ${alpha}))`,
  };

  let useDarkText;
  if (banner?.customTextColor === 'dark') {
    useDarkText = true;
  } else if (banner?.customTextColor === 'light') {
    useDarkText = false;
  } else if (banner?.theme !== 'custom' && opacityPct >= 65) {
    useDarkText = presetDarkText;
  } else {
    const midR = ((rgb1.r + rgb2.r) / 2) * alpha + 248 * (1 - alpha);
    const midG = ((rgb1.g + rgb2.g) / 2) * alpha + 250 * (1 - alpha);
    const midB = ((rgb1.b + rgb2.b) / 2) * alpha + 247 * (1 - alpha);
    const luminance = (0.299 * midR + 0.587 * midG + 0.114 * midB) / 255;
    useDarkText = luminance > 0.6;
  }

  return {
    style,
    useDarkText,
    textClass: useDarkText ? 'text-[#0B2917]' : 'text-white',
    subtitleClass: useDarkText ? 'text-[#0B2917]/80' : 'text-emerald-100/95',
  };
}

function useDealCountdown() {
  const [secsLeft, setSecsLeft] = useState(() => {
    const now = new Date();
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    const diff = Math.max(3600, Math.floor((endOfDay.getTime() - now.getTime()) / 1000));
    return diff;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSecsLeft((prev) => (prev > 1 ? prev - 1 : 86400));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const h = String(Math.floor(secsLeft / 3600)).padStart(2, '0');
  const m = String(Math.floor((secsLeft % 3600) / 60)).padStart(2, '0');
  const s = String(secsLeft % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

const TRUST_FEATURES = [
  { icon: Rocket, title: 'Fast', sub: 'Delivery' },
  { icon: ShieldCheck, title: 'Best', sub: 'Quality' },
  { icon: Percent, title: 'Great', sub: 'Offers' },
  { icon: IndianRupee, title: 'Safe', sub: 'Payments' },
];

const Home = ({
  search,
  setSearch,
  categories = [],
  activeCategory = 'all',
  setActiveCategory = () => {},
  dealsOnly = false,
  setDealsOnly = () => {},
  onOpenCategoriesSheet = () => {},
}) => {
  const { location, setShowLocationModal, presetLocations, updateLocation } = useLocation();
  const { shops, activeShop, selectShop, isServiceAvailable, loadingShops } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const countdown = useDealCountdown();

  // Build hero slides: primary emerald mascot banner + Admin custom promo banners + veggie fresh slide
  const heroSlides = useMemo(() => {
    const adminList = Array.isArray(config?.promoBanners)
      ? config.promoBanners.filter((b) => b && b.active !== false)
      : [];

    const first = adminList[0];
    const primaryHero = {
      id: first?.id || 'hero-main',
      kind: 'hero-emerald',
      imageUrl: '/hero-emerald-banner.jpg',
      badge: first?.badge || 'Daily Essentials',
      title: first?.title || 'Fresh Groceries in 10–30 Minutes',
      ctaText: first?.ctaText || 'Shop Now',
      customBanner: first && first.imageUrl && first.imageUrl !== '/hero-emerald-banner.jpg' ? first : null,
    };

    const veggieHero = {
      id: 'hero-veggies',
      kind: 'hero-veggies',
      imageUrl: '/veggie-cream-banner.jpg',
      title: 'Fresh Fruits & Vegetables',
      subtitle: 'Farm Fresh at Your Doorstep',
      ctaText: 'Shop Now',
      categorySlug: 'vegetables-fruits',
    };

    const extraAdmin = adminList.slice(1).map((b, i) => ({
      id: b.id || `admin-b-${i}`,
      kind: 'admin-custom',
      customBanner: b,
    }));

    return [primaryHero, veggieHero, ...extraAdmin];
  }, [config?.promoBanners]);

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
  const [failedCatIds, setFailedCatIds] = useState({});
  const deferredSearch = useDeferredValue(search);

  const safeBannerIndex = heroSlides.length > 0 ? bannerIndex % heroSlides.length : 0;

  useEffect(() => {
    if (heroSlides.length <= 1) {
      setBannerIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  // Fetch products (Stale-While-Revalidate)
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

  const bestDealProducts = useMemo(() => {
    const discounted = allProducts.filter((it) => it.discountPrice && it.discountPrice < it.price);
    const list = discounted.length > 0 ? discounted : allProducts;
    return list.slice(0, 10);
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

  const categoryGridItems = useMemo(() => categories.slice(0, 7), [categories]);

  const scrollToGrid = () => {
    const el = document.getElementById('customer-products-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pt-2.5 sm:pt-4 space-y-4 sm:space-y-5 pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-4 sm:space-y-5">
        {/* 1. HERO PROMOTIONAL CAROUSEL (Matches Mockup Exact Layout) */}
        {config.showBanner !== false && heroSlides.length > 0 && !search.trim() && (
          <div>
            <div
              className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_6px_22px_rgba(6,55,27,0.12)]"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartXRef.current === null || heroSlides.length <= 1) return;
                const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
                const diff = touchStartXRef.current - endX;
                if (Math.abs(diff) > 40) {
                  setBannerIndex((prev) =>
                    diff > 0
                      ? (prev + 1) % heroSlides.length
                      : (prev - 1 + heroSlides.length) % heroSlides.length
                  );
                }
                touchStartXRef.current = null;
              }}
            >
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${safeBannerIndex * 100}%)` }}
              >
                {heroSlides.map((slide, idx) => {
                  if (slide.kind === 'hero-emerald' && !slide.customBanner) {
                    return (
                      <div
                        key={slide.id}
                        className="w-full shrink-0 relative h-44 sm:h-56 md:h-64 overflow-hidden bg-[#063B1A]"
                      >
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover object-right"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#063B1A] via-[#063B1A]/75 to-transparent" />
                        <div className="absolute inset-0 p-4 sm:p-7 flex flex-col justify-center items-start max-w-[66%] sm:max-w-[58%] space-y-2 sm:space-y-3">
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[#84CC16] text-white text-[10px] sm:text-xs font-extrabold tracking-wide shadow-xs">
                            {slide.badge}
                          </span>
                          <h2 className="text-[19px] sm:text-3xl font-black text-white leading-[1.15] tracking-tight">
                            Fresh Groceries
                            <br />
                            in <span className="text-[#D9F99D]">10–30 Minutes</span>
                          </h2>
                          <button
                            type="button"
                            onClick={scrollToGrid}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white hover:bg-[#F2FBF4] text-[#06371B] text-[11px] sm:text-xs font-black shadow-md transition-transform active:scale-95 cursor-pointer"
                          >
                            <span>{slide.ctaText || 'Shop Now'}</span>
                            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (slide.kind === 'hero-veggies') {
                    return (
                      <div
                        key={slide.id}
                        className="w-full shrink-0 relative h-44 sm:h-56 md:h-64 overflow-hidden bg-[#FDF4E7]"
                      >
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover object-right"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#FDF4E7] via-[#FDF4E7]/80 to-transparent" />
                        <div className="absolute inset-0 p-4 sm:p-7 flex flex-col justify-center items-start max-w-[65%] space-y-2 sm:space-y-3">
                          <h2 className="text-lg sm:text-2xl font-black text-[#0B2917] leading-tight">
                            {slide.title}
                          </h2>
                          <p className="text-xs sm:text-sm font-semibold text-[#3E5645]">
                            {slide.subtitle}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCategory(slide.categorySlug || 'vegetables-fruits');
                              setTimeout(scrollToGrid, 60);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:py-2 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] sm:text-xs font-black shadow-md transition-transform active:scale-95 cursor-pointer"
                          >
                            <span>Shop Now</span>
                            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const b = slide.customBanner;
                  const presentation = getBannerPresentation(b);
                  const isImageBanner = b?.bannerType === 'image' && Boolean(String(b?.imageUrl || '').trim());

                  if (isImageBanner) {
                    return (
                      <div
                        key={slide.id || idx}
                        style={presentation.style}
                        className="w-full shrink-0 h-44 sm:h-56 md:h-64 relative flex items-center justify-center overflow-hidden"
                      >
                        <img
                          src={b.imageUrl}
                          alt={b.title || 'Promo Offer'}
                          className={`w-full h-full block ${
                            b.imageFit === 'contain' ? 'object-contain p-1.5' : 'object-cover'
                          }`}
                        />
                        {String(b.ctaText || '').trim() && (
                          <button
                            type="button"
                            onClick={scrollToGrid}
                            className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#06371B] font-black text-xs shadow-md cursor-pointer"
                          >
                            <span>{b.ctaText}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={slide.id || idx}
                      style={presentation.style}
                      className={`w-full shrink-0 h-44 sm:h-56 md:h-64 ${presentation.textClass} p-5 sm:p-7 flex flex-col justify-center items-start space-y-2`}
                    >
                      {b?.badge && (
                        <span className="px-3 py-0.5 rounded-full bg-[#84CC16] text-white font-extrabold text-[10px] uppercase tracking-wide">
                          {b.badge}
                        </span>
                      )}
                      {b?.title && (
                        <h2 className="text-xl sm:text-3xl font-black leading-tight max-w-md">
                          {b.title}
                        </h2>
                      )}
                      {b?.subtitle && (
                        <p className={`text-xs sm:text-sm font-semibold max-w-md ${presentation.subtitleClass}`}>
                          {b.subtitle}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Carousel Dots */}
            {heroSlides.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-2.5">
                {heroSlides.map((s, i) => (
                  <button
                    key={s.id || i}
                    type="button"
                    onClick={() => setBannerIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === safeBannerIndex ? 'w-5 bg-[#16A34A]' : 'w-1.5 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. 4-ICON TRUST STRIP (Fast Delivery | Best Quality | Great Offers | Safe Payments) */}
        {!search.trim() && (
          <div className="bg-white rounded-2xl border border-[#06371B]/[0.07] shadow-[0_2px_10px_rgba(6,55,27,0.03)] px-2 py-2.5 grid grid-cols-4 gap-1">
            {TRUST_FEATURES.map((feat) => {
              const IconComp = feat.icon;
              return (
                <div key={feat.title} className="flex flex-col items-center text-center gap-1">
                  <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#E9F9EC] flex items-center justify-center">
                    <IconComp className="w-4 h-4 text-[#16A34A] stroke-[2.25]" />
                  </span>
                  <span className="text-[10.5px] sm:text-xs font-bold text-[#0B2917] leading-[1.15]">
                    {feat.title}
                    <br />
                    <span className="text-slate-600 font-semibold">{feat.sub}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* SERVICE UNAVAILABLE CHECK */}
        {!loading && (!isServiceAvailable || shops.length === 0) ? (
          <div className="bg-white rounded-3xl p-6 sm:p-10 text-center border border-rose-200 shadow-lg max-w-2xl mx-auto my-4 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase">
                OUT OF {radiusKm}KM DELIVERY RADIUS
              </span>
              <h3 className="text-lg sm:text-xl font-black text-[#0B2917] mt-2">
                Service Not Available On This Location
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 max-w-md mx-auto">
                No verified partner store was found within {radiusKm} km of{' '}
                <strong>{location.title}</strong>.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>Change Delivery Location</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const cp =
                    presetLocations.find((l) => l.title.includes('Connaught Place')) ||
                    presetLocations[0];
                  if (cp) updateLocation(cp);
                }}
                className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#16A34A]" />
                <span>Try Connaught Place (&lt; 1 km)</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 3. SHOP BY CATEGORY (4x2 Grid matching mockup + View All ->) */}
            {config.showCategoriesBar !== false && !search.trim() && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] sm:text-lg font-black text-[#0B2917] tracking-tight">
                    Shop by Category
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenCategoriesSheet}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#16A34A] hover:underline cursor-pointer"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {categoryGridItems.map((cat) => {
                    const isSelected = activeCategory === cat.slug;
                    const imgBroken = Boolean(failedCatIds[cat._id]);
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => {
                          setActiveCategory(isSelected ? 'all' : cat.slug);
                          setTimeout(scrollToGrid, 60);
                        }}
                        className={`rounded-2xl p-2 flex flex-col items-center text-center transition-all cursor-pointer active:scale-95 border ${
                          isSelected
                            ? 'bg-[#E9F9EC] border-[#16A34A] shadow-sm'
                            : 'bg-white hover:bg-[#F5FBF6] border-[#06371B]/[0.07] shadow-[0_2px_8px_rgba(6,55,27,0.03)]'
                        }`}
                      >
                        <div className="w-full aspect-square rounded-xl bg-[#F4FBF5] overflow-hidden flex items-center justify-center mb-1.5">
                          {cat.image && !imgBroken ? (
                            <img
                              src={cat.image}
                              alt={cat.name}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedCatIds((prev) => ({ ...prev, [cat._id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ShoppingBag className="w-6 h-6 text-[#16A34A]" />
                          )}
                        </div>
                        <span className="text-[10.5px] sm:text-xs font-bold text-[#0B2917] leading-tight line-clamp-2 min-h-[26px] flex items-center">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}

                  {/* 8th Tile: All Categories (4 green squares icon matching mockup) */}
                  <button
                    type="button"
                    onClick={onOpenCategoriesSheet}
                    className={`rounded-2xl p-2 flex flex-col items-center text-center transition-all cursor-pointer active:scale-95 border ${
                      activeCategory === 'all'
                        ? 'bg-white hover:bg-[#F5FBF6] border-[#06371B]/[0.07] shadow-[0_2px_8px_rgba(6,55,27,0.03)]'
                        : 'bg-[#E9F9EC] border-[#16A34A]'
                    }`}
                  >
                    <div className="w-full aspect-square rounded-xl bg-[#E9F9EC] flex items-center justify-center mb-1.5">
                      <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8 text-[#16A34A] fill-[#16A34A]/20" />
                    </div>
                    <span className="text-[10.5px] sm:text-xs font-bold text-[#0B2917] leading-tight min-h-[26px] flex items-center">
                      All Categories
                    </span>
                  </button>
                </div>
              </section>
            )}

            {/* 4. TODAY'S BEST DEALS + LIVE COUNTDOWN + HORIZONTAL CARDS */}
            {!search.trim() && bestDealProducts.length > 0 && (
              <section id="todays-best-deals" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[16px] sm:text-lg font-black text-[#0B2917] tracking-tight">
                    Today&apos;s Best Deals
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF1F2] border border-rose-200 text-[#E11D48] text-[10.5px] font-extrabold tabular-nums">
                    <Clock className="w-3 h-3" />
                    <span>Ends in {countdown}</span>
                  </span>
                </div>

                <div className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-1 no-scrollbar">
                  {bestDealProducts.map((item) => (
                    <div key={`deal-${item._id}`} className="w-[140px] sm:w-[165px] shrink-0">
                      <ProductCard
                        item={item}
                        shop={item.shop || activeShop}
                        showShopBadge={false}
                        compact
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. FLASH SALE & BIG SAVINGS BANNERS (Matches Both Screens of Mockup) */}
            {!search.trim() && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Vibrant Green Flash Sale Banner with Orange % Bag */}
                <div className="relative rounded-2xl overflow-hidden h-32 sm:h-36 shadow-[0_6px_18px_rgba(22,163,74,0.18)] bg-[#0F7B2D]">
                  <img
                    src="/flash-sale-banner.jpg"
                    alt="Flash Sale"
                    className="w-full h-full object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0F7B2D] via-[#0F7B2D]/70 to-transparent" />
                  <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-center items-start space-y-1.5 max-w-[65%]">
                    <div className="flex items-center gap-1.5 text-white">
                      <Zap className="w-5 h-5 text-amber-300 fill-amber-300 shrink-0" />
                      <h4 className="text-lg sm:text-xl font-black italic tracking-tight leading-none">
                        Flash Sale
                      </h4>
                    </div>
                    <p className="text-[11px] sm:text-xs font-semibold text-emerald-100">
                      Limited Time Offers
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDealsOnly(true);
                        setActiveCategory('all');
                        setTimeout(scrollToGrid, 60);
                      }}
                      className="mt-1 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white text-[#06371B] text-[11px] font-black shadow-sm cursor-pointer active:scale-95 transition-transform"
                    >
                      <span>Shop Now</span>
                      <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </div>
                </div>

                {/* Golden Big Savings Daily Needs Banner */}
                <button
                  type="button"
                  onClick={() => {
                    setDealsOnly(true);
                    setActiveCategory('all');
                    setTimeout(scrollToGrid, 60);
                  }}
                  className="relative rounded-2xl overflow-hidden h-32 sm:h-36 shadow-sm bg-gradient-to-r from-[#FFF6D6] via-[#FFE58F] to-[#FBBF24] p-4 sm:p-5 flex items-center justify-between text-left cursor-pointer active:scale-[0.99] transition-transform"
                >
                  <div className="space-y-1 max-w-[60%]">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#B45309]/15 text-[#92400E] text-[9.5px] font-black uppercase tracking-wide">
                      Daily Saver
                    </span>
                    <h4 className="text-base sm:text-lg font-black text-[#451A03] leading-tight">
                      Big Savings on Your Daily Needs
                    </h4>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white flex flex-col items-center justify-center shadow-lg border-2 border-white/80 -rotate-6">
                      <span className="text-[9px] font-bold uppercase leading-none">Up to</span>
                      <span className="text-sm sm:text-base font-black leading-tight">50% OFF</span>
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* 6. ALL PRODUCTS / FILTERED GRID */}
            <div id="customer-products-grid" className="pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-[16px] sm:text-lg text-[#0B2917] tracking-tight capitalize">
                    {activeCategory === 'all'
                      ? dealsOnly
                        ? 'Discounted Deals'
                        : String(config?.productsSectionTitle || '').trim() || 'Fresh Picks For You'
                      : activeCategory.replace(/-/g, ' ')}
                  </h3>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E9F9EC] text-[#06371B] border border-[#16A34A]/20">
                    {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeShop && (
                    <button
                      type="button"
                      onClick={() => selectShop(null)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#E9F9EC] text-[#06371B] border border-[#16A34A]/30 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Store className="w-3 h-3 text-[#16A34A]" />
                      <span className="max-w-[120px] truncate">{activeShop.name}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDealsOnly((prev) => !prev)}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                      dealsOnly
                        ? 'bg-[#16A34A] text-white border-[#16A34A]'
                        : 'bg-white text-[#0B2917] border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Deals Only</span>
                  </button>

                  {activeCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="text-[11px] font-extrabold text-white bg-[#06371B] px-3 py-1 rounded-full cursor-pointer"
                    >
                      View All
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl border border-[#06371B]/[0.07] p-2.5 animate-pulse space-y-2"
                    >
                      <div className="h-28 bg-[#E9F9EC] rounded-xl" />
                      <div className="h-3.5 w-4/5 bg-slate-100 rounded" />
                      <div className="h-3 w-1/2 bg-slate-100 rounded" />
                      <div className="flex items-center justify-between pt-1">
                        <div className="h-4 w-10 bg-slate-100 rounded" />
                        <div className="h-7 w-7 bg-[#E9F9EC] rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-[#06371B]/[0.08]">
                  <Search className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
                  <h4 className="font-bold text-[#0B2917] text-sm">No items found matching search</h4>
                  <p className="text-xs text-slate-400 mt-1">Try another keyword or clear filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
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
