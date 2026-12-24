import React from 'react';
import {
  ShoppingBasket,
  Apple,
  Milk,
  Cookie,
  CupSoda,
  Utensils,
  Sparkles,
  ShoppingBag
} from 'lucide-react';

function getCategoryIcon(slug = '') {
  const s = slug.toLowerCase();
  if (s === 'all') return ShoppingBasket;
  if (s.includes('veg') || s.includes('fruit')) return Apple;
  if (s.includes('dairy') || s.includes('milk') || s.includes('bread') || s.includes('egg')) return Milk;
  if (s.includes('snack') || s.includes('munch')) return Cookie;
  if (s.includes('drink') || s.includes('juice') || s.includes('cold')) return CupSoda;
  if (s.includes('instant') || s.includes('pack') || s.includes('food')) return Utensils;
  if (s.includes('bath') || s.includes('body') || s.includes('care') || s.includes('beauty')) return Sparkles;
  return ShoppingBag;
}

const CategoryBar = ({ categories, activeCategory, setActiveCategory, transparent = false }) => {
  const items = [
    { _id: 'all', slug: 'all', name: 'All' },
    ...(categories || []),
  ];

  return (
    <div
      className={
        transparent
          ? 'relative z-20 bg-transparent border-b border-slate-900/10'
          : 'bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-2xs'
      }
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 overflow-x-auto flex items-stretch gap-5 sm:gap-8 no-scrollbar">
        {items.map((cat) => {
          const isActive = activeCategory === cat.slug;
          const Icon = getCategoryIcon(cat.slug);

          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`relative flex flex-col items-center justify-center gap-1 pt-2.5 pb-2.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap min-w-[56px] sm:min-w-[72px] ${
                isActive
                  ? 'text-[#06371B] font-extrabold'
                  : transparent
                  ? 'text-slate-900/75 hover:text-[#06371B] font-semibold'
                  : 'text-slate-600 hover:text-[#06371B] font-semibold'
              }`}
            >
              <Icon
                className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${
                  isActive
                    ? 'text-[#06371B] stroke-[2.25]'
                    : transparent
                    ? 'text-slate-900/80 stroke-[1.75]'
                    : 'text-[#14532D]/75 stroke-[1.75]'
                }`}
              />
              <span className="text-[11px] sm:text-xs tracking-tight leading-none">
                {cat.name}
              </span>

              {/* Active Bottom Underline Bar */}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#06371B] rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CategoryBar;
