import React, { useState, useEffect, useMemo } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  ShoppingBag,
  ArrowLeft,
  Clock,
  Eye,
  RotateCcw,
  Store,
  ArrowUpDown,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Receipt,
  Package,
  Bike,
  Check
} from 'lucide-react';

const ACTIVE_STATUSES = new Set(['placed', 'confirmed', 'packing', 'ready_for_pickup', 'out_for_delivery']);

const MILESTONES = [
  { key: 'placed', label: 'Placed' },
  { key: 'packing', label: 'Packing' },
  { key: 'ready', label: 'Ready' },
  { key: 'onway', label: 'On Way' },
  { key: 'delivered', label: 'Delivered' },
];

function getOrderProgressMeta(ord, nowMs) {
  const status = String(ord?.status || 'placed');
  const createdMs = ord?.createdAt ? new Date(ord.createdAt).getTime() : nowMs;
  const elapsedMins = Math.max(0, Math.floor((nowMs - createdMs) / 60000));

  if (status === 'cancelled') {
    return {
      isCancelled: true,
      isDelivered: false,
      stepIdx: 0,
      percent: 100,
      locationText: 'Ye order cancel kar diya gaya hai',
      etaText: 'Cancelled',
      barClass: 'bg-rose-500',
      etaClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }

  if (status === 'delivered') {
    return {
      isCancelled: false,
      isDelivered: true,
      stepIdx: 4,
      percent: 100,
      locationText: 'Order safely aapke address par deliver ho gaya hai',
      etaText: 'Delivered',
      barClass: 'bg-gradient-to-r from-emerald-500 to-[#0c831f]',
      etaClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }

  if (status === 'out_for_delivery') {
    const etaMin = Math.max(3, Math.min(8, 8 - Math.floor(elapsedMins / 3)));
    return {
      isCancelled: false,
      isDelivered: false,
      stepIdx: 3,
      percent: 84,
      locationText:
        ord?.deliveryMode === 'self'
          ? 'Store staff aapka order lekar raste me hai'
          : 'Delivery partner aapke doorstep ke raste me hai',
      etaText: `${etaMin} mins me delivery`,
      barClass: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-purple-600',
      etaClass: 'bg-purple-50 text-purple-800 border-purple-200',
    };
  }

  if (status === 'ready_for_pickup') {
    const etaMin = Math.max(5, Math.min(10, 10 - Math.floor(elapsedMins / 2)));
    return {
      isCancelled: false,
      isDelivered: false,
      stepIdx: 2,
      percent: 64,
      locationText: 'Order pack hokar dispatch ke liye bilkul ready hai',
      etaText: `${etaMin} mins me delivery`,
      barClass: 'bg-gradient-to-r from-amber-400 via-emerald-500 to-cyan-600',
      etaClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    };
  }

  if (status === 'packing') {
    const etaMin = Math.max(7, Math.min(12, 12 - Math.floor(elapsedMins / 2)));
    return {
      isCancelled: false,
      isDelivered: false,
      stepIdx: 1,
      percent: 42,
      locationText: 'Store par aapka samaan pack ho raha hai',
      etaText: `${etaMin} mins me delivery`,
      barClass: 'bg-gradient-to-r from-amber-400 to-emerald-500',
      etaClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }

  const etaMin = Math.max(9, Math.min(15, 15 - Math.floor(elapsedMins / 2)));
  return {
    isCancelled: false,
    isDelivered: false,
    stepIdx: 0,
    percent: status === 'confirmed' ? 24 : 18,
    locationText:
      status === 'confirmed'
        ? 'Store ne order accept kar liya hai, packing shuru hone wali hai'
        : 'Order store par pahunch gaya hai, confirmation pending hai',
    etaText: `${etaMin} mins me delivery`,
    barClass: 'bg-gradient-to-r from-blue-500 to-emerald-500',
    etaClass: 'bg-blue-50 text-blue-700 border-blue-200',
  };
}

const MyOrders = ({ onBack, onTrackOrder, refreshKey = 0 }) => {
  const { user } = useAuth();
  const { cartItems, activeShop: cartActiveShop, mergeOrderIntoCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'delivered'
  const [repeatingOrderId, setRepeatingOrderId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchOrders = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const res = await api.get('/customer/orders');
      const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
      setOrders(list);
    } catch (err) {
      console.error('Failed to load customer orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const pollTimer = setInterval(() => {
      fetchOrders(false);
    }, 8000);
    const clockTimer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => {
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!user?._id) return;
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      socket.emit('joinCustomer', user._id);
      orders
        .filter((o) => ACTIVE_STATUSES.has(o.status))
        .forEach((o) => socket.emit('joinOrder', o._id));
    });
    socket.on('orderStatusUpdated', (data) => {
      if (!data?.orderId) return;
      setOrders((prev) =>
        prev.map((o) =>
          String(o._id) === String(data.orderId)
            ? { ...o, status: data.status || o.status, deliveryPartner: data.deliveryPartner || o.deliveryPartner }
            : o
        )
      );
    });
    return () => {
      socket.disconnect();
    };
  }, [user?._id, orders.length]);

  const counts = useMemo(() => {
    let active = 0;
    let delivered = 0;
    for (const o of orders) {
      if (ACTIVE_STATUSES.has(o.status)) active++;
      if (o.status === 'delivered') delivered++;
    }
    return { all: orders.length, active, delivered };
  }, [orders]);

  // Strict chronological sequence + status filter
  const orderedList = useMemo(() => {
    const filtered = orders.filter((ord) => {
      if (statusFilter === 'active') return ACTIVE_STATUSES.has(ord.status);
      if (statusFilter === 'delivered') return ord.status === 'delivered';
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime() || 0;
      const timeB = new Date(b.createdAt).getTime() || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });

    return sorted;
  }, [orders, sortOrder, statusFilter]);

  const handleRepeatOrder = async (ord) => {
    if (!ord?.shop?._id || !Array.isArray(ord.items) || ord.items.length === 0) {
      setFeedback({ type: 'error', text: 'This order cannot be repeated because store or item data is missing.' });
      return;
    }

    if (
      Object.keys(cartItems).length > 0 &&
      cartActiveShop?._id &&
      cartActiveShop._id !== ord.shop._id
    ) {
      const ok = window.confirm(
        `Your cart already has items from "${cartActiveShop.name}". Replace cart to repeat order from "${ord.shop.name}"?`
      );
      if (!ok) return;
    }

    setFeedback(null);
    setRepeatingOrderId(ord._id);

    try {
      const res = await api.get(`/customer/shops/${ord.shop._id}/products`);
      const liveShop = res.data?.shop;
      const shopProducts = Array.isArray(res.data?.products) ? res.data.products : [];

      if (liveShop && liveShop.isOpen === false) {
        setFeedback({
          type: 'error',
          text: `${ord.shop.name} is currently closed. Please try again when the store opens.`,
        });
        return;
      }

      const inventoryByProductId = new Map();
      for (const sp of shopProducts) {
        const pid = String(sp.product?._id || sp.product || '');
        if (pid) inventoryByProductId.set(pid, sp);
      }

      const itemsToCart = [];
      let skippedCount = 0;

      for (const ordItem of ord.items) {
        const pid = String(ordItem.product?._id || ordItem.product || '');
        const sp = inventoryByProductId.get(pid);
        if (!sp || !sp.isAvailable || Number(sp.stock ?? 0) <= 0) {
          skippedCount++;
          continue;
        }
        const qty = Math.min(Number(ordItem.quantity || 1), Number(sp.stock || 99));
        itemsToCart.push({
          productId: sp.product._id,
          name: sp.product.name || ordItem.name,
          unit: sp.product.unit || ordItem.unit,
          image: sp.product.image || ordItem.image,
          price: sp.discountPrice || sp.price,
          mrp: sp.price,
          quantity: qty,
          maxStock: sp.stock,
        });
      }

      if (itemsToCart.length === 0) {
        setFeedback({
          type: 'error',
          text: `None of the items from ${ord.orderNumber} are currently in stock at ${ord.shop.name}.`,
        });
        return;
      }

      const shopPayload = {
        _id: ord.shop._id,
        name: liveShop?.name || ord.shop.name,
        address: liveShop?.address || ord.shop.address,
        phone: ord.shop.phone,
        bannerImage: liveShop?.bannerImage || ord.shop.bannerImage,
      };

      mergeOrderIntoCart(itemsToCart, shopPayload);

      if (skippedCount > 0) {
        setFeedback({
          type: 'success',
          text: `Added ${itemsToCart.length} of ${ord.items.length} items from ${ord.orderNumber} (${skippedCount} unavailable item skipped).`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Repeated ${ord.orderNumber}! All ${itemsToCart.length} items added to your cart.`,
        });
      }
    } catch (err) {
      console.error('Repeat order failed:', err);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not load live store stock to repeat this order.',
      });
    } finally {
      setRepeatingOrderId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-7 space-y-4">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer shrink-0"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4 text-slate-800" />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
              Order Again &amp; History
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
              All orders in chronological sequence • Repeat any order in 1 tap
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Filter & Sequence Sort Controls */}
      {!loading && orders.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'active', label: `Live (${counts.active})` },
              { id: 'delivered', label: `Delivered (${counts.delivered})` },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      )}

      {/* Repeat Order Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-150 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2.5">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading your orders in sequence...</p>
        </div>
      ) : orderedList.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-slate-200/80 shadow-xs">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="font-black text-slate-800 text-sm">
            {orders.length === 0 ? 'No orders yet' : 'No orders in this filter'}
          </h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            {orders.length === 0
              ? 'Place your first grocery order to repeat it in 1 tap anytime!'
              : 'Switch back to All orders to see your complete order sequence.'}
          </p>
          <button
            type="button"
            onClick={orders.length === 0 ? onBack : () => setStatusFilter('all')}
            className="mt-5 px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs rounded-xl cursor-pointer transition-colors"
          >
            {orders.length === 0 ? 'Browse Products' : 'Show All Orders'}
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {orderedList.map((ord, idx) => {
            const progress = getOrderProgressMeta(ord, nowMs);
            const seqNumber = idx + 1;
            const totalQty = (ord.items || []).reduce((acc, it) => acc + Number(it.quantity || 1), 0);
            const isRepeating = repeatingOrderId === ord._id;

            return (
              <div
                key={ord._id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)] transition-all"
              >
                {/* Top Card Header: Sequence # + Order Number + Date (Status pill removed) */}
                <div className="px-4 sm:px-5 pt-4 pb-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-xl bg-slate-900 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs"
                      title={`Order #${seqNumber} in sequence`}
                    >
                      #{seqNumber}
                    </span>
                    <div className="min-w-0">
                      <span className="font-black text-slate-900 text-xs sm:text-sm tracking-tight block">
                        {ord.orderNumber}
                      </span>
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          •{' '}
                          {new Date(ord.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Store & Payment Pill */}
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200/80 text-slate-700 font-bold max-w-[180px]">
                      <Store className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{ord.shop?.name || 'Partner Store'}</span>
                    </span>
                    {ord.paymentMethod && (
                      <span className="px-2 py-1 rounded-xl bg-slate-100 text-slate-600 font-extrabold text-[10px] uppercase">
                        {ord.paymentMethod}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Delivery Progress Bar & ETA Strip */}
                <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-b from-slate-50/50 to-white border-b border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          progress.isCancelled
                            ? 'bg-rose-500'
                            : progress.isDelivered
                              ? 'bg-emerald-500'
                              : 'bg-emerald-500 animate-pulse'
                        }`}
                      />
                      <p className="text-xs font-extrabold text-slate-900 leading-snug">
                        {progress.locationText}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border shrink-0 ${progress.etaClass}`}
                    >
                      {progress.isDelivered ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : progress.isCancelled ? (
                        <AlertCircle className="w-3 h-3" />
                      ) : (
                        <Bike className="w-3 h-3" />
                      )}
                      <span>{progress.etaText}</span>
                    </span>
                  </div>

                  {/* Animated Progress Track */}
                  {!progress.isCancelled && (
                    <div className="space-y-1.5">
                      <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          style={{ width: `${progress.percent}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${progress.barClass} ${
                            !progress.isDelivered ? 'animate-pulse' : ''
                          }`}
                        />
                      </div>

                      <div className="grid grid-cols-5 gap-1 pt-0.5">
                        {MILESTONES.map((ms, mIdx) => {
                          const done = progress.isDelivered || mIdx < progress.stepIdx;
                          const current = !progress.isDelivered && mIdx === progress.stepIdx;
                          return (
                            <div key={ms.key} className="flex flex-col items-center text-center">
                              <span
                                className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black transition-all ${
                                  done
                                    ? 'bg-[#0c831f] text-white'
                                    : current
                                      ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300/60'
                                      : 'bg-slate-200 text-slate-400'
                                }`}
                              >
                                {done ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : mIdx + 1}
                              </span>
                              <span
                                className={`text-[9px] mt-0.5 leading-tight truncate max-w-full ${
                                  done || current
                                    ? 'font-extrabold text-slate-800'
                                    : 'font-semibold text-slate-400'
                                }`}
                              >
                                {ms.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Items List Strip */}
                <div className="px-4 sm:px-5 py-3.5 space-y-2">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {(ord.items || []).map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-2xl bg-slate-50/90 border border-slate-200/70 shrink-0 max-w-[210px]"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 text-[11px] leading-tight truncate max-w-[130px]">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                            {item.quantity} × ₹{item.price}
                            {item.unit ? ` • ${item.unit}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Footer: Total + Track Live + Repeat Same Order */}
                <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide block leading-none">
                        Total Bill • {totalQty} {totalQty === 1 ? 'item' : 'items'}
                      </span>
                      <span className="font-black text-slate-950 text-base tabular-nums">
                        ₹{ord.totalAmount}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => onTrackOrder(ord)}
                      className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-600" />
                      <span>Track Live</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRepeatOrder(ord)}
                      disabled={isRepeating}
                      className="flex-1 sm:flex-initial px-4 py-2.5 bg-[#0c831f] hover:bg-[#0a6f1a] active:scale-[0.98] text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-700/20 transition-all cursor-pointer disabled:opacity-65"
                    >
                      <RotateCcw className={`w-3.5 h-3.5 stroke-[2.5] ${isRepeating ? 'animate-spin' : ''}`} />
                      <span>{isRepeating ? 'Repeating...' : 'Repeat Same Order'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrders;
