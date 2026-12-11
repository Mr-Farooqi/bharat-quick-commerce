import React, { useState, useRef } from 'react';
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

const Header = ({ search, setSearch, onOpenLogin, onOpenOrders }) => {
  const { user, logout } = useAuth();
  const { location, setShowLocationModal } = useLocation();
  const { shops, activeShop, selectShop } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showShopDropdown, setShowShopDropdown] = useState(false);
  const [listening, setListening] = useState(false);
  const inputRef = useRef(null);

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

  return (
    <header
      className="relative z-40 overflow-visible"
      style={{
        background:
          'linear-gradient(180deg, #10141c 0%, #232833 44%, #6a717d 82%, #ffffff 100%)',
      }}
    >
      {/* Night-Sky Atmospheric Stars, Moon & City Skyline Overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <svg
          className="w-full h-full opacity-60"
          viewBox="0 0 400 210"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Soft Glowing Moon */}
          <circle cx="328" cy="48" r="14" fill="rgba(226, 232, 240, 0.35)" />
          <circle cx="328" cy="48" r="22" fill="rgba(226, 232, 240, 0.08)" />

          {/* Twinkling Stars */}
          <circle cx="62" cy="18" r="1.1" fill="#ffffff" opacity="0.7" />
          <circle cx="145" cy="28" r="1.4" fill="#ffffff" opacity="0.8" />
          <circle cx="222" cy="14" r="1.2" fill="#ffffff" opacity="0.75" />
          <circle cx="285" cy="36" r="1" fill="#ffffff" opacity="0.6" />
          <circle cx="368" cy="24" r="1.3" fill="#ffffff" opacity="0.85" />
          <circle cx="95" cy="52" r="0.9" fill="#ffffff" opacity="0.5" />
          <circle cx="195" cy="44" r="1" fill="#ffffff" opacity="0.6" />

          {/* Faint City Skyline Silhouette */}
          <path
            d="M0 165 L0 128 L22 128 L22 115 L44 115 L44 134 L62 134 L62 106 L88 106 L88 130 L114 130 L114 112 L138 112 L138 136 L165 136 L165 100 L195 100 L195 132 L224 132 L224 114 L254 114 L254 138 L282 138 L282 104 L310 104 L310 128 L336 128 L336 112 L364 112 L364 130 L400 130 L400 165 Z"
            fill="rgba(15, 23, 42, 0.22)"
          />
        </svg>
      </div>

      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-4 pb-3">
        {/* Top Row: Brand "BharatBasket in" + Store Switcher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 select-none">
            <img
              src={config.logoUrl || '/logo.webp'}
              alt={`${config.brandPrefix}${config.brandSuffix}`}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain shadow-md"
            />
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-white drop-shadow-xs">
              {config.brandPrefix}
              {config.brandSuffix} <span className="font-bold text-white/95">in</span>
            </span>
          </div>

          {/* Right: Compact Store Selector Pill */}
          {config.showStoreSelector !== false && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowShopDropdown(!showShopDropdown)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 hover:bg-black/65 border border-white/20 text-white text-[11px] font-bold backdrop-blur-sm transition-all cursor-pointer"
                title={`Browse partner stores within ${radiusKm}km`}
              >
                <Store className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate max-w-[115px] sm:max-w-[180px]">
                  {activeShop ? activeShop.name : `${shops.length} Stores`}
                </span>
                <span className="text-[9px] font-black px-1 rounded bg-emerald-500/25 text-emerald-300">
                  &le;{radiusKm}km
                </span>
                <ChevronDown className="w-3 h-3 text-white/80 shrink-0" />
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
                          Select a store to order its exclusive fresh stock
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
                        shops.map((shop) => {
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
                        })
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
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none">
                {config.deliveryAvgMins || '10'} minutes
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-950/65 border border-amber-500/35 text-amber-300 text-[11px] font-extrabold shadow-xs">
                <Clock className="w-3 h-3 text-amber-400" />
                <span>24/7</span>
              </span>
            </div>

            {/* Address Row (Clickable for Location Modal) */}
            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="mt-1 flex items-center gap-1 text-left text-xs sm:text-sm font-medium text-white/95 hover:text-white transition-colors max-w-full cursor-pointer group"
            >
              <span className="truncate max-w-[260px] sm:max-w-md">{displayAddress}</span>
              <ChevronDown className="w-4 h-4 text-white/90 shrink-0 group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>

          {/* Circular Dark Frosted User Account / Login Button */}
          {config.showLoginButton !== false && (
            <div className="relative shrink-0">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/75 border border-white/25 text-white font-black flex items-center justify-center shadow-lg backdrop-blur-sm transition-all cursor-pointer"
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
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/75 border border-white/25 text-white flex items-center justify-center shadow-lg backdrop-blur-sm transition-all cursor-pointer"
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
              placeholder={config.searchPlaceholder || 'Search "milk", "lays", "onions"...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
    </header>
  );
};

export default Header;
