import React, { memo } from 'react';
import { Plus, Minus, Store } from 'lucide-react';
import { useCart } from '../context/CartContext';

const ProductCard = ({ item, shop, showShopBadge = false, compact = false }) => {
  const { cartItems, activeShop: cartActiveShop, addToCart, updateQuantity } = useCart();
  const prod = item.product;
  const effectiveShop = shop || item.shop;
  const inCart =
    cartItems[prod._id] &&
    (!cartActiveShop?._id || !effectiveShop?._id || cartActiveShop._id === effectiveShop._id)
      ? cartItems[prod._id]
      : null;
  const activePrice = item.discountPrice || item.price;
  const hasDiscount = item.discountPrice && item.discountPrice < item.price;
  const discountPct = hasDiscount
    ? Math.round(((item.price - item.discountPrice) / item.price) * 100)
    : 0;
  const isOutOfStock = Number(item.stock ?? 1) <= 0;
  const isLowStock = item.stock > 0 && item.stock <= 5;

  return (
    <div
      className={`bg-white rounded-2xl border border-[#06371B]/[0.08] overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_rgba(6,55,27,0.04)] hover:shadow-[0_10px_22px_rgba(6,55,27,0.09)] hover:border-[#16A34A]/40 transition-all duration-200 group ${
        compact ? 'p-2.5' : 'p-2.5 sm:p-3'
      }`}
    >
      {/* Top Clean Studio Product Stage + Top-Left Green Discount Pill */}
      <div
        className={`relative w-full bg-[#F9FBF9] rounded-xl overflow-hidden flex items-center justify-center ${
          compact ? 'h-24 sm:h-28' : 'h-28 sm:h-34'
        }`}
      >
        <img
          src={prod.image}
          alt={prod.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain p-1.5 group-hover:scale-105 transition-transform duration-300"
        />

        {hasDiscount && (
          <span className="absolute top-1.5 left-1.5 bg-[#16A34A] text-white text-[9.5px] font-black px-2 py-0.5 rounded-full shadow-xs tracking-wide">
            {discountPct}% OFF
          </span>
        )}

        {isLowStock && (
          <span className="absolute top-1.5 right-1.5 bg-amber-400/95 text-[#0B2917] text-[8.5px] font-black px-1.5 py-0.5 rounded-full shadow-2xs">
            {item.stock} left
          </span>
        )}
      </div>

      {/* Product Info + Unit + Price & Square Green '+' CTA */}
      <div className="pt-2 flex-1 flex flex-col justify-between gap-2">
        <div>
          <h4 className="font-extrabold text-[12.5px] sm:text-[13px] text-[#0B2917] leading-snug line-clamp-2 min-h-[34px]">
            {prod.name}
          </h4>

          <div className="flex items-center justify-between gap-1 mt-0.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">
              ({prod.unit})
            </span>
          </div>

          {showShopBadge && effectiveShop?.name && (
            <p className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-semibold text-[#114226] bg-[#E9F9EC] px-1.5 py-0.5 rounded-md max-w-full">
              <Store className="w-2.5 h-2.5 shrink-0 text-[#16A34A]" />
              <span className="truncate">{effectiveShop.name}</span>
            </p>
          )}
        </div>

        {/* Bottom Price + Square Green '+' / Stepper */}
        <div className="pt-1 flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1 min-w-0">
            <span className="font-black text-[#0B2917] text-[14px] sm:text-[15px] tabular-nums leading-none">
              ₹{activePrice}
            </span>
            {hasDiscount && (
              <span className="text-[10.5px] text-slate-400 line-through tabular-nums truncate">
                ₹{item.price}
              </span>
            )}
          </div>

          {isOutOfStock ? (
            <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-400 font-extrabold text-[9px] uppercase shrink-0">
              Sold Out
            </span>
          ) : inCart ? (
            <div className="flex items-center gap-0.5 bg-[#16A34A] text-white rounded-lg p-0.5 shadow-xs shrink-0">
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, -1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-[#15803D] rounded-md text-white cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3 h-3 stroke-[2.75]" />
              </button>
              <span className="font-black text-[11px] px-1 tabular-nums">{inCart.quantity}</span>
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, 1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-[#15803D] rounded-md text-white cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3 h-3 stroke-[2.75]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(item, effectiveShop)}
              aria-label={`Add ${prod.name} to cart`}
              className="w-8 h-8 rounded-xl bg-[#16A34A] hover:bg-[#15803D] active:scale-95 text-white flex items-center justify-center shadow-[0_3px_10px_rgba(22,163,74,0.28)] transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(ProductCard);
