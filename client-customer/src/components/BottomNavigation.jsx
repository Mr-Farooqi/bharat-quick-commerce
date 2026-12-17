import React, { useState } from 'react';
import {
  X,
  PhoneCall,
  MessageCircle,
  Package,
  HelpCircle,
  ChevronRight,
  Store
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';

/* Custom Illustrated SVG Icons matching the signature floating pill style */
const HomeNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <path
      d="M27 7.5V12.5"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M6.5 16.5L18 6.5L29.5 16.5V28C29.5 29.1046 28.6046 30 27.5 30H8.5C7.39543 30 6.5 29.1046 6.5 28V16.5Z"
      fill="#FACC15"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M14.5 30V21.5C14.5 19.8431 15.8431 18.5 17.5 18.5H18.5C20.1569 18.5 21.5 19.8431 21.5 21.5V30"
      fill="#1E293B"
    />
  </svg>
);

const SpecialStoreNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <rect
      x="7"
      y="14"
      width="22"
      height="15.5"
      rx="2.5"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.1"
    />
    {/* Awning */}
    <path
      d="M5.5 13.5L8.2 7.5H27.8L30.5 13.5C30.5 15.4 29 16.8 27.2 16.8C25.5 16.8 24.2 15.6 24 14C23.8 15.6 22.5 16.8 20.8 16.8C19.2 16.8 18 15.6 17.8 14C17.6 15.6 16.3 16.8 14.8 16.8C13.2 16.8 12 15.6 11.8 14C11.6 15.6 10.3 16.8 8.8 16.8C7 16.8 5.5 15.4 5.5 13.5Z"
      fill="#FB7185"
      stroke="#1E293B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M12.5 7.5L11.8 14M18 7.5V14M23.5 7.5L24.2 14" stroke="#FFF1F2" strokeWidth="1.6" />
    {/* Center Star */}
    <path
      d="M18 19.5L19.1 21.8L21.6 22.1L19.8 23.8L20.2 26.3L18 25.1L15.8 26.3L16.2 23.8L14.4 22.1L16.9 21.8L18 19.5Z"
      fill="#F43F5E"
      stroke="#1E293B"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

const OrderAgainNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <path
      d="M13 13.5V11C13 8.23858 15.2386 6 18 6C20.7614 6 23 8.23858 23 11V13.5"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M7.5 13.5H28.5L26.8 27.5C26.6 28.9 25.4 30 24 30H12C10.6 30 9.4 28.9 9.2 27.5L7.5 13.5Z"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M8 16.5H28" stroke="#FDBA74" strokeWidth="2.6" />
    <path
      d="M18 25.6C18 25.6 13.8 23 13.8 20.2C13.8 18.8 14.9 17.8 16.2 17.8C17 17.8 17.6 18.2 18 18.8C18.4 18.2 19 17.8 19.8 17.8C21.1 17.8 22.2 18.8 22.2 20.2C22.2 23 18 25.6 18 25.6Z"
      fill="#FDBA74"
    />
  </svg>
);

const CategoriesNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <circle cx="12.5" cy="12.5" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="23.5" cy="12.5" r="4.5" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="12.5" cy="23.5" r="4.5" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="23.5" cy="23.5" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
  </svg>
);

const SupportHeadsetIcon = () => (
  <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
    <path
      d="M6.5 14.5V13.5C6.5 9.35786 9.85786 6 14 6C18.1421 6 21.5 9.35786 21.5 13.5V14.5"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <rect x="4.5" y="13.5" width="3.5" height="6.5" rx="1.75" fill="#FFFFFF" />
    <rect x="20" y="13.5" width="3.5" height="6.5" rx="1.75" fill="#FFFFFF" />
    <path
      d="M21 19.5C21 21.433 19.433 23 17.5 23H14.5"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="13.5" cy="23" r="1.4" fill="#FFFFFF" />
  </svg>
);

const BottomNavigation = ({
  currentView,
  activeCategory,
  categories = [],
  onGoHome,
  onSelectCategory,
  onOpenOrders,
  onOpenLogin,
  showCategoriesSheet,
  setShowCategoriesSheet,
  showSupportModal,
  setShowSupportModal,
}) => {
  const { user } = useAuth();
  const { setShowShopModal, activeShop } = useShop();
  const { config } = useConfig();

  const isHomeActive = currentView === 'home' && activeCategory === 'all' && !showCategoriesSheet && !activeShop;
  const isSpecialStoreActive = currentView === 'home' && Boolean(activeShop) && !showCategoriesSheet;
  const isOrdersActive = currentView === 'orders';
  const isCategoriesActive = showCategoriesSheet || (currentView === 'home' && activeCategory !== 'all');

  const handleOrderAgainClick = () => {
    if (user) {
      onOpenOrders();
    } else {
      onOpenLogin();
    }
  };

  return (
    <>
      {/* Floating Bottom Navigation Bar (Directly beneath the View Cart Pill) */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-2.5 sm:bottom-4 inset-x-0 z-40 px-2.5 sm:px-4 flex items-center justify-center pointer-events-none select-none"
      >
        <div className="flex items-center gap-2 max-w-full">
          {/* Main Rounded White Pill */}
          <div className="pointer-events-auto bg-white/95 backdrop-blur-xl rounded-full p-1 sm:p-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.16)] border border-slate-200/90 flex items-center gap-0.5 sm:gap-1">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => {
                setShowCategoriesSheet(false);
                onGoHome();
              }}
              className={`flex flex-col items-center justify-center rounded-full px-3 sm:px-4 py-1.5 transition-all cursor-pointer active:scale-95 min-w-[60px] sm:min-w-[74px] ${
                isHomeActive
                  ? 'bg-slate-100 text-slate-950 font-black'
                  : 'text-slate-700 hover:bg-slate-50 font-bold'
              }`}
            >
              <HomeNavIcon />
              <span className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">
                Home
              </span>
            </button>

            {/* 2. SpecialStore */}
            <button
              type="button"
              onClick={() => {
                setShowCategoriesSheet(false);
                setShowShopModal(true);
              }}
              className={`relative flex flex-col items-center justify-center rounded-full px-2 sm:px-3.5 py-1.5 transition-all cursor-pointer active:scale-95 min-w-[68px] sm:min-w-[82px] ${
                isSpecialStoreActive
                  ? 'bg-rose-50 text-rose-800 font-black'
                  : 'text-slate-700 hover:bg-slate-50 font-bold'
              }`}
            >
              {activeShop && (
                <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
              <SpecialStoreNavIcon />
              <span className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">
                SpecialStore
              </span>
            </button>

            {/* 3. Order Again */}
            <button
              type="button"
              onClick={() => {
                setShowCategoriesSheet(false);
                handleOrderAgainClick();
              }}
              className={`flex flex-col items-center justify-center rounded-full px-2 sm:px-3.5 py-1.5 transition-all cursor-pointer active:scale-95 min-w-[66px] sm:min-w-[80px] ${
                isOrdersActive
                  ? 'bg-slate-100 text-slate-950 font-black'
                  : 'text-slate-700 hover:bg-slate-50 font-bold'
              }`}
            >
              <OrderAgainNavIcon />
              <span className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">
                Order Again
              </span>
            </button>

            {/* 4. Categories */}
            <button
              type="button"
              onClick={() => setShowCategoriesSheet(true)}
              className={`flex flex-col items-center justify-center rounded-full px-2.5 sm:px-3.5 py-1.5 transition-all cursor-pointer active:scale-95 min-w-[62px] sm:min-w-[78px] ${
                isCategoriesActive
                  ? 'bg-slate-100 text-slate-950 font-black'
                  : 'text-slate-700 hover:bg-slate-50 font-bold'
              }`}
            >
              <CategoriesNavIcon />
              <span className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">
                Categories
              </span>
            </button>
          </div>

          {/* Floating Right Purple Customer Support Circle */}
          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            aria-label="Customer Support"
            className="pointer-events-auto w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#9333EA] text-white border-[3px] border-white shadow-[0_8px_24px_rgba(124,58,237,0.45)] flex flex-col items-center justify-center shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform px-1"
          >
            <SupportHeadsetIcon />
            <span className="text-[8.5px] sm:text-[9.5px] font-extrabold leading-[1.05] text-center mt-0.5">
              Customer
              <br />
              Support ↗
            </span>
          </button>
        </div>
      </nav>

      {/* Categories Quick-Picker Sheet */}
      {showCategoriesSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setShowCategoriesSheet(false)}
          />
          <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[80dvh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Browse Categories</h3>
                <p className="text-xs text-slate-500">Pick a category to filter products instantly</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoriesSheet(false)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowCategoriesSheet(false);
                  onSelectCategory('all');
                }}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                  activeCategory === 'all'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-black'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 font-bold'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-base shrink-0">
                  🛍️
                </span>
                <span className="text-xs leading-tight">All Items</span>
              </button>

              {categories.map((cat) => {
                const selected = activeCategory === cat.slug;
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => {
                      setShowCategoriesSheet(false);
                      onSelectCategory(cat.slug);
                      setTimeout(() => {
                        const el = document.getElementById('customer-products-grid');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 80);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      selected
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-black'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 font-bold'
                    }`}
                  >
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-9 h-9 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xs shrink-0">
                        📦
                      </span>
                    )}
                    <span className="text-xs leading-tight line-clamp-2">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Customer Support Quick Help Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={() => setShowSupportModal(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white flex items-center justify-center shadow-md">
                  <SupportHeadsetIcon />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {config?.brandPrefix || 'Bharat'}{config?.brandSuffix || 'Basket'} Support
                  </h3>
                  <p className="text-xs text-slate-500">10-Minute Delivery Help Desk • 24/7</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowSupportModal(false);
                  if (user) {
                    onOpenOrders();
                  } else {
                    onOpenLogin();
                  }
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">Track or Report an Order</div>
                    <div className="text-[11px] text-slate-500">View live status, items &amp; delivery updates</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {activeShop?.phone && (
                <a
                  href={`tel:${activeShop.phone}`}
                  className="w-full p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-emerald-950">
                        Call {activeShop.name}
                      </div>
                      <div className="text-[11px] text-emerald-700">Direct store support: {activeShop.phone}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-700" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowSupportModal(false);
                  setShowShopModal(true);
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">Switch Partner Store</div>
                    <div className="text-[11px] text-slate-500">Browse all open stores within your delivery radius</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <div className="p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200/80 flex items-start gap-2.5">
                <HelpCircle className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-violet-950 leading-relaxed">
                  <strong>Fast Help:</strong> Orders delivered in {config?.deliveryAvgMins || '10'} mins avg. Free delivery on orders above ₹{config?.freeDeliveryThreshold ?? 199}. Need instant help? Reach out at{' '}
                  <a href="mailto:support@bharatbasket.com" className="underline font-bold">
                    support@bharatbasket.com
                  </a>
                  .
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BottomNavigation;
