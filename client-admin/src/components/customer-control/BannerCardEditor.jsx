import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import {
  BANNER_THEMES,
  PALETTE_SWATCHES,
  getBannerPresentation
} from './bannerUtils';

const BannerCardEditor = ({
  banner,
  index,
  totalCount,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onMove,
  onDuplicate,
  onRemove,
  onUploadPoster,
  posterDims,
  onImageLoadDims,
}) => {
  const presentation = getBannerPresentation(banner);
  const isImageMode = banner.bannerType === 'image';

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden ${
        banner.active !== false
          ? 'bg-white border-slate-200/90 shadow-xs'
          : 'bg-slate-50 border-dashed border-slate-300 opacity-85'
      }`}
    >
      {/* Compact Collapsible Accordion Header */}
      <div
        onClick={onToggleExpand}
        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isImageMode && banner.imageUrl ? (
            <img
              src={banner.imageUrl}
              alt="Thumb"
              className="w-12 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <span
              className="w-4 h-8 rounded-lg shrink-0 border border-slate-300/60"
              style={presentation.style}
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-slate-900">
                Banner #{index + 1}
              </span>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  isImageMode
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                    : 'bg-amber-50 text-amber-800 border border-amber-200/70'
                }`}
              >
                {isImageMode ? 'Image Poster' : 'Offer Card'}
              </span>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  banner.active !== false
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {banner.active !== false ? 'Active' : 'Hidden'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
              {banner.title || (isImageMode ? 'Advertisement Poster' : '(No headline)')}
            </p>
          </div>
        </div>

        {/* Quick Toolbar Actions (stopPropagation so clicks don't collapse/expand) */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[11px] font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={banner.active !== false}
              onChange={(e) => onUpdate({ active: e.target.checked })}
              className="w-3.5 h-3.5 accent-emerald-600"
            />
            <span>Show</span>
          </label>

          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            title="Move Up"
            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === totalCount - 1}
            title="Move Down"
            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate"
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clone</span>
          </button>

          {totalCount > 1 && (
            <button
              type="button"
              onClick={onRemove}
              title="Delete Banner"
              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleExpand}
            className="ml-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{isExpanded ? 'Hide' : 'Edit'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Editor Body */}
      {isExpanded && (
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 space-y-4">
          {/* Style Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200/90">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 pl-1">
              Banner Type
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
              <button
                type="button"
                onClick={() => onUpdate({ bannerType: 'card' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  !isImageMode
                    ? 'bg-slate-900 text-amber-400 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Editable Offer Card</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ bannerType: 'image' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  isImageMode
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Image Poster / Ad</span>
              </button>
            </div>
          </div>

          {isImageMode ? (
            <div className="space-y-4 bg-white rounded-2xl border border-slate-200/90 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-black text-slate-900">
                    Upload Advertisement Poster / Offer Image
                  </h5>
                  <p className="text-[11px] text-slate-500">
                    Auto-compressed for fast loading on Customer APK &amp; Webapp.
                  </p>
                </div>
                <label className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-xs cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  <span>{banner.imageUrl ? 'Replace Image' : 'Upload Poster Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadPoster(f);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Proper Fit Size Guide */}
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 text-[11px] text-emerald-950 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black uppercase tracking-wide text-emerald-900">
                    📐 Proper Fit Banner Size Guide
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold">
                    Best: 1200 × 450 px (8:3 Ratio)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                  <div className="bg-white/85 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-500 block uppercase">Width</span>
                    <span className="font-black text-slate-900">1200 px</span>{' '}
                    <span className="text-slate-500">(Min 800 px)</span>
                  </div>
                  <div className="bg-white/85 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-500 block uppercase">Height / Length</span>
                    <span className="font-black text-slate-900">400 – 450 px</span>{' '}
                    <span className="text-slate-500">(3:1 / 8:3)</span>
                  </div>
                  <div className="bg-white/85 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-500 block uppercase">Text Safe Zone</span>
                    <span className="font-black text-slate-900">Center 900 × 360 px</span>
                  </div>
                </div>
                <p className="text-[10px] font-semibold text-emerald-900/85 leading-relaxed">
                  Tip: Wide horizontal banner (<strong>1200 × 450 px</strong>) Mobile APK aur Desktop dono par full proper fit dikhega. Square/tall poster ke liye neeche <strong>Full Poster (No Crop)</strong> select karein.
                </p>
              </div>

              {banner.imageUrl && (
                <div
                  className="relative rounded-2xl overflow-hidden border border-slate-200"
                  style={presentation.style}
                >
                  <img
                    src={banner.imageUrl}
                    alt={banner.title || `Poster ${index + 1}`}
                    onLoad={(e) => {
                      const w = e.currentTarget.naturalWidth;
                      const h = e.currentTarget.naturalHeight;
                      if (w && h) onImageLoadDims(w, h);
                    }}
                    className={`w-full h-44 sm:h-52 block ${
                      banner.imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                    }`}
                  />
                  {posterDims && (
                    <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[10px] font-extrabold backdrop-blur-xs">
                      Uploaded Size: {posterDims.w} × {posterDims.h} px
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdate({ imageUrl: '' })}
                    className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Remove Image
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Direct Image URL (Optional if uploaded above)
                  </label>
                  <input
                    type="text"
                    value={banner.imageUrl?.startsWith('data:image/') ? '' : banner.imageUrl || ''}
                    onChange={(e) => onUpdate({ imageUrl: e.target.value })}
                    placeholder={
                      banner.imageUrl?.startsWith('data:image/')
                        ? 'Uploaded image stored (paste https://... URL here to switch)'
                        : 'https://example.com/offer-poster.jpg'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Poster Title / Label</label>
                  <input
                    type="text"
                    value={banner.title || ''}
                    onChange={(e) => onUpdate({ title: e.target.value })}
                    placeholder="e.g. Weekend Mega Fruit Sale"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Image Fit Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdate({ imageFit: 'cover' })}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        (banner.imageFit || 'cover') === 'cover'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Fill Box (Cover)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdate({ imageFit: 'contain' })}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        banner.imageFit === 'contain'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Full Poster (No Crop)
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Optional Corner Tag / Coupon Pill (leave empty for clean poster)
                  </label>
                  <input
                    type="text"
                    value={banner.ctaText || ''}
                    onChange={(e) => onUpdate({ ctaText: e.target.value })}
                    placeholder="e.g. FLAT 30% OFF • SHOP NOW"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Banner Color Palette & Opacity */}
              <div className="space-y-3 bg-white rounded-2xl border border-slate-200/90 p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wide">
                    Color Theme &amp; Opacity
                  </label>
                  <span className="text-[11px] font-extrabold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    Opacity: {banner.bgOpacity ?? 100}%
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {BANNER_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdate({ theme: t.id })}
                      className={`p-2 rounded-xl border bg-white text-center text-[11px] font-extrabold transition-all cursor-pointer ${
                        banner.theme === t.id
                          ? 'ring-2 ring-slate-900 border-slate-900 shadow-xs'
                          : 'border-slate-200 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className={`h-4 w-full rounded-md bg-gradient-to-r ${t.preview} mb-1`} />
                      <span>{t.label}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        theme: 'custom',
                        customBgColor: banner.customBgColor || '#7c3aed',
                        customBgColorEnd: banner.customBgColorEnd || '#ec4899',
                      })
                    }
                    className={`p-2 rounded-xl border bg-white text-center text-[11px] font-extrabold transition-all cursor-pointer ${
                      banner.theme === 'custom'
                        ? 'ring-2 ring-slate-900 border-slate-900 shadow-xs'
                        : 'border-slate-200 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div
                      className="h-4 w-full rounded-md mb-1 border border-slate-200"
                      style={{
                        background: `linear-gradient(135deg, ${banner.customBgColor || '#7c3aed'}, ${
                          banner.customBgColorEnd || '#ec4899'
                        })`,
                      }}
                    />
                    <span>🎨 Custom</span>
                  </button>
                </div>

                {/* 0% - 100% Opacity Slider */}
                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="text-[11px] font-bold text-slate-700 shrink-0 min-w-[140px]">
                    Background Opacity: <span className="text-slate-950 font-black">{banner.bgOpacity ?? 100}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={banner.bgOpacity ?? 100}
                    onChange={(e) => onUpdate({ bgOpacity: Number(e.target.value) })}
                    className="flex-1 accent-slate-900 cursor-pointer"
                  />
                </div>

                {banner.theme === 'custom' && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                        Quick Palette Swatches:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {PALETTE_SWATCHES.map((sw) => (
                          <button
                            key={sw.name}
                            type="button"
                            title={sw.name}
                            onClick={() =>
                              onUpdate({
                                theme: 'custom',
                                customBgColor: sw.hex,
                                customBgColorEnd: sw.end,
                              })
                            }
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                              banner.customBgColor?.toLowerCase() === sw.hex.toLowerCase()
                                ? 'border-slate-950 scale-110 shadow-xs'
                                : 'border-slate-200'
                            }`}
                            style={{ background: `linear-gradient(135deg, ${sw.hex}, ${sw.end})` }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Primary Color</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={banner.customBgColor || '#7c3aed'}
                            onChange={(e) => onUpdate({ theme: 'custom', customBgColor: e.target.value })}
                            className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={banner.customBgColor || '#7c3aed'}
                            onChange={(e) => onUpdate({ theme: 'custom', customBgColor: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-700">Gradient End Color</label>
                          <button
                            type="button"
                            onClick={() => onUpdate({ customBgColorEnd: banner.customBgColor || '#7c3aed' })}
                            className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            Make Solid
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={banner.customBgColorEnd || '#ec4899'}
                            onChange={(e) => onUpdate({ theme: 'custom', customBgColorEnd: e.target.value })}
                            className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={banner.customBgColorEnd || '#ec4899'}
                            onChange={(e) => onUpdate({ theme: 'custom', customBgColorEnd: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-700 block mb-1">Banner Text Color</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'auto', label: 'Auto' },
                            { id: 'dark', label: 'Dark' },
                            { id: 'light', label: 'White' },
                          ].map((tc) => (
                            <button
                              key={tc.id}
                              type="button"
                              onClick={() => onUpdate({ customTextColor: tc.id })}
                              className={`py-2 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                (banner.customTextColor || 'auto') === tc.id
                                  ? 'bg-slate-900 text-amber-400 border-slate-900'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {tc.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Text Fields */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Top Badge Pill</label>
                  <input
                    type="text"
                    value={banner.badge || ''}
                    onChange={(e) => onUpdate({ badge: e.target.value })}
                    placeholder="e.g. Superfast 5km Hyperlocal Delivery"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Optional Action / Coupon Pill</label>
                  <input
                    type="text"
                    value={banner.ctaText || ''}
                    onChange={(e) => onUpdate({ ctaText: e.target.value })}
                    placeholder="e.g. USE CODE: ADIL50 (optional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Main Headline</label>
                  <input
                    type="text"
                    value={banner.title || ''}
                    onChange={(e) => onUpdate({ title: e.target.value })}
                    placeholder="Main banner headline..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Subtitle Description</label>
                  <input
                    type="text"
                    value={banner.subtitle || ''}
                    onChange={(e) => onUpdate({ subtitle: e.target.value })}
                    placeholder="Banner description..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Hero Card Right-Side Illustration / Mascot Backdrop */}
              <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block">
                      Hero Artwork / Backdrop Image (Optional Right-Side Graphic)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Pick a BharatBasket mockup graphic or upload your own right-side hero illustration.
                    </span>
                  </div>
                  <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Graphic</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onUploadPoster(f, true);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: 'Delivery Mascot', url: '/hero-emerald-banner.jpg' },
                    { label: 'Veggie Basket', url: '/veggie-cream-banner.jpg' },
                    { label: 'Flash Bag', url: '/flash-sale-banner.jpg' },
                    { label: 'None (Solid)', url: '' },
                  ].map((preset) => {
                    const active = (banner.imageUrl || '') === preset.url;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onUpdate({ imageUrl: preset.url })}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-all ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right-Side Stat Boxes */}
              <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                    Right-Side Stat Cards (Box 1 &amp; Box 2)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={banner.showStats !== false}
                      onChange={(e) => onUpdate({ showStats: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span>Show Stat Boxes</span>
                  </label>
                </div>

                {banner.showStats !== false && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Box 1 Big Value
                      </label>
                      <input
                        type="text"
                        value={banner.stat1Value || ''}
                        onChange={(e) => onUpdate({ stat1Value: e.target.value })}
                        placeholder="e.g. 10"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Box 1 Label
                      </label>
                      <input
                        type="text"
                        value={banner.stat1Label || ''}
                        onChange={(e) => onUpdate({ stat1Label: e.target.value })}
                        placeholder="e.g. Minutes avg"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Box 2 Big Value
                      </label>
                      <input
                        type="text"
                        value={banner.stat2Value || ''}
                        onChange={(e) => onUpdate({ stat2Value: e.target.value })}
                        placeholder="e.g. 0₹"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-black text-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                        Box 2 Label
                      </label>
                      <input
                        type="text"
                        value={banner.stat2Label || ''}
                        onChange={(e) => onUpdate({ stat2Label: e.target.value })}
                        placeholder="e.g. Free delivery > ₹199"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default BannerCardEditor;
