import React, { useState } from 'react';
import {
  Compass,
  Home,
  LayoutGrid,
  ShoppingBag,
  Store,
  Headphones,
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
    id: 'orders',
    label: 'Order Again',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'specialStore',
    label: 'SpecialStore',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
  {
    id: 'support',
    label: 'Customer Support',
    visible: true,
    status: 'active',
    badgeText: '',
    statusTitle: '',
    statusMessage: '',
  },
];

const NAV_META = {
  home: { icon: Home, role: 'Main Storefront Pill #1', defaultLabel: 'Home' },
  categories: { icon: LayoutGrid, role: 'Categories Sheet Pill #2', defaultLabel: 'Categories' },
  orders: { icon: ShoppingBag, role: 'Past Orders Pill #3', defaultLabel: 'Order Again' },
  specialStore: { icon: Store, role: 'Shop Selector Pill #4', defaultLabel: 'SpecialStore' },
  support: { icon: Headphones, role: 'Floating Purple Circle', defaultLabel: 'Customer Support' },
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
    return {
      ...def,
      ...found,
      label: found.label || def.label,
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

  const updateNavItem = (id, patch) => {
    const next = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    updateField('bottomNavItems', next);
  };

  const mainItems = items.filter((item) => item.id !== 'support');
  const supportItem = items.find((item) => item.id === 'support');

  const triggerPreviewClick = (item) => {
    if (item.status === 'active') {
      setPreviewNotice({
        status: 'active',
        title: `${item.label} is Live`,
        message: 'Customers can tap this button normally.',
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
      {/* Master Bar Toggle + Live Preview */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Bottom Navigation Bar Controller
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hide/show buttons, rename labels, or set any button to{' '}
                <strong className="text-violet-700">Coming Soon</strong> or{' '}
                <strong className="text-rose-600">Under Maintenance</strong>. Click Save &amp; Sync Live to apply instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateField('showBottomNav', !showBottomNav)}
            className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
              showBottomNav
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {showBottomNav ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{showBottomNav ? 'NAV BAR VISIBLE' : 'NAV BAR HIDDEN'}</span>
          </button>
        </div>

        {/* Live Interactive Preview */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/50 border border-slate-200/80 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Live Customer Bar Preview (Tap any button to test)
            </span>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
              {items.filter((i) => i.visible).length} / 5 Visible
            </span>
          </div>

          {!showBottomNav ? (
            <div className="py-6 text-center text-xs font-bold text-slate-500 bg-white/70 rounded-xl border border-dashed border-slate-300">
              Bottom Navigation Bar is currently turned OFF for customers.
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2.5 py-2 overflow-x-auto">
              {mainItems.some((i) => i.visible) && (
                <div className="bg-white rounded-full p-1.5 shadow-md border border-slate-200 flex items-center gap-1">
                  {mainItems
                    .filter((i) => i.visible)
                    .map((item) => {
                      const meta = NAV_META[item.id];
                      const Icon = meta.icon;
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
                          className={`relative flex flex-col items-center justify-center rounded-full px-3 py-1.5 min-w-[66px] cursor-pointer transition-all hover:bg-slate-50 ${
                            item.status !== 'active' ? 'opacity-90' : ''
                          }`}
                        >
                          {badge && (
                            <span
                              className={`absolute -top-1 right-1 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase text-white shadow-xs ${
                                item.status === 'maintenance'
                                  ? 'bg-rose-600'
                                  : item.status === 'coming_soon'
                                  ? 'bg-violet-600'
                                  : 'bg-emerald-600'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                          <Icon className="w-5 h-5 text-slate-800" />
                          <span className="text-[10px] font-bold text-slate-800 mt-0.5 whitespace-nowrap">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}

              {supportItem?.visible && (
                <button
                  type="button"
                  onClick={() => triggerPreviewClick(supportItem)}
                  className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#9333EA] text-white border-2 border-white shadow-lg flex flex-col items-center justify-center shrink-0 cursor-pointer px-1"
                >
                  {(supportItem.badgeText || supportItem.status !== 'active') && (
                    <span
                      className={`absolute -top-1 -right-0.5 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase text-white border border-white ${
                        supportItem.status === 'maintenance'
                          ? 'bg-rose-600'
                          : supportItem.status === 'coming_soon'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-500'
                      }`}
                    >
                      {supportItem.badgeText ||
                        (supportItem.status === 'maintenance' ? 'MAINT' : 'SOON')}
                    </span>
                  )}
                  <Headphones className="w-4 h-4" />
                  <span className="text-[8px] font-extrabold leading-tight text-center mt-0.5 line-clamp-2">
                    {supportItem.label}
                  </span>
                </button>
              )}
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

      {/* Per-Button Controls */}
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
                  : 'border-slate-200/80'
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
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-slate-900 truncate">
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
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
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
                  Button Mode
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
                    Button Text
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
                        : 'e.g. NEW'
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
