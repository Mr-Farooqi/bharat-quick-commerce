import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  Store,
  LogOut,
  ChevronRight,
  X,
  ShieldCheck,
  Headphones,
  Truck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSellerConfig } from '../context/SellerConfigContext';

const Sidebar = ({
  activeTab,
  setActiveTab,
  mobileMenuOpen,
  setMobileMenuOpen,
  onOpenSupport,
  unreadSupportCount = 0,
  selfDeliverCount = 0,
}) => {
  const { logout, user, shop } = useAuth();
  const { sellerLogoUrl } = useSellerConfig();

  const menuItems = [
    { id: 'dashboard', label: 'Live Orders Terminal', icon: LayoutDashboard, pill: 'Live' },
    {
      id: 'self_deliver',
      label: 'Self Deliver',
      icon: Truck,
      pill: selfDeliverCount > 0 ? String(selfDeliverCount) : null,
    },
    { id: 'inventory', label: 'Inventory & Pricing', icon: Boxes },
    { id: 'settings', label: 'Store Profile & Radius', icon: Store },
  ];

  const handleSelectTab = (id) => {
    setActiveTab(id);
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full bg-[#0B0F19] text-white">
      <div>
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-1 rounded-xl bg-white/5 border border-white/10 shrink-0">
              <img
                src={sellerLogoUrl || '/logo.webp'}
                alt="BharatBasket Seller"
                className="w-9 h-9 rounded-lg object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-base tracking-tight text-white leading-none">
                Bharat<span className="text-emerald-400 font-black">Basket</span>
              </div>
              <div className="text-[10px] font-bold tracking-widest text-amber-300 uppercase flex items-center gap-1 mt-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Merchant Hub</span>
              </div>
            </div>
          </div>
          {setMobileMenuOpen && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 md:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Store Status Card */}
        <div className="mx-4 my-4 p-3.5 rounded-2xl bg-white/[0.05] border border-white/10">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                shop?.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <h4 className="text-xs font-black text-white truncate">{shop?.name || 'My Store'}</h4>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {shop?.isApproved
              ? shop?.isOpen
                ? 'Open • Accepting Orders'
                : 'Closed • Not Accepting'
              : 'Pending Admin Approval'}
          </p>
        </div>

        {/* Navigation List */}
        <nav className="px-3.5 space-y-1.5">
          <div className="px-3 pb-1 text-[10px] font-extrabold tracking-widest text-slate-500 uppercase">
            Store Operations
          </div>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-slate-950 font-extrabold shadow-lg shadow-emerald-500/20'
                    : 'text-slate-300 font-semibold hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950 stroke-[2.25]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.pill && !isActive ? (
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-white/10 text-emerald-300">
                    {item.pill}
                  </span>
                ) : (
                  isActive && <ChevronRight className="w-4 h-4 text-slate-950 shrink-0" />
                )}
              </button>
            );
          })}
          {onOpenSupport && (
            <button
              type="button"
              onClick={() => {
                if (setMobileMenuOpen) setMobileMenuOpen(false);
                onOpenSupport();
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] text-violet-200 font-semibold hover:bg-violet-500/20 hover:text-white transition-all cursor-pointer mt-2 border border-violet-500/25"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Headphones className="w-4 h-4 shrink-0 text-violet-400" />
                <span className="truncate">Customer Support</span>
              </div>
              {unreadSupportCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                  {unreadSupportCount}
                </span>
              )}
            </button>
          )}
        </nav>
      </div>

      {/* Seller Profile Footer */}
      <div className="p-3.5 border-t border-white/10">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center font-black text-sm">
                {user?.name?.[0]?.toUpperCase() || 'M'}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B0F19]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Partner Merchant'}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Logout"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex w-64 bg-[#0B0F19] text-white min-h-screen flex-col justify-between border-r border-slate-800/80 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-[#0B0F19] text-white h-full flex flex-col justify-between shadow-2xl z-10 border-r border-white/10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
