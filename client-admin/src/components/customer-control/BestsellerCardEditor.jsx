import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Upload,
  X,
  ShoppingBag
} from 'lucide-react';

const BestsellerCardEditor = ({
  item,
  index,
  totalCount,
  categories,
  isExpanded,
  onToggleExpand,
  onUpdate,
  onMove,
  onDuplicate,
  onRemove,
  onUploadSlotImage,
}) => {
  const images = [0, 1, 2, 3].map((slot) => item.images?.[slot] || '');

  const setSlotImage = (slotIdx, url) => {
    const nextImgs = [...images];
    nextImgs[slotIdx] = url;
    onUpdate({ images: nextImgs });
  };

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden ${
        item.active !== false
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
          {/* Mini 2x2 Grid Thumbnail */}
          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 p-1 grid grid-cols-2 gap-0.5 shrink-0">
            {images.map((src, sIdx) => (
              <div key={sIdx} className="rounded bg-white overflow-hidden flex items-center justify-center">
                {src ? (
                  <img src={src} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                )}
              </div>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-slate-900">
                #{index + 1} • {item.title || 'Untitled Category'}
              </span>
              {item.moreText && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {item.moreText === 'auto' ? 'Live Product Count' : item.moreText}
                </span>
              )}
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  item.active !== false
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {item.active !== false ? 'Active' : 'Hidden'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
              {images.filter(Boolean).length}/4 images set • Links to:{' '}
              {item.categorySlug && item.categorySlug !== 'all' ? item.categorySlug : 'All Products'}
            </p>
          </div>
        </div>

        {/* Toolbar Actions */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[11px] font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={item.active !== false}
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

          <button
            type="button"
            onClick={onRemove}
            title="Delete Category"
            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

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

      {/* Expanded Category & 4-Image Editor */}
      {isExpanded && (
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Category Name
              </label>
              <input
                type="text"
                value={item.title || ''}
                onChange={(e) => onUpdate({ title: e.target.value })}
                placeholder="e.g. Chips & Namkeen"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-xs font-bold text-slate-700">Count Pill Badge</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdate({ moreText: 'auto' })}
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md cursor-pointer ${
                      (item.moreText || 'auto') === 'auto'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Auto Count
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ moreText: '' })}
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md cursor-pointer ${
                      item.moreText === ''
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Hide
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={item.moreText === 'auto' ? '' : item.moreText || ''}
                onChange={(e) => onUpdate({ moreText: e.target.value })}
                placeholder={
                  (item.moreText || 'auto') === 'auto'
                    ? 'Auto: live shop product count (e.g. 2 items)'
                    : 'Custom text or +{count} items'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                On Tap Open Store Category
              </label>
              <select
                value={item.categorySlug || 'all'}
                onChange={(e) => onUpdate({ categorySlug: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                <option value="all">All Store Products (Scroll Down)</option>
                {(categories || []).map((cat) => (
                  <option key={cat._id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4 Product Image Slots */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h5 className="text-xs font-black text-slate-900">
                  4 Category Product Images (2×2 Tile Grid)
                </h5>
                <p className="text-[11px] text-slate-500">
                  Har slot me image upload karein ya direct URL paste karein (Recommended: square 300×300 px).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((slotIdx) => {
                const src = images[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                        Image #{slotIdx + 1}
                      </span>
                      {src && (
                        <button
                          type="button"
                          onClick={() => setSlotImage(slotIdx, '')}
                          title="Clear Image"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="aspect-square rounded-xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center">
                      {src ? (
                        <img
                          src={src}
                          alt={`Slot ${slotIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-300">
                          <ShoppingBag className="w-6 h-6" />
                          <span className="text-[10px] font-bold">Empty</span>
                        </div>
                      )}
                    </div>

                    <label className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{src ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onUploadSlotImage(slotIdx, f);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>

                    <input
                      type="text"
                      value={src.startsWith('data:image/') ? '' : src}
                      onChange={(e) => setSlotImage(slotIdx, e.target.value)}
                      placeholder={src.startsWith('data:image/') ? 'Uploaded (or paste URL)' : 'Or paste image URL'}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-medium"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BestsellerCardEditor;
