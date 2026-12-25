import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import DeliveryRoadTracker from './DeliveryRoadTracker';
import {
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  Bike,
  Sparkles,
  MapPin,
  Store,
  X,
  Phone,
  ShieldCheck,
  Receipt,
  AlertCircle,
  Check,
} from 'lucide-react';

const STEPS = [
  { key: 'placed', label: 'Order Placed', desc: 'Order received by partner store', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', desc: 'Store accepted your order', icon: CheckCircle2 },
  { key: 'packing', label: 'Packing Items', desc: 'Freshly packing your groceries', icon: Package },
  { key: 'ready_for_pickup', label: 'Ready to Dispatch', desc: 'Packed & awaiting handover', icon: PackageCheck },
  { key: 'out_for_delivery', label: 'On the Way', desc: 'Out for delivery to your doorstep', icon: Bike },
  { key: 'delivered', label: 'Delivered', desc: 'Safely handed over to you', icon: Sparkles },
];

const ETA_MAP = {
  placed: '12–15 mins',
  confirmed: '10–14 mins',
  packing: '8–12 mins',
  ready_for_pickup: '6–10 mins',
  out_for_delivery: '3–7 mins',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const OrderTrackingModal = ({ order, onClose }) => {
  const [currentOrder, setCurrentOrder] = useState(order);

  useEffect(() => {
    setCurrentOrder(order);
  }, [order?._id, order?.status, order?.deliveryOtp]);

  useEffect(() => {
    if (!order?._id) return;

    // Fetch latest order details immediately (ensures deliveryOtp & rider details are fresh)
    api
      .get(`/customer/orders/${order._id}`)
      .then((res) => {
        if (res.data?.success && res.data?.order) {
          setCurrentOrder(res.data.order);
        }
      })
      .catch(() => {});

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      socket.emit('joinOrder', order._id);
    });

    socket.on('orderStatusUpdated', (data) => {
      if (data?.orderId && String(data.orderId) !== String(order._id)) return;
      setCurrentOrder((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: data.status || prev.status,
          deliveryPartner: data.deliveryPartner || prev.deliveryPartner,
          deliveryOtp:
            data.status === 'out_for_delivery'
              ? data.deliveryOtp || prev.deliveryOtp
              : data.status && data.status !== 'out_for_delivery'
                ? undefined
                : prev.deliveryOtp,
        };
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [order?._id]);

  if (!currentOrder) return null;

  const isCancelled = currentOrder.status === 'cancelled';
  const isDelivered = currentOrder.status === 'delivered';
  const isOnTheWay = currentOrder.status === 'out_for_delivery';

  const rawIdx = STEPS.findIndex((s) => s.key === currentOrder.status);
  const currentStepIndex = rawIdx >= 0 ? rawIdx : 0;
  const progressPercent = isCancelled
    ? 100
    : Math.max(12, Math.round(((currentStepIndex + 1) / STEPS.length) * 100));
  const roadStepIdx = isDelivered ? 4 : Math.min(4, Math.max(0, currentStepIndex - 1));
  const etaDisplay = ETA_MAP[currentOrder.status] || '10–15 mins';
  const totalUnits = (currentOrder.items || []).reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
        aria-hidden="true"
      />

      {/* Responsive Bottom-Sheet (Mobile) / Centered Card (Desktop) */}
      <div className="relative z-10 w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-[#F8FAF7] rounded-t-[28px] sm:rounded-3xl shadow-2xl border border-emerald-950/10 overflow-hidden animate-in fade-in duration-200">
        {/* Sticky Emerald Header */}
        <div className="shrink-0 bg-gradient-to-br from-[#052E16] via-[#06371B] to-[#0E532B] text-white px-4 sm:px-6 pt-3 pb-4 sm:py-5 relative">
          {/* Mobile Pull Pill */}
          <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-3 sm:hidden" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tracking"
            className="absolute right-4 top-4 sm:right-5 sm:top-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  isCancelled
                    ? 'bg-rose-500/90 text-white'
                    : isDelivered
                      ? 'bg-[#D9F99D] text-[#052E16]'
                      : 'bg-white/15 text-[#D9F99D] border border-white/20'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isCancelled
                      ? 'bg-white'
                      : isDelivered
                        ? 'bg-[#052E16]'
                        : 'bg-[#B4F72E] animate-ping'
                  }`}
                />
                <span>
                  {isCancelled
                    ? 'Order Cancelled'
                    : isDelivered
                      ? 'Delivered Successfully'
                      : `Live Tracking • ETA ${etaDisplay}`}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                {currentOrder.orderNumber}
              </h3>
              <span className="text-[11px] font-semibold text-emerald-100/80">
                • {totalUnits} {totalUnits === 1 ? 'item' : 'items'} • ₹{currentOrder.totalAmount}
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-emerald-100/90 flex items-center gap-1.5 truncate">
              <Store className="w-3.5 h-3.5 text-[#D9F99D] shrink-0" />
              <span className="truncate">
                From <strong className="text-white">{currentOrder.shop?.name || 'BharatBasket Store'}</strong>
              </span>
            </p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs">
          {/* Status Visual: Road Tracker OR Cancelled Notice */}
          {isCancelled ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-rose-950">This order was cancelled</h4>
                <p className="text-[11px] text-rose-700 mt-0.5 leading-snug">
                  You can reorder the items anytime from the Orders tab in 1 tap.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-[#06371B]">
                  {STEPS[currentStepIndex]?.label}
                </span>
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {etaDisplay}
                </span>
              </div>
              <DeliveryRoadTracker
                percent={progressPercent}
                stepIdx={roadStepIdx}
                isDelivered={isDelivered}
                showMilestones
              />
            </div>
          )}

          {/* 4-Digit Delivery Verification OTP (shown only when On the Way) */}
          {isOnTheWay && currentOrder.deliveryOtp && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-[#052E16] via-[#06371B] to-[#0E532B] text-white shadow-md border border-emerald-800/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#D9F99D] text-[#052E16] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#D9F99D] block">
                      Delivery Verification PIN
                    </span>
                    <p className="text-[11px] text-emerald-100/90 font-semibold leading-snug">
                      Share this 4-digit OTP before receiving your order
                    </p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 pt-0.5">
                {String(currentOrder.deliveryOtp)
                  .slice(0, 4)
                  .split('')
                  .map((digit, idx) => (
                    <span
                      key={idx}
                      className="h-11 rounded-xl bg-[#D9F99D] text-[#052E16] font-black text-xl flex items-center justify-center shadow-xs tabular-nums"
                    >
                      {digit}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {/* Assigned Delivery Partner Card */}
          {currentOrder.deliveryPartner && (
            <div className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-lg shrink-0">
                  🛵
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider block">
                    Delivery Partner
                  </span>
                  <p className="font-black text-slate-900 text-xs sm:text-sm truncate">
                    {currentOrder.deliveryPartner.name}
                  </p>
                </div>
              </div>
              {currentOrder.deliveryPartner.phone && (
                <a
                  href={`tel:${currentOrder.deliveryPartner.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#06371B] hover:bg-[#0B4D26] text-[#D9F99D] font-black text-[11px] shrink-0 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Rider</span>
                </a>
              )}
            </div>
          )}

          {/* Compact Live Progress Timeline */}
          {!isCancelled && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-3">
                Order Progress Timeline
              </h4>
              <div className="space-y-4 relative before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {STEPS.map((step, idx) => {
                  const isPast = isDelivered ? idx <= currentStepIndex : idx < currentStepIndex;
                  const isCurrent = !isDelivered && idx === currentStepIndex;
                  const Icon = step.icon;

                  return (
                    <div key={step.key} className="flex items-start gap-3 relative z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isPast
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : isCurrent
                              ? 'bg-[#B4F72E] text-[#052E16] ring-4 ring-[#B4F72E]/30 shadow-sm'
                              : 'bg-white border-2 border-slate-200 text-slate-400'
                        }`}
                      >
                        {isPast ? <Check className="w-4 h-4 stroke-[2.7]" /> : <Icon className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0 pt-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5
                            className={`font-black leading-tight ${
                              isCurrent
                                ? 'text-xs sm:text-sm text-[#06371B]'
                                : isPast
                                  ? 'text-xs text-emerald-800'
                                  : 'text-xs text-slate-400'
                            }`}
                          >
                            {step.label}
                          </h5>
                          {isCurrent && (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              Live Now
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] mt-0.5 ${isCurrent || isPast ? 'text-slate-600' : 'text-slate-400'}`}>
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Items Inside Order */}
          {Array.isArray(currentOrder.items) && currentOrder.items.length > 0 && (
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Order Items ({currentOrder.items.length})</span>
                </span>
                <span className="text-[10px] font-extrabold text-slate-600">
                  {totalUnits} {totalUnits === 1 ? 'unit' : 'units'}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {currentOrder.items.map((item, idx) => (
                  <div key={idx} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-9 h-9 rounded-xl object-contain bg-slate-50 border border-slate-100 p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-xs truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Qty {item.quantity} {item.unit ? `• ${item.unit}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-black text-slate-900 text-xs shrink-0 tabular-nums">
                      ₹{Number(item.price || 0) * Number(item.quantity || 1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Destination & Bill Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-rose-500" />
                <span>Delivery Address</span>
              </span>
              <p className="font-extrabold text-slate-900 text-xs">
                {currentOrder.deliveryAddress?.label || 'Home'}
              </p>
              <p className="text-[11px] text-slate-600 leading-snug">
                {currentOrder.deliveryAddress?.fullAddress}
                {currentOrder.deliveryAddress?.city ? `, ${currentOrder.deliveryAddress.city}` : ''}
              </p>
              {currentOrder.deliveryAddress?.contactPhone && (
                <p className="text-[10px] font-bold text-emerald-800 pt-0.5">
                  📞 +91 {currentOrder.deliveryAddress.contactPhone}
                </p>
              )}
              {currentOrder.deliveryAddress?.deliveryInstructions && (
                <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-lg mt-1 font-semibold">
                  Note: &ldquo;{currentOrder.deliveryAddress.deliveryInstructions}&rdquo;
                </p>
              )}
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Receipt className="w-3 h-3 text-emerald-700" />
                <span>Bill Summary</span>
              </span>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-800">
                  ₹{currentOrder.subtotal ?? currentOrder.totalAmount}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>Delivery Fee</span>
                <span className="font-bold text-emerald-700">
                  {Number(currentOrder.deliveryFee || 0) === 0
                    ? 'FREE'
                    : `₹${currentOrder.deliveryFee}`}
                </span>
              </div>
              {Number(currentOrder.walletDiscount || 0) > 0 && (
                <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                  <span>Wallet Applied</span>
                  <span>-₹{currentOrder.walletDiscount}</span>
                </div>
              )}
              <div className="pt-1.5 border-t border-slate-100 flex justify-between items-center text-xs font-black text-slate-900">
                <span>Total ({currentOrder.paymentMethod || 'COD'})</span>
                <span className="text-emerald-700 text-sm tabular-nums">
                  ₹{currentOrder.totalAmount}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 bg-white border-t border-slate-200/80 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#06371B] via-[#0B4D26] to-[#0E5E2F] hover:brightness-110 text-[#D9F99D] font-black text-xs sm:text-sm shadow-md cursor-pointer transition-all active:scale-[0.99]"
          >
            Close &amp; Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackingModal;
