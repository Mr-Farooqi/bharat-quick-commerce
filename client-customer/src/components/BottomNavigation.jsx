import React from 'react';
import {
  Home as HomeIcon,
  LayoutGrid,
  Tag,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { resolveBottomNavMap, buildNavNoticePayload } from '../utils/navConfig';

const BottomNavigation = ({
  currentView,
  activeCategory,
  dealsOnly = false,
  categories = [],
  onGoHome,
  onSelectCategory,
  onToggleDeals,
  onOpenOrders,
  onOpenProfile,
  onOpenLogin,
  showCategoriesSheet,
  setShowCategoriesSheet,
  onShowNavNotice,
}) => {
  const { user } = useAuth();
  const { config } = useConfig();

  if (config?.showBottomNav === false) {
    return null;
  }

  const navMap = resolveBottomNavMap(config);
  const homeCfg = navMap.home;
  const categoriesCfg = navMap.categories;
  const ordersCfg = navMap.orders;

  const isHomeActive =
    currentView === 'home' && activeCategory === 'all' && !dealsOnly && !showCategoriesSheet;
  const isCategoriesActive =
    showCategoriesSheet || (currentView === 'home' && activeCategory !== 'all');
  const isDealsActive = currentView === 'home' && dealsOnly && !showCategoriesSheet;
  const isOrdersActive = currentView === 'orders';
  const isProfileActive = currentView === 'profile';

  const triggerLockedOrRun = (itemCfg, actionFn) => {
    if (itemCfg && itemCfg.status !== 'active') {
      setShowCategoriesSheet(false);
      if (onShowNavNotice) {
        onShowNavNotice(buildNavNoticePayload(itemCfg));
      }
      return;
    }
    actionFn();
  };

  return (
    <>
      {/* Clean White Docked 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(6,55,27,0.06)] select-none"
      >
        <div className="max-w-xl mx-auto px-2 py-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] grid grid-cols-5 items-center">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() =>
              triggerLockedOrRun(homeCfg, () => {
                setShowCategoriesSheet(false);
                onGoHome();
              })
            }
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
              isHomeActive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <HomeIcon
              className={`w-5 h-5 ${
                isHomeActive ? 'fill-[#16A34A] text-[#16A34A]' : 'stroke-[1.9]'
              }`}
            />
            <span className={`text-[10px] mt-0.5 ${isHomeActive ? 'font-extrabold' : 'font-semibold'}`}>
              Home
            </span>
          </button>

          {/* 2. Categories */}
          <button
            type="button"
            onClick={() =>
              triggerLockedOrRun(categoriesCfg, () => setShowCategoriesSheet(true))
            }
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
              isCategoriesActive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutGrid
              className={`w-5 h-5 ${
                isCategoriesActive ? 'text-[#16A34A] stroke-[2.3]' : 'stroke-[1.9]'
              }`}
            />
            <span
              className={`text-[10px] mt-0.5 ${isCategoriesActive ? 'font-extrabold' : 'font-semibold'}`}
            >
              Categories
            </span>
          </button>

          {/* 3. Deals */}
          <button
            type="button"
            onClick={() => {
              setShowCategoriesSheet(false);
              if (onToggleDeals) onToggleDeals();
            }}
            className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
              isDealsActive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag
              className={`w-5 h-5 ${
                isDealsActive ? 'text-[#16A34A] stroke-[2.3]' : 'stroke-[1.9]'
              }`}
            />
            <span className={`text-[10px] mt-0.5 ${isDealsActive ? 'font-extrabold' : 'font-semibold'}`}>
              Deals
            </span>
          </button>

          {/* 4. Orders */}
          <button
            type="button"
            onClick={() =>
              triggerLockedOrRun(ordersCfg, () => {
                setShowCategoriesSheet(false);
                if (user) onOpenOrders();
                else onOpenLogin();
              })
            }
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
              isOrdersActive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingBag
              className={`w-5 h-5 ${
                isOrdersActive ? 'text-[#16A34A] stroke-[2.3]' : 'stroke-[1.9]'
              }`}
            />
            <span className={`text-[10px] mt-0.5 ${isOrdersActive ? 'font-extrabold' : 'font-semibold'}`}>
              Orders
            </span>
          </button>

          {/* 5. Profile */}
          <button
            type="button"
            onClick={() => {
              setShowCategoriesSheet(false);
              if (onOpenProfile) onOpenProfile();
            }}
            className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
              isProfileActive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <User
              className={`w-5 h-5 ${
                isProfileActive ? 'text-[#16A34A] stroke-[2.3]' : 'stroke-[1.9]'
              }`}
            />
            <span className={`text-[10px] mt-0.5 ${isProfileActive ? 'font-extrabold' : 'font-semibold'}`}>
              Profile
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
          <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-[#06371B]/10 max-h-[80dvh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#06371B]">Shop by Category</h3>
                <p className="text-xs text-[#4A6151]">Pick a category to filter products instantly</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoriesSheet(false)}
                className="p-2 rounded-full bg-[#F2F6F3] hover:bg-[#E4EDE6] text-[#06371B] cursor-pointer"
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
                    ? 'bg-[#E9F9EC] border-[#16A34A] text-[#06371B] font-black'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 font-bold'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-4 h-4" />
                </span>
                <span className="text-xs leading-tight">All Categories</span>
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
                        ? 'bg-[#E9F9EC] border-[#16A34A] text-[#06371B] font-black'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 font-bold'
                    }`}
                  >
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-9 h-9 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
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
    </>
  );
};

export default BottomNavigation;
