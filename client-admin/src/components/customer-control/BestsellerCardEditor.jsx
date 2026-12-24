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
  const coverImage = item.images?.[0] || item.images?.find(Boolean) || '';

  const setCoverImage = (url) => {
    const existing = Array.isArray(item.images) ? item.images : ['', '', '', ''];
    const nextImgs = [url, existing[1] || '', existing[2] || '', existing[3] || ''];
    onUpdate({ images: nextImgs });
  };

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden ${
        item.active !== false
          ? 'bg-white border-[#06371B]/12 shadow-xs'
          : 'bg-slate-50 border-dashed border-slate-300 opacity-85'
      }`}
    >
      {/* Compact Collapsible Accordion Header */}
      <div
        onClick={onToggleExpand}
        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#F8FAF7] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Single Clean Mint-White Cover Thumbnail matching New Customer App */}
          <div className="w-11 h-11 rounded-xl bg-[#F4FBF5] border border-[#06371B]/10 overflow-hidden flex items-center justify-center shrink-0 p-1">
            {coverImage ? (
              <img src={coverImage} alt="" className="w-full h-full object-cover rounded-lg" />
            ) : (
              <ShoppingBag className="w-4 h-4 text-[#16A34A]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-[#0B2917]">
                #{index + 1} • {item.title || 'Untitled Card'}
              </span>
              {item.moreText && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E9F9EC] text-[#16A34A] border border-[#16A34A]/20">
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
              {coverImage ? 'Cover image ready' : 'No cover image'} • Opens:{' '}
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
            title="Delete Card"
            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="ml-1 px-2.5 py-1.5 rounded-lg bg-[#06371B] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{isExpanded ? 'Hide' : 'Edit'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Single-Cover Bestseller Card Editor */}
      {isExpanded && (
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-[#F8FAF7] space-y-4">
          <div className="bg-white rounded-2xl border border-[#06371B]/10 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Card Title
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
                <label className="text-xs font-bold text-slate-700">Badge Pill</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdate({ moreText: 'auto' })}
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md cursor-pointer ${
                      (item.moreText || '') === 'auto'
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Auto Count
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ moreText: '' })}
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md cursor-pointer ${
                      !item.moreText
                        ? 'bg-[#06371B] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Clean (None)
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={item.moreText === 'auto' ? '' : item.moreText || ''}
                onChange={(e) => onUpdate({ moreText: e.target.value })}
                placeholder={
                  item.moreText === 'auto'
                    ? 'Auto: live item count'
                    : 'Leave blank for clean mockup card'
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

          {/* Single Cover Artwork Card */}
          <div className="bg-white rounded-2xl border border-[#06371B]/10 p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 rounded-2xl bg-[#F4FBF5] border border-[#06371B]/10 overflow-hidden flex items-center justify-center relative shrink-0 p-1.5">
              {coverImage ? (
                <>
                  <img
                    src={coverImage}
                    alt={item.title || 'Cover'}
                    className="w-full h-full object-cover rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    title="Clear Image"
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-950/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <ShoppingBag className="w-8 h-8 text-[#16A34A]/50" />
              )}
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h5 className="text-xs font-black text-[#0B2917]">
                    Showcase Card Image (Recommended: 300 × 300 px)
                  </h5>
                  <p className="text-[11px] text-slate-500">
                    Matches the new Mint-White BharatBasket Customer App card style.
                  </p>
                </div>
                <label className="px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{coverImage ? 'Replace Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadSlotImage(0, f);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:bg-white focus:outline-none focus:border-[#16A34A]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BestsellerCardEditor;
