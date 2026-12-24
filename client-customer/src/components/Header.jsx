import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  User,
  ChevronDown,
  MapPin,
  Store,
  Star,
  Check,
  Mic,
  X,
  Bell,
  Headphones,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';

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

function resolveSkyKey(mode = 'mint', schedule = DEFAULT_SKY_SCHEDULE) {
  if (!mode || mode === 'mint') return 'mint';
  if (['morning', 'afternoon', 'evening', 'night'].includes(mode)) {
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
  mint: {
    gradient: 'linear-gradient(180deg, #E3F9E7 0%, #EFFCF2 65%, #F8FAF7 100%)',
    statusBarHex: '#E3F9E7',
    darkStatusIcons: true,
    isDarkBg: false,
  },
  morning: {
    gradient: 'linear-gradient(180deg, #EAB308 0%, #FACC15 44%, #FEF08A 92%, #F8FAF7 100%)',
    statusBarHex: '#EAB308',
    darkStatusIcons: true,
    isDarkBg: false,
  },
  afternoon: {
    gradient: 'linear-gradient(180deg, #C2410C 0%, #EA580C 44%, #FDBA74 92%, #F8FAF7 100%)',
    statusBarHex: '#C2410C',
    darkStatusIcons: false,
    isDarkBg: true,
  },
  evening: {
    gradient: 'linear-gradient(180deg, #FB923C 0%, #FDBA74 52%, #FFEDD5 92%, #F8FAF7 100%)',
    statusBarHex: '#FB923C',
    darkStatusIcons: true,
    isDarkBg: false,
  },
  night: {
    gradient: 'linear-gradient(180deg, #10141c 0%, #232833 48%, #64748b 90%, #F8FAF7 100%)',
    statusBarHex: '#10141C',
    darkStatusIcons: false,
    isDarkBg: true,
  },
};

const Header = ({
  search,
  setSearch,
  onOpenProfile,
  onOpenSupport,
  unreadSupportCount = 0,
  notificationCount = 0,
}) => {
  const { user } = useAuth();
  const { location, setShowLocationModal } = useLocation();
  const { shops, activeShop, selectShop } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const [showShopDropdown, setShowShopDropdown] = useState(false);
  const [listening, setListening] = useState(false);
  const [skyKey, setSkyKey] = useState(() =>
    resolveSkyKey(config?.headerSkyMode || 'mint', config?.headerSkySchedule)
  );
  const inputRef = useRef(null);

  useEffect(() => {
    setSkyKey(resolveSkyKey(config?.headerSkyMode || 'mint', config?.headerSkySchedule));
    if (config?.headerSkyMode !== 'auto') return;
    const timer = setInterval(() => {
      setSkyKey(resolveSkyKey(config?.headerSkyMode, config?.headerSkySchedule));
    }, 15000);
    return () => clearInterval(timer);
  }, [config?.headerSkyMode, config?.headerSkySchedule]);

  const theme = SKY_THEMES[skyKey] || SKY_THEMES.mint;

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.setStatusBarTheme) {
        window.BharatAndroid.setStatusBarTheme(theme.statusBarHex, theme.darkStatusIcons);
      }
    } catch {}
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
    : [location.title, location.city].filter(Boolean).join(' - ') || 'Select Location';

  const brandPrefix = config.brandPrefix || 'Bharat';
  const brandSuffix = config.brandSuffix || 'Basket';

  return (
    <header
      className="relative z-40 overflow-visible transition-colors duration-300"
      style={{ background: theme.gradient }}
    >
      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-4 pb-2.5 space-y-2.5">
        {/* ROW 1: Brand Wordmark + Store Picker + Support + Bell */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 select-none">
            <img
              src={config.logoUrl || '/logo.webp'}
              alt={`${brandPrefix}${brandSuffix}`}
              className="w-8 h-8 rounded-xl object-contain shadow-xs"
            />
            <span className="text-[20px] sm:text-[22px] font-black italic tracking-tight leading-none">
              <span className={theme.isDarkBg ? 'text-white' : 'text-[#0B4619]'}>
                {brandPrefix}
              </span>
              <span className="text-[#F97316]">{brandSuffix}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Compact Store Picker Pill */}
            {config.showStoreSelector !== false && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowShopDropdown((v) => !v)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-extrabold transition-all cursor-pointer ${
                    theme.isDarkBg
                      ? 'bg-black/35 border-white/20 text-white'
                      : 'bg-white/90 hover:bg-white border-[#06371B]/10 text-[#06371B] shadow-2xs'
                  }`}
                  title={`Browse partner stores within ${radiusKm}km`}
                >
                  <Store className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <span className="truncate max-w-[85px] sm:max-w-[150px]">
                    {activeShop ? activeShop.name : `${shops.length} Stores`}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
                </button>

                {showShopDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowShopDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-[#06371B]/10 p-3 z-50">
                      <div className="p-2 border-b border-slate-100 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-black text-[#06371B] flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-[#16A34A]" />
                            <span>Stores Within {radiusKm}km</span>
                          </h4>
                          <p className="text-[10px] text-slate-500 font-medium">
                            {activeShop ? 'Showing selected store' : 'Showing all nearby stores'}
                          </p>
                        </div>
                        <span className="text-[10px] font-black bg-[#E9F9EC] text-[#06371B] px-2 py-0.5 rounded-full">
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
                                  ? 'bg-[#E9F9EC] border-[#16A34A] ring-1 ring-[#16A34A]'
                                  : 'bg-white hover:bg-slate-50 border-slate-200/80'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                                    !activeShop ? 'bg-[#16A34A] text-white' : 'bg-[#E9F9EC] text-[#16A34A]'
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
                                  !activeShop ? 'bg-[#16A34A] text-white' : 'bg-slate-100 text-slate-700'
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
                                      ? 'bg-[#E9F9EC] border-[#16A34A] ring-1 ring-[#16A34A]'
                                      : 'bg-white hover:bg-slate-50 border-slate-200/80'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                                        isSelected ? 'bg-[#16A34A] text-white' : 'bg-slate-100 text-slate-700'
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
                                          <span className="text-[#16A34A] font-bold">📍 {shop.distanceKm} km</span>
                                        )}
                                        <span>• ⚡ {shop.deliveryTime || '10-15 mins'}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="shrink-0">
                                    {isSelected ? (
                                      <span className="px-2 py-0.5 rounded-md bg-[#16A34A] text-white text-[10px] font-black flex items-center gap-1">
                                        <Check className="w-3 h-3" />
                                        <span>Active</span>
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-[#16A34A] bg-[#E9F9EC] px-2 py-0.5 rounded-md">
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

            {/* Support Icon Button */}
            {onOpenSupport && (
              <button
                type="button"
                onClick={onOpenSupport}
                aria-label="Customer Support"
                className={`relative p-2 rounded-full transition-colors cursor-pointer ${
                  theme.isDarkBg
                    ? 'text-white hover:bg-white/15'
                    : 'text-[#0B2917] hover:bg-white/80'
                }`}
              >
                <Headphones className="w-5 h-5 stroke-[2]" />
                {unreadSupportCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>
            )}

            {/* Notification Bell */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Notifications & Updates"
              className={`relative p-2 rounded-full transition-colors cursor-pointer ${
                theme.isDarkBg
                  ? 'text-white hover:bg-white/15'
                  : 'text-[#0B2917] hover:bg-white/80'
              }`}
            >
              <Bell className="w-5 h-5 stroke-[2]" />
              {notificationCount > 0 ? (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                  {notificationCount > 9 ? '9+' : notificationCount}
                </span>
              ) : (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-1 ring-white" />
              )}
            </button>
          </div>
        </div>

        {/* ROW 2: Delivery Address White Pill + Circular Mascot/User Avatar */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            className="flex-1 min-w-0 bg-white rounded-full px-3 py-1.5 border border-[#06371B]/[0.08] shadow-[0_2px_8px_rgba(6,55,27,0.05)] flex items-center gap-2.5 text-left cursor-pointer hover:border-[#16A34A]/40 transition-all"
          >
            <span className="w-7 h-7 rounded-full bg-[#E9F9EC] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#16A34A] fill-[#16A34A]/20" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-semibold text-slate-500 leading-none">
                Delivery to
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-xs sm:text-[13px] font-extrabold text-[#0B2917] truncate">
                  {displayAddress}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              </div>
            </div>
          </button>

          {config.showLoginButton !== false && (
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open User Profile"
              className="w-10 h-10 rounded-full border-2 border-[#A7F3D0] bg-[#DCFCE7] overflow-hidden flex items-center justify-center shadow-xs shrink-0 cursor-pointer active:scale-95 transition-transform"
              title={user ? `${user.name} • Profile` : 'Login / Profile'}
            >
              {user ? (
                <span className="text-sm font-black text-[#06371B]">
                  {user.name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                </span>
              ) : (
                <img
                  src="/register-mascot.jpg"
                  alt="Profile"
                  className="w-full h-full object-cover object-top"
                />
              )}
            </button>
          )}
        </div>

        {/* ROW 3: Full-Width Clean Search Bar */}
        <div className="w-full bg-white rounded-2xl shadow-[0_3px_12px_rgba(6,55,27,0.06)] border border-[#06371B]/[0.08] focus-within:border-[#16A34A] focus-within:ring-2 focus-within:ring-[#16A34A]/15 flex items-center px-3.5 py-2.5 gap-2.5 transition-all">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 stroke-[2.2] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={
              config.searchPlaceholder || 'Search for groceries, fruits, vegetables...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
                const el = document.getElementById('customer-products-grid');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            className="flex-1 min-w-0 bg-transparent text-[13px] sm:text-sm text-[#0B2917] font-medium placeholder-slate-400 focus:outline-none"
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
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Voice search"
            className={`p-1 rounded-full transition-colors cursor-pointer shrink-0 ${
              listening ? 'text-rose-600 bg-rose-50 animate-pulse' : 'text-slate-500 hover:text-[#16A34A]'
            }`}
          >
            <Mic className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
