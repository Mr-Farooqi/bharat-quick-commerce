import React, { memo } from 'react';
import { Zap, Plus, Minus, Store } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';

const ProductCard = ({ item, shop, showShopBadge = false }) => {
  const { cartItems, activeShop: cartActiveShop, addToCart, updateQuantity } = useCart();
  const { config } = useConfig();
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
  const etaMins = config?.deliveryAvgMins || '10';
  const isOutOfStock = Number(item.stock ?? 1) <= 0;
  const isLowStock = item.stock > 0 && item.stock <= 5;

  return (
    <div className="bg-white rounded-2xl border border-[#06371B]/[0.08] overflow-hidden flex flex-col justify-between shadow-[0_2px_12px_-2px_rgba(6,55,27,0.05)] hover:shadow-[0_12px_24px_-4px_rgba(6,55,27,0.12)] hover:border-[#15803D]/35 transition-all duration-200 group">
      {/* Top Studio Photo Stage */}
      <div className="relative h-36 sm:h-40 w-full bg-[#F6F8F6] overflow-hidden">
        <img
          src={prod.image}
          alt={prod.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Soft bottom vignette for crisp ETA pill readability */}
        <div className="absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-black/22 via-black/5 to-transparent pointer-events-none" />

        {hasDiscount && (
          <span className="absolute top-0 left-0 bg-gradient-to-r from-[#06371B] to-[#0D522B] text-[#D9F99D] text-[9.5px] font-black px-2.5 py-1 rounded-br-xl shadow-xs tracking-wider">
            {discountPct}% OFF
          </span>
        )}

        {isLowStock && (
          <span className="absolute top-2 right-2 bg-amber-400/95 text-[#0B2917] text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
            Only {item.stock} left
          </span>
        )}

        <span className="absolute bottom-2 left-2 bg-white/95 text-[#0B2917] border border-black/5 px-2 py-0.5 rounded-full text-[9px] font-extrabold shadow-xs inline-flex items-center gap-1 tracking-wide">
          <Zap className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
          <span>{etaMins} MINS</span>
        </span>
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className="inline-block px-2 py-0.5 rounded-md bg-[#F2F5F2] text-[#3E5645] font-bold text-[10px] tracking-wide uppercase truncate">
              {prod.unit}
            </span>
            {prod.brand && (
              <span className="text-[10px] font-semibold text-[#5B7062] truncate">
                {prod.brand}
              </span>
            )}
          </div>

          <h4 className="font-extrabold text-[13px] text-[#0B2917] leading-snug line-clamp-2 min-h-[36px]">
            {prod.name}
          </h4>

          {showShopBadge && effectiveShop?.name && (
            <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#114226] bg-[#F2F7F3] border border-[#06371B]/10 px-1.5 py-0.5 rounded-md max-w-full">
              <Store className="w-2.5 h-2.5 shrink-0 text-[#15803D]" />
              <span className="truncate">{effectiveShop.name}</span>
            </p>
          )}
        </div>

        {/* Pricing & Refined Quick Add Stepper */}
        <div className="pt-2.5 border-t border-[#06371B]/[0.06] flex items-end justify-between gap-2">
          <div>
            {hasDiscount && (
              <span className="text-[10px] font-extrabold text-[#15803D] block leading-none mb-0.5">
                Save ₹{item.price - activePrice}
              </span>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="font-black text-[#06371B] text-[15px] tabular-nums leading-none">
                ₹{activePrice}
              </span>
              {hasDiscount && (
                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                  ₹{item.price}
                </span>
              )}
            </div>
          </div>

          {isOutOfStock ? (
            <span className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 font-extrabold text-[10px] uppercase">
              Out of Stock
            </span>
          ) : inCart ? (
            <div className="flex items-center gap-1 bg-gradient-to-r from-[#06371B] to-[#0D522B] text-white rounded-xl p-1 shadow-[0_3px_10px_rgba(6,55,27,0.22)]">
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, -1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-white/15 rounded-lg text-[#D9F99D] font-black text-xs cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-black text-xs px-1.5 tabular-nums text-white">{inCart.quantity}</span>
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, 1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-white/15 rounded-lg text-[#D9F99D] font-black text-xs cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(item, effectiveShop)}
              className="px-4 py-1.5 bg-white hover:bg-[#06371B] text-[#06371B] hover:text-[#D9F99D] border-[1.5px] border-[#15803D]/70 hover:border-[#06371B] rounded-xl font-black text-xs tracking-wide transition-all active:scale-95 cursor-pointer shadow-[0_2px_6px_rgba(6,55,27,0.08)]"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(ProductCard);
