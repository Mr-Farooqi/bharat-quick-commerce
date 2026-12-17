import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  User,
  ChevronDown,
  Clock,
  LogOut,
  ShoppingBag,
  Store,
  Star,
  Check,
  Mic,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';
import CategoryBar from './CategoryBar';

const DEFAULT_SKY_SCHEDULE = {
  morningStart: '05:00',
  afternoonStart: '12:00',
  eveningStart: '17:00',
  nightStart: '20:00',
};

function parseTimeToMinutes(hhmm, fallback) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
  if (match) {
    return Number(match[1]) * 60 + Number(match[2]);
  }
  const fbMatch = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(fallback);
  return fbMatch ? Number(fbMatch[1]) * 60 + Number(fbMatch[2]) : 0;
}

/**
 * Resolves the active time-of-day key based on device local time + Admin schedule (or Admin override).
 * Default schedule:
 * - Morning   (05:00 - 11:59): Yellowish sky
 * - Afternoon (12:00 - 16:59): Orange sky
 * - Evening   (17:00 - 19:59): Light Orange sky
 * - Night     (20:00 - 04:59): Dark Gray sky
 */
function resolveSkyKey(mode = 'auto', schedule = DEFAULT_SKY_SCHEDULE) {
  if (mode && ['morning', 'afternoon', 'evening', 'night'].includes(mode)) {
    return mode;
  }
  const merged = { ...DEFAULT_SKY_SCHEDULE, ...(schedule || {}) };
  const phases = [
    { key: 'morning', startMins: parseTimeToMinutes(merged.morningStart, '05:00') },
    { key: 'afternoon', startMins: parseTimeToMinutes(merged.afternoonStart, '12:00') },
    { key: 'evening', startMins: parseTimeToMinutes(merged.eveningStart, '17:00') },
    { key: 'night', startMins: parseTimeToMinutes(merged.nightStart, '20:00') },
  ].sort((a, b) => a.startMins - b.startMins);

  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  let active = phases[phases.length - 1].key;
  for (const phase of phases) {
    if (nowMins >= phase.startMins) {
      active = phase.key;
    }
  }
  return active;
}

const SKY_THEMES = {
  morning: {
    gradient: 'linear-gradient(180deg, #EAB308 0%, #FACC15 44%, #FDE047 76%, #FEF08A 94%, rgba(255,255,255,0.92) 100%)',
    statusBarHex: '#EAB308',
    darkStatusIcons: true,
    isDarkBg: false,
    skylineFill: 'rgba(133, 77, 14, 0.14)',
  },
  afternoon: {
    gradient: 'linear-gradient(180deg, #C2410C 0%, #EA580C 44%, #F97316 74%, #FDBA74 94%, rgba(255,255,255,0.92) 100%)',
    statusBarHex: '#C2410C',
    darkStatusIcons: false,
    isDarkBg: true,
    skylineFill: 'rgba(124, 45, 18, 0.20)',
  },
  evening: {
    gradient: 'linear-gradient(180deg, #FB923C 0%, #FDBA74 46%, #FED7AA 76%, #FFEDD5 94%, rgba(255,255,255,0.92) 100%)',
    statusBarHex: '#FB923C',
    darkStatusIcons: true,
    isDarkBg: false,
    skylineFill: 'rgba(154, 52, 18, 0.14)',
  },
  night: {
    gradient: 'linear-gradient(180deg, #10141c 0%, #232833 42%, #525965 72%, #9aa1ac 92%, rgba(255,255,255,0.92) 100%)',
    statusBarHex: '#10141C',
    darkStatusIcons: false,
    isDarkBg: true,
    skylineFill: 'rgba(15, 23, 42, 0.22)',
  },
};

const Header = ({
  search,
  setSearch,
  onOpenLogin,
  onOpenOrders,
  showCategories = false,
  categories = [],
  activeCategory = 'all',
  setActiveCategory = () => {},
}) => {
  const { user, logout } = useAuth();
  const { location, setShowLocationModal } = useLocation();
  const { shops, activeShop, selectShop } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showShopDropdown, setShowShopDropdown] = useState(false);
  const [listening, setListening] = useState(false);
  const [skyKey, setSkyKey] = useState(() =>
    resolveSkyKey(config?.headerSkyMode, config?.headerSkySchedule)
  );
  const inputRef = useRef(null);

  // Sync sky theme immediately on Admin override/schedule change or every 15s on device clock change
  useEffect(() => {
    setSkyKey(resolveSkyKey(config?.headerSkyMode, config?.headerSkySchedule));
    const timer = setInterval(() => {
      setSkyKey(resolveSkyKey(config?.headerSkyMode, config?.headerSkySchedule));
    }, 15000);
    return () => clearInterval(timer);
  }, [config?.headerSkyMode, config?.headerSkySchedule]);

  const theme = SKY_THEMES[skyKey] || SKY_THEMES.night;

  // Keep native Android status bar color matched to the active sky theme
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.setStatusBarTheme) {
        window.BharatAndroid.setStatusBarTheme(theme.statusBarHex, theme.darkStatusIcons);
      }
    } catch {
      // ignore on web
    }
  }, [theme.statusBarHex, theme.darkStatusIcons]);

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      inputRef.current?.focus();
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) setSearch(transcript);
        setListening(false);
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      inputRef.current?.focus();
    }
  };

  const displayAddress = location.gali
    ? `${location.gali}, ${location.area || location.city}`
    : [location.title, location.city].filter(Boolean).join(', ');

  const textPrimary = theme.isDarkBg ? 'text-white' : 'text-slate-950';
  const textMuted = theme.isDarkBg ? 'text-white/95' : 'text-slate-900/90';
  const pillSurface = theme.isDarkBg
    ? 'bg-black/45 hover:bg-black/65 border-white/20 text-white'
    : 'bg-white/65 hover:bg-white/85 border-slate-900/15 text-slate-900';

  return (
    <header
      className="relative z-40 overflow-visible transition-colors duration-300"
      style={{ background: theme.gradient }}
    >
      {/* Dynamic Time-of-Day Sky SVG (Sun/Moon, Clouds/Stars, City Skyline) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <svg
          className="w-full h-full opacity-65"
          viewBox="0 0 400 210"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          {skyKey === 'night' && (
            <>
              <circle cx="328" cy="48" r="14" fill="rgba(226, 232, 240, 0.35)" />
              <circle cx="328" cy="48" r="22" fill="rgba(226, 232, 240, 0.08)" />
              <circle cx="62" cy="18" r="1.1" fill="#ffffff" opacity="0.7" />
              <circle cx="145" cy="28" r="1.4" fill="#ffffff" opacity="0.8" />
              <circle cx="222" cy="14" r="1.2" fill="#ffffff" opacity="0.75" />
              <circle cx="285" cy="36" r="1" fill="#ffffff" opacity="0.6" />
              <circle cx="368" cy="24" r="1.3" fill="#ffffff" opacity="0.85" />
              <circle cx="95" cy="52" r="0.9" fill="#ffffff" opacity="0.5" />
              <circle cx="195" cy="44" r="1" fill="#ffffff" opacity="0.6" />
            </>
          )}

          {skyKey === 'morning' && (
            <>
              {/* Bright Morning Rising Sun & Soft Glow */}
              <circle cx="324" cy="52" r="16" fill="rgba(255, 255, 255, 0.65)" />
              <circle cx="324" cy="52" r="28" fill="rgba(255, 255, 255, 0.22)" />
              <circle cx="324" cy="52" r="40" fill="rgba(255, 255, 255, 0.09)" />
              {/* Soft Morning Clouds */}
              <ellipse cx="115" cy="44" rx="28" ry="8" fill="rgba(255, 255, 255, 0.32)" />
              <ellipse cx="235" cy="32" rx="22" ry="6" fill="rgba(255, 255, 255, 0.26)" />
            </>
          )}

          {skyKey === 'afternoon' && (
            <>
              {/* High Radiant Afternoon Sun & Soft Clouds */}
              <circle cx="320" cy="38" r="15" fill="rgba(254, 240, 138, 0.55)" />
              <circle cx="320" cy="38" r="26" fill="rgba(254, 240, 138, 0.18)" />
              <ellipse cx="135" cy="38" rx="30" ry="8" fill="rgba(255, 255, 255, 0.22)" />
              <ellipse cx="255" cy="58" rx="24" ry="7" fill="rgba(255, 255, 255, 0.18)" />
            </>
          )}

          {skyKey === 'evening' && (
            <>
              {/* Warm Sunset Orb Near Horizon */}
              <circle cx="325" cy="78" r="18" fill="rgba(255, 255, 255, 0.55)" />
              <circle cx="325" cy="78" r="32" fill="rgba(255, 237, 213, 0.28)" />
              <ellipse cx="120" cy="48" rx="32" ry="7" fill="rgba(255, 255, 255, 0.25)" />
              {/* Evening Birds Silhouette */}
              <path d="M240 42 Q245 36 250 42 Q255 36 260 42" stroke="rgba(124, 45, 18, 0.35)" strokeWidth="1.4" fill="none" />
              <path d="M268 33 Q272 28 276 33 Q280 28 284 33" stroke="rgba(124, 45, 18, 0.3)" strokeWidth="1.2" fill="none" />
            </>
          )}

          {/* City Skyline Silhouette */}
          <path
            d="M0 165 L0 128 L22 128 L22 115 L44 115 L44 134 L62 134 L62 106 L88 106 L88 130 L114 130 L114 112 L138 112 L138 136 L165 136 L165 100 L195 100 L195 132 L224 132 L224 114 L254 114 L254 138 L282 138 L282 104 L310 104 L310 128 L336 128 L336 112 L364 112 L364 130 L400 130 L400 165 Z"
            fill={theme.skylineFill}
          />
        </svg>
      </div>

      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-4 pb-2">
        {/* Top Row: Brand "BharatBasket in" + Store Switcher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 select-none">
            <img
              src={config.logoUrl || '/logo.webp'}
              alt={`${config.brandPrefix}${config.brandSuffix}`}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain shadow-md"
            />
            <span className={`text-sm sm:text-base font-extrabold tracking-tight ${textPrimary}`}>
              {config.brandPrefix}
              {config.brandSuffix} <span className="font-bold opacity-90">in</span>
            </span>
          </div>

          {/* Right: Compact Store Selector Pill */}
          {config.showStoreSelector !== false && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowShopDropdown(!showShopDropdown)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold backdrop-blur-sm transition-all cursor-pointer ${pillSurface}`}
                title={`Browse partner stores within ${radiusKm}km`}
              >
                <Store className={`w-3 h-3 shrink-0 ${theme.isDarkBg ? 'text-emerald-400' : 'text-emerald-700'}`} />
                <span className="truncate max-w-[115px] sm:max-w-[180px]">
                  {activeShop ? activeShop.name : `All Stores (${shops.length})`}
                </span>
                <span
                  className={`text-[9px] font-black px-1 rounded ${
                    theme.isDarkBg
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-emerald-700/15 text-emerald-900'
                  }`}
                >
                  &le;{radiusKm}km
                </span>
                <ChevronDown className="w-3 h-3 opacity-80 shrink-0" />
              </button>

              {showShopDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowShopDropdown(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-2 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Stores Delivering to You (&le; {radiusKm}km)</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 font-medium">
                          {activeShop
                            ? 'Showing selected store • Switch or view all stores'
                            : 'Showing all nearby stores • Pick 1 store to filter'}
                        </p>
                      </div>
                      <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {shops.length} Found
                      </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-1.5 py-2">
                      {shops.length === 0 ? (
                        <div className="py-6 text-center text-slate-400">
                          <Store className="w-8 h-8 mx-auto mb-1 opacity-50" />
                          <p className="text-xs font-bold">No stores found within {radiusKm}km</p>
                        </div>
                      ) : (
                        <>
                          <div
                            onClick={() => {
                              selectShop(null);
                              setShowShopDropdown(false);
                            }}
                            className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 text-left ${
                              !activeShop
                                ? 'bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-500'
                                : 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-emerald-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                                  !activeShop
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                <Store className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 truncate">
                                  Default • All Stores ({shops.length})
                                </p>
                                <p className="text-[10px] text-slate-500 font-medium truncate">
                                  Show products from every nearby store
                                </p>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-lg shrink-0 ${
                                !activeShop
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {!activeShop ? 'Active' : 'Default'}
                            </span>
                          </div>

                          {shops.map((shop) => {
                          const isSelected = activeShop?._id === shop._id;
                          return (
                            <div
                              key={shop._id}
                              onClick={() => {
                                selectShop(shop);
                                setShowShopDropdown(false);
                              }}
                              className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 text-left ${
                                isSelected
                                  ? 'bg-emerald-50/90 border-emerald-500 ring-1 ring-emerald-500'
                                  : 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  <Store className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-xs font-extrabold text-slate-900 truncate">
                                      {shop.name}
                                    </p>
                                    {shop.rating && (
                                      <span className="text-[9px] font-bold px-1.5 rounded bg-amber-100 text-amber-900 flex items-center gap-0.5">
                                        <Star className="w-2 h-2 fill-amber-500 text-amber-500" />
                                        {shop.rating}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-slate-500 font-medium truncate">
                                    {shop.address?.street}, {shop.address?.city}
                                  </p>
                                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                    {shop.distanceKm && (
                                      <span className="text-blue-600 font-bold">📍 {shop.distanceKm} km</span>
                                    )}
                                    <span>• ⚡ {shop.deliveryTime || '10-15 mins'}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="shrink-0">
                                {isSelected ? (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    <span>Active</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md hover:bg-emerald-100">
                                    Select
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Middle Row: Big Delivery Minutes + 24/7 Pill + User Avatar */}
        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className={`text-2xl sm:text-3xl font-black tracking-tight leading-none ${textPrimary}`}>
                {config.deliveryAvgMins || '10'} minutes
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold shadow-xs ${
                  theme.isDarkBg
                    ? 'bg-amber-950/65 border-amber-500/35 text-amber-300'
                    : 'bg-slate-900/15 border-slate-900/20 text-slate-950'
                }`}
              >
                <Clock className={`w-3 h-3 ${theme.isDarkBg ? 'text-amber-400' : 'text-slate-900'}`} />
                <span>24/7</span>
              </span>
            </div>

            {/* Address Row (Clickable for Location Modal) */}
            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className={`mt-1 flex items-center gap-1 text-left text-xs sm:text-sm font-medium transition-colors max-w-full cursor-pointer group ${textMuted}`}
            >
              <span className="truncate max-w-[260px] sm:max-w-md">{displayAddress}</span>
              <ChevronDown className="w-4 h-4 shrink-0 group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>

          {/* Circular User Account / Login Button */}
          {config.showLoginButton !== false && (
            <div className="relative shrink-0">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border font-black flex items-center justify-center shadow-lg backdrop-blur-sm transition-all cursor-pointer ${
                      theme.isDarkBg
                        ? 'bg-black/55 hover:bg-black/75 border-white/25 text-white'
                        : 'bg-slate-950/85 hover:bg-slate-950 border-slate-900/20 text-yellow-400'
                    }`}
                    title={user.name}
                  >
                    <span className="text-sm font-black text-yellow-400">
                      {user.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                    </span>
                  </button>

                  {showUserDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowUserDropdown(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                        <div className="p-2 border-b border-slate-100">
                          <p className="text-xs font-black text-slate-900 truncate">{user.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                        </div>
                        <button
                          onClick={() => {
                            setShowUserDropdown(false);
                            onOpenOrders();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                          <span>My Orders</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowUserDropdown(false);
                            logout();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  aria-label="Login"
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center shadow-lg backdrop-blur-sm transition-all cursor-pointer ${
                    theme.isDarkBg
                      ? 'bg-black/55 hover:bg-black/75 border-white/25 text-white'
                      : 'bg-slate-950/85 hover:bg-slate-950 border-slate-900/20 text-white'
                  }`}
                >
                  <User className="w-5 h-5 text-white fill-white/90" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Full-Width Rounded White Search Bar with Voice Mic */}
        <div className="mt-3.5">
          <div className="w-full bg-white rounded-2xl shadow-[0_6px_20px_rgba(15,23,42,0.12)] border border-slate-200/80 flex items-center px-3.5 py-2.5 sm:py-3 gap-2.5">
            <Search className="w-5 h-5 text-slate-900 stroke-[2.25] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              placeholder={config.searchPlaceholder || 'Search "milk", "lays", "onions"...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                  const el = document.getElementById('customer-products-grid');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 font-medium placeholder-slate-500 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-1 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <div className="h-5 w-px bg-slate-200 shrink-0" />
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label="Voice search"
              className={`p-1 rounded-full transition-colors cursor-pointer shrink-0 ${
                listening
                  ? 'text-rose-600 bg-rose-50 animate-pulse'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Mic className="w-4 h-4 stroke-[2.25]" />
            </button>
          </div>
        </div>
      </div>

      {/* Transparent Category Bar extending the Header Sky Time Theme */}
      {showCategories && config.showCategoriesBar !== false && (
        <CategoryBar
          transparent
          categories={categories}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />
      )}
    </header>
  );
};

export default Header;
