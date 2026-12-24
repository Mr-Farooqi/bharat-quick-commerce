import React, { useState } from 'react';
import {
  Compass,
  Home,
  LayoutGrid,
  Tag,
  ShoppingBag,
  User,
  Eye,
  EyeOff,
  Sparkles,
  Wrench,
  CheckCircle2,
  X
} from 'lucide-react';

export const DEFAULT_BOTTOM_NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'categories',
    label: 'Categories',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'deals',
    label: 'Deals',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'orders',
    label: 'Orders',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'profile',
    label: 'Profile',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
];

const NAV_META = {
  home: { icon: Home, role: 'Bottom Tab #1 • Main Storefront', defaultLabel: 'Home' },
  categories: { icon: LayoutGrid, role: 'Bottom Tab #2 • Category Picker', defaultLabel: 'Categories' },
  deals: { icon: Tag, role: 'Bottom Tab #3 • Deals & Flash Offers', defaultLabel: 'Deals' },
  orders: { icon: ShoppingBag, role: 'Bottom Tab #4 • My Orders', defaultLabel: 'Orders' },
  profile: { icon: User, role: 'Bottom Tab #5 • Customer Profile', defaultLabel: 'Profile' },
};

const STATUS_OPTIONS = [
  {
    id: 'active',
    label: 'Live (Active)',
    icon: CheckCircle2,
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
  },
  {
    id: 'coming_soon',
    label: 'Coming Soon',
    icon: Sparkles,
    activeClass: 'bg-violet-600 text-white border-violet-600 shadow-xs',
  },
  {
    id: 'maintenance',
    label: 'Under Maintenance',
    icon: Wrench,
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
  },
];

function mergeNavItems(rawItems) {
  const list = Array.isArray(rawItems) ? rawItems : [];
  return DEFAULT_BOTTOM_NAV_ITEMS.map((def) => {
    const found = list.find((item) => item && item.id === def.id) || {};
    const resolvedLabel =
      def.id === 'orders' && found.label === 'Order Again'
        ? def.label
        : found.label || def.label;
    return {
      ...def,
      ...found,
      label: resolvedLabel,
      visible: found.visible !== false,
      status: ['active', 'coming_soon', 'maintenance'].includes(found.status)
        ? found.status
        : 'active',
    };
  });
}

const BottomNavControlSection = ({ config, updateField }) => {
  const [previewNotice, setPreviewNotice] = useState(null);
  const showBottomNav = config.showBottomNav !== false;
  const items = mergeNavItems(config.bottomNavItems);
  const visibleItems = items.filter((i) => i.visible);

  const updateNavItem = (id, patch) => {
    const next = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    updateField('bottomNavItems', next);
  };

  const triggerPreviewClick = (item) => {
    if (item.status === 'active') {
      setPreviewNotice({
        status: 'active',
        title: `${item.label} Tab is Live`,
        message: 'Customers can tap this bottom tab normally.',
      });
      return;
    }
    const isMaint = item.status === 'maintenance';
    setPreviewNotice({
      status: item.status,
      title:
        item.statusTitle ||
        (isMaint ? `${item.label} Under Maintenance` : `${item.label} Coming Soon!`),
      message:
        item.statusMessage ||
        (isMaint
          ? `${item.label} is temporarily paused while we make improvements. Please check back in a few minutes!`
          : `We are preparing something exciting for ${item.label}. Stay tuned, launching very soon!`),
    });
  };

  return (
    <div className="space-y-5">
      {/* Master Bar Toggle + Exact 5-Tab Customer App Preview */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#06371B]/10 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#06371B] text-[#D9F99D] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#0B2917]">
                Bottom Navigation Bar Controller (5-Tab Bar)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hide/show tabs, rename labels, or set any tab to{' '}
                <strong className="text-violet-700">Coming Soon</strong> or{' '}
                <strong className="text-rose-600">Under Maintenance</strong>. Matches the new BharatBasket Customer Bar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateField('showBottomNav', !showBottomNav)}
            className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
              showBottomNav
                ? 'bg-[#16A34A] text-white shadow-sm'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {showBottomNav ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{showBottomNav ? 'NAV BAR VISIBLE' : 'NAV BAR HIDDEN'}</span>
          </button>
        </div>

        {/* Live Docked 5-Tab Customer Preview */}
        <div className="rounded-2xl bg-[#F8FAF7] border border-[#06371B]/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#06371B]/70">
              Live Docked Bottom Bar Preview (Tap any tab to test)
            </span>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white text-[#06371B] border border-[#06371B]/10">
              {visibleItems.length} / 5 Visible
            </span>
          </div>

          {!showBottomNav ? (
            <div className="py-6 text-center text-xs font-bold text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
              Bottom Navigation Bar is currently turned OFF for customers.
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-6 text-center text-xs font-bold text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
              All tabs are hidden. Enable at least 1 tab below.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_-4px_20px_rgba(6,55,27,0.06)] max-w-lg mx-auto px-2 py-2">
              <div
                className="grid items-center"
                style={{ gridTemplateColumns: `repeat(${visibleItems.length}, minmax(0, 1fr))` }}
              >
                {visibleItems.map((item) => {
                  const meta = NAV_META[item.id];
                  const Icon = meta.icon;
                  const isHomeLive = item.id === 'home' && item.status === 'active';
                  const badge =
                    item.badgeText ||
                    (item.status === 'coming_soon'
                      ? 'SOON'
                      : item.status === 'maintenance'
                      ? 'MAINT'
                      : '');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => triggerPreviewClick(item)}
                      className={`relative flex flex-col items-center justify-center py-1 rounded-xl cursor-pointer transition-colors ${
                        isHomeLive ? 'text-[#16A34A]' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {badge && (
                        <span
                          className={`absolute -top-0.5 right-2 px-1.5 py-[1px] rounded-full text-[7.5px] font-black uppercase text-white border border-white ${
                            item.status === 'maintenance'
                              ? 'bg-rose-600'
                              : item.status === 'coming_soon'
                              ? 'bg-violet-600'
                              : 'bg-[#16A34A]'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                      <Icon
                        className={`w-5 h-5 ${
                          isHomeLive ? 'fill-[#16A34A] text-[#16A34A]' : 'stroke-[1.9]'
                        }`}
                      />
                      <span
                        className={`text-[10px] mt-0.5 truncate max-w-full px-1 ${
                          isHomeLive ? 'font-extrabold' : 'font-semibold'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {previewNotice && (
            <div
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                previewNotice.status === 'coming_soon'
                  ? 'bg-violet-50 border-violet-200 text-violet-950'
                  : previewNotice.status === 'maintenance'
                  ? 'bg-rose-50 border-rose-200 text-rose-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              <div>
                <p className="font-black">{previewNotice.title}</p>
                <p className="opacity-85 mt-0.5">{previewNotice.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNotice(null)}
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Per-Tab Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {items.map((item) => {
          const meta = NAV_META[item.id];
          const Icon = meta.icon;
          const isLocked = item.status !== 'active';

          return (
            <div
              key={item.id}
              className={`bg-white rounded-2xl p-4 sm:p-5 border shadow-xs space-y-4 transition-all ${
                !item.visible
                  ? 'border-slate-200 opacity-75'
                  : item.status === 'coming_soon'
                  ? 'border-violet-200 ring-1 ring-violet-100'
                  : item.status === 'maintenance'
                  ? 'border-rose-200 ring-1 ring-rose-100'
                  : 'border-[#06371B]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      item.status === 'coming_soon'
                        ? 'bg-violet-100 text-violet-700'
                        : item.status === 'maintenance'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-[#E9F9EC] text-[#16A34A]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-[#0B2917] truncate">
                      {item.label || meta.defaultLabel}
                    </h4>
                    <p className="text-[11px] text-slate-500">{meta.role}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateNavItem(item.id, { visible: !item.visible })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                    item.visible
                      ? 'bg-[#E9F9EC] text-[#16A34A] border border-[#16A34A]/25 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{item.visible ? 'Shown' : 'Hidden'}</span>
                </button>
              </div>

              {/* Status Mode Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                  Tab Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const OptIcon = opt.icon;
                    const selected = item.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateNavItem(item.id, { status: opt.id })}
                        className={`px-2 py-2 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-all ${
                          selected
                            ? opt.activeClass
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <OptIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Label & Small Pill Badge */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Tab Label
                  </label>
                  <input
                    type="text"
                    maxLength={22}
                    value={item.label}
                    onChange={(e) => updateNavItem(item.id, { label: e.target.value })}
                    placeholder={meta.defaultLabel}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Mini Badge (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={item.badgeText || ''}
                    onChange={(e) => updateNavItem(item.id, { badgeText: e.target.value })}
                    placeholder={
                      item.status === 'coming_soon'
                        ? 'SOON'
                        : item.status === 'maintenance'
                        ? 'MAINT'
                        : 'e.g. HOT'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 uppercase"
                  />
                </div>
              </div>

              {/* Custom Coming Soon / Maintenance Modal Text */}
              {isLocked && (
                <div
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    item.status === 'coming_soon'
                      ? 'bg-violet-50/70 border-violet-200'
                      : 'bg-rose-50/70 border-rose-200'
                  }`}
                >
                  <p className="text-[11px] font-black text-slate-800">
                    Popup Message when Customer taps &ldquo;{item.label || meta.defaultLabel}&rdquo;
                  </p>
                  <input
                    type="text"
                    maxLength={80}
                    value={item.statusTitle || ''}
                    onChange={(e) => updateNavItem(item.id, { statusTitle: e.target.value })}
                    placeholder={
                      item.status === 'coming_soon'
                        ? `${item.label || meta.defaultLabel} Coming Soon!`
                        : `${item.label || meta.defaultLabel} Under Maintenance`
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900"
                  />
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={item.statusMessage || ''}
                    onChange={(e) => updateNavItem(item.id, { statusMessage: e.target.value })}
                    placeholder={
                      item.status === 'coming_soon'
                        ? `We are preparing something exciting for ${item.label || meta.defaultLabel}. Stay tuned, launching very soon!`
                        : `${item.label || meta.defaultLabel} is temporarily paused while we make improvements. Please check back in a few minutes!`
                    }
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNavControlSection;
