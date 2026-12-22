import React, { useState } from 'react';
import { Power, Menu, Radio, Store, Bike } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ title, subtitle, onOpenMobileMenu }) => {
  const { shop, refreshShop } = useAuth();
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleToggleStoreOpen = async () => {
    if (!shop?._id || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await api.put('/seller/shop', { isOpen: !shop.isOpen });
      await refreshShop();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update store status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleToggleDeliveryMode = async () => {
    if (!shop?._id || updatingStatus) return;
    const newMode = shop?.deliveryMode === 'self' ? 'delivery_partner' : 'self';
    setUpdatingStatus(true);
    try {
      await api.put('/seller/shop', { deliveryMode: newMode });
      await refreshShop();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update delivery mode');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const isSelf = shop?.deliveryMode === 'self';

  return (
    <header className="shrink-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl px-3.5 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2.5 shadow-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="p-2 -ml-1 text-slate-700 hover:text-slate-950 rounded-xl md:hidden cursor-pointer hover:bg-slate-100 transition-colors shrink-0"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="min-w-0">
          <h1 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight truncate">
            {title}
          </h1>
          {subtitle ? (
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block truncate mt-0.5">
              {subtitle}
            </p>
          ) : null}
          {shop?.name && (
            <p className="text-[10px] font-bold text-emerald-700 sm:hidden truncate">
              {shop.name}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          disabled={updatingStatus}
          onClick={handleToggleDeliveryMode}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all border shadow-xs cursor-pointer disabled:opacity-60 ${
            isSelf
              ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              : 'bg-indigo-50 text-indigo-900 border-indigo-200 hover:bg-indigo-100'
          }`}
          title="Switch between Store Self Delivery and Delivery Partner Fleet"
        >
          {isSelf ? (
            <Store className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          ) : (
            <Bike className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
          )}
          <span className="hidden sm:inline">{isSelf ? 'Self Delivery' : 'Partner Fleet'}</span>
          <span className="sm:hidden">{isSelf ? 'Self' : 'Fleet'}</span>
        </button>

        <button
          type="button"
          disabled={updatingStatus}
          onClick={handleToggleStoreOpen}
          className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all shadow-xs cursor-pointer disabled:opacity-60 ${
            shop?.isOpen
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
              : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
          }`}
        >
          <Power className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{shop?.isOpen ? 'STORE ONLINE' : 'STORE CLOSED'}</span>
          <span className="sm:hidden">{shop?.isOpen ? 'ONLINE' : 'CLOSED'}</span>
        </button>

        <div className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-full">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Live Connected</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
