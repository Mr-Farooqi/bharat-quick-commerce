import React from 'react';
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
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_12px_26px_rgba(15,23,42,0.09)] hover:border-emerald-200 transition-all duration-200 group">
      {/* Top Edge-to-Edge Product Photo Stage */}
      <div className="relative h-36 sm:h-40 w-full bg-slate-100 overflow-hidden">
        <img
          src={prod.image}
          alt={prod.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Soft bottom vignette for crisp ETA pill contrast */}
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 via-black/5 to-transparent pointer-events-none" />

        {hasDiscount && (
          <span className="absolute top-0 left-0 bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-[10px] font-black px-2.5 py-1 rounded-br-xl shadow-xs tracking-wide">
            {discountPct}% OFF
          </span>
        )}

        {isLowStock && (
          <span className="absolute top-2 right-2 bg-amber-400/95 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
            Only {item.stock} left
          </span>
        )}

        <span className="absolute bottom-2 left-2 bg-white/95 backdrop-blur-md text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-black shadow-xs inline-flex items-center gap-1 tracking-wide">
          <Zap className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
          <span>{etaMins} MINS</span>
        </span>
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-extrabold text-[10px] tracking-wide uppercase truncate">
              {prod.unit}
            </span>
            {prod.brand && (
              <span className="text-[10px] font-bold text-slate-400 truncate">
                {prod.brand}
              </span>
            )}
          </div>

          <h4 className="font-extrabold text-[13px] text-slate-900 leading-snug line-clamp-2 min-h-[36px]">
            {prod.name}
          </h4>

          {showShopBadge && effectiveShop?.name && (
            <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50/90 border border-emerald-200/70 px-1.5 py-0.5 rounded-md max-w-full">
              <Store className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{effectiveShop.name}</span>
            </p>
          )}
        </div>

        {/* Pricing & Quick Add Stepper */}
        <div className="pt-2.5 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            {hasDiscount && (
              <span className="text-[10px] font-extrabold text-emerald-600 block leading-none mb-0.5">
                Save ₹{item.price - activePrice}
              </span>
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="font-black text-slate-950 text-[15px] tabular-nums leading-none">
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
            <div className="flex items-center gap-1 bg-emerald-600 text-white rounded-xl p-1 shadow-sm shadow-emerald-600/20">
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, -1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-emerald-700 rounded-lg text-white font-black text-xs cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-black text-xs px-1.5 tabular-nums">{inCart.quantity}</span>
              <button
                type="button"
                onClick={() => updateQuantity(prod._id, 1)}
                className="w-6 h-6 flex items-center justify-center hover:bg-emerald-700 rounded-lg text-white font-black text-xs cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(item, effectiveShop)}
              className="px-4 py-1.5 bg-white hover:bg-emerald-600 text-emerald-700 hover:text-white border-2 border-emerald-600 rounded-xl font-black text-xs tracking-wide transition-all active:scale-95 cursor-pointer shadow-2xs"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
