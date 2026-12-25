import React from 'react';
import {
  LayoutDashboard,
  Store,
  Grid,
  Package,
  ShoppingBag,
  ShieldCheck,
  LogOut,
  ChevronRight,
  X,
  Smartphone,
  Sliders,
  Headphones,
  Bell,
  Users as UsersIcon,
  Mail,
  Activity
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const getMenuGroups = (supportUnread = 0) => [
  {
    title: 'Operations',
    items: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'orders', label: 'Live Orders', icon: ShoppingBag },
      { id: 'shops', label: 'Stores & Approvals', icon: Store },
      { id: 'users', label: 'All Users & Access', icon: UsersIcon, pill: 'Control' },
      {
        id: 'support',
        label: 'Customer Support',
        icon: Headphones,
        pill: supportUnread > 0 ? `${supportUnread} New` : 'Chat',
      },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { id: 'categories', label: 'Categories', icon: Grid },
      { id: 'products', label: 'Master Products', icon: Package },
    ],
  },
  {
    title: 'App Studio',
    items: [
      { id: 'customer_control', label: 'Customer App Control', icon: Sliders, pill: 'Studio' },
      { id: 'notifications', label: 'Send Notifications', icon: Bell, pill: 'Push' },
      { id: 'email_settings', label: 'Email OTP Setup', icon: Mail, pill: 'OTP' },
      { id: 'app_updates', label: 'OTA App Updates', icon: Smartphone, pill: 'Live' },
      { id: 'app_telemetry', label: 'App & IP Tracking', icon: Activity, pill: '3 Apps' },
    ],
  },
];

const Sidebar = ({ activeTab, setActiveTab, mobileMenuOpen, setMobileMenuOpen, supportUnread = 0 }) => {
  const { logout, user } = useAuth();
  const MENU_GROUPS = getMenuGroups(supportUnread);

  const handleSelectTab = (id) => {
    setActiveTab(id);
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B0F19]">
      {/* Brand Header */}
      <div className="px-5 py-4.5 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1 rounded-xl bg-white/5 border border-white/10 shadow-inner">
            <img
              src="/logo.webp"
              alt="BharatBasket"
              className="w-9 h-9 rounded-lg object-contain"
            />
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight text-white leading-none">
              Bharat<span className="text-amber-400 font-black">Basket</span>
            </div>
            <div className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Admin Console</span>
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

      {/* Grouped Navigation */}
      <nav className="flex-1 p-3.5 space-y-5 overflow-y-auto no-scrollbar">
        {MENU_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-extrabold tracking-widest text-slate-500 uppercase">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const hasUnreadAlert = item.id === 'support' && supportUnread > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-extrabold shadow-lg shadow-amber-400/15'
                      : 'text-slate-300 font-semibold hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950 stroke-[2.25]' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.pill && !isActive ? (
                    <span
                      className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                        hasUnreadAlert
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-white/10 text-amber-300'
                      }`}
                    >
                      {item.pill}
                    </span>
                  ) : (
                    isActive && <ChevronRight className="w-4 h-4 text-slate-950 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Admin Profile Footer */}
      <div className="p-3.5 border-t border-white/10 shrink-0">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.07]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center font-black text-slate-950 text-sm">
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B0F19]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Super Admin'}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email || 'admin@bharatbasket.com'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Logout"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:flex w-64 bg-[#0B0F19] text-white h-full flex-col justify-between border-r border-slate-800/80 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-out Drawer */}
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
