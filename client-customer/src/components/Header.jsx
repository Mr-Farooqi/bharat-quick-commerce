import React, { useState } from 'react';
import {
  Search,
  User,
  MapPin,
  ChevronDown,
  Clock,
  LogOut,
  ShoppingBag,
  Store,
  Star,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';

const Header = ({ search, setSearch, onOpenLogin, onOpenOrders }) => {
  const { user, logout } = useAuth();
  const { location, setShowLocationModal } = useLocation();
  const { shops, activeShop, selectShop, setShowShopModal } = useShop();
  const { config } = useConfig();
  const radiusKm = Number(config?.deliveryRadiusKm) || 5;
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showShopDropdown, setShowShopDropdown] = useState(false);

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand + Delivery Location */}
        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-2 cursor-pointer select-none group">
            <img src={config.logoUrl || '/logo.webp'} alt={`${config.brandPrefix}${config.brandSuffix}`} className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl object-contain shadow-md shadow-amber-400/25 group-hover:scale-105 transition-transform" />
            <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 hidden md:inline">
              {config.brandPrefix}<span className="font-black" style={{ color: config.primaryAccent || '#059669' }}>{config.brandSuffix}</span>
            </span>
          </div>

          {/* Location & Speed Badge (Desktop) */}
          <button
            onClick={() => setShowLocationModal(true)}
            className="text-left hidden lg:block hover:bg-slate-50 p-1.5 rounded-xl transition-colors border border-transparent hover:border-slate-200"
          >
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Delivery in {location.deliveryTime}</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium truncate max-w-[220px]">
              <span className="truncate">{location.gali ? `${location.gali}, ${location.area || location.city}` : location.title}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 flex-shrink-0" />
            </div>
          </button>
        </div>

        {/* Center: Search Bar */}
        <div className="flex-1 max-w-xl relative min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={config.searchPlaceholder || 'Search "milk", "lays", "onions"...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 sm:pl-11 pr-3 sm:pr-4 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-50 focus:bg-white border border-slate-200/80 focus:border-yellow-400 rounded-xl sm:rounded-2xl text-xs text-slate-900 font-medium placeholder-slate-400 focus:outline-none transition-all shadow-inner"
          />
        </div>

        {/* Right: Account & Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Nearby Shops Selector Section (Configurable km) */}
          {config.showStoreSelector !== false && (
          <div className="relative">
            <button
              onClick={() => setShowShopDropdown(!showShopDropdown)}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all border border-emerald-200/90 hover:border-emerald-500 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 shadow-2xs cursor-pointer group"
              title={`Browse & select partner shops within ${radiusKm}km`}
            >
              <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Store className="w-3.5 h-3.5" />
              </div>
              <div className="text-left leading-tight hidden md:block max-w-[130px] lg:max-w-[160px]">
                <div className="text-[10px] text-emerald-700 font-black uppercase tracking-wider flex items-center gap-1">
                  <span>{shops.length} {shops.length === 1 ? 'Store' : 'Stores'}</span>
                  <span className="text-[9px] font-black px-1 rounded bg-emerald-200 text-emerald-900">&le;{radiusKm}km</span>
                </div>
                <div className="text-xs font-black text-slate-900 truncate">
                  {activeShop ? activeShop.name : 'Select Store'}
                </div>
              </div>
              <span className="md:hidden text-xs font-extrabold text-slate-900 truncate max-w-[85px]">
                {activeShop ? activeShop.name.split(' ')[0] : 'Stores'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-emerald-700 shrink-0 group-hover:translate-y-0.5 transition-transform" />
            </button>

            {/* Dropdown Menu for Nearby 5km Shops */}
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

          {/* User Account / Login */}
          {config.showLoginButton !== false && (user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-1 sm:gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-yellow-400 text-slate-950 font-black flex items-center justify-center text-xs">
                  {user.name?.[0] || 'U'}
                </div>
                <span className="hidden md:inline font-extrabold">{user.name.split(' ')[0]}</span>
                <ChevronDown className="w-3 h-3 text-slate-500 hidden sm:block" />
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50">
                  <div className="p-2 border-b border-slate-100">
                    <p className="text-xs font-black text-slate-900 truncate">{user.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  <button
                    onClick={() => { setShowUserDropdown(false); onOpenOrders(); }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                    <span>My Orders</span>
                  </button>
                  <button
                    onClick={() => { setShowUserDropdown(false); logout(); }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="px-4 py-2.5 rounded-xl text-xs font-black text-slate-800 hover:bg-slate-100 transition-colors"
            >
              Login
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Location Strip */}
      <div className="lg:hidden px-3 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <button
          onClick={() => setShowLocationModal(true)}
          className="flex items-center gap-1.5 text-slate-800 font-bold truncate max-w-full"
        >
          <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="text-emerald-700 font-black">{location.deliveryTime}:</span>
          <span className="text-slate-600 truncate">{location.gali ? `${location.gali}, ${location.area || location.city}` : location.title}</span>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>
      </div>
    </header>
  );
};

export default Header;
