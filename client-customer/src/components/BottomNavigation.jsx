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
  const dealsCfg = navMap.deals;
  const ordersCfg = navMap.orders;
  const profileCfg = navMap.profile;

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

  const renderBadge = (itemCfg) => {
    const label =
      itemCfg.badgeText ||
      (itemCfg.status === 'coming_soon'
        ? 'SOON'
        : itemCfg.status === 'maintenance'
        ? 'MAINT'
        : '');
    if (!label) return null;
    const toneClass =
      itemCfg.status === 'maintenance'
        ? 'bg-rose-600 text-white'
        : itemCfg.status === 'coming_soon'
        ? 'bg-violet-600 text-white'
        : 'bg-[#16A34A] text-white';
    return (
      <span
        className={`absolute top-0 right-1.5 px-1.5 py-[1px] rounded-full text-[7.5px] font-black uppercase tracking-tight shadow-xs border border-white ${toneClass}`}
      >
        {label}
      </span>
    );
  };

  const tabs = [
    {
      cfg: homeCfg,
      active: isHomeActive,
      icon: HomeIcon,
      fillActive: true,
      onClick: () =>
        triggerLockedOrRun(homeCfg, () => {
          setShowCategoriesSheet(false);
          onGoHome();
        }),
    },
    {
      cfg: categoriesCfg,
      active: isCategoriesActive,
      icon: LayoutGrid,
      onClick: () =>
        triggerLockedOrRun(categoriesCfg, () => setShowCategoriesSheet(true)),
    },
    {
      cfg: dealsCfg,
      active: isDealsActive,
      icon: Tag,
      onClick: () =>
        triggerLockedOrRun(dealsCfg, () => {
          setShowCategoriesSheet(false);
          if (onToggleDeals) onToggleDeals();
        }),
    },
    {
      cfg: ordersCfg,
      active: isOrdersActive,
      icon: ShoppingBag,
      onClick: () =>
        triggerLockedOrRun(ordersCfg, () => {
          setShowCategoriesSheet(false);
          if (user) onOpenOrders();
          else onOpenLogin();
        }),
    },
    {
      cfg: profileCfg,
      active: isProfileActive,
      icon: User,
      onClick: () =>
        triggerLockedOrRun(profileCfg, () => {
          setShowCategoriesSheet(false);
          if (onOpenProfile) onOpenProfile();
        }),
    },
  ].filter((t) => t.cfg?.visible !== false);

  if (tabs.length === 0) return null;

  return (
    <>
      {/* Clean White Docked 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(6,55,27,0.06)] select-none"
      >
        <div
          className="max-w-xl mx-auto px-2 py-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] grid items-center"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map(({ cfg, active, icon: IconComp, fillActive, onClick }) => {
            const isActiveAndLive = active && cfg.status === 'active';
            return (
              <button
                key={cfg.id}
                type="button"
                onClick={onClick}
                className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
                  isActiveAndLive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {renderBadge(cfg)}
                <IconComp
                  className={`w-5 h-5 ${
                    isActiveAndLive
                      ? fillActive
                        ? 'fill-[#16A34A] text-[#16A34A]'
                        : 'text-[#16A34A] stroke-[2.3]'
                      : 'stroke-[1.9]'
                  }`}
                />
                <span
                  className={`text-[10px] mt-0.5 truncate max-w-full px-1 ${
                    isActiveAndLive ? 'font-extrabold' : 'font-semibold'
                  }`}
                >
                  {cfg.label}
                </span>
              </button>
            );
          })}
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
