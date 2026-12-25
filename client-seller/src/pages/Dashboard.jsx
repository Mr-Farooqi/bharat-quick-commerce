import React, { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  PackageCheck,
  Truck,
  IndianRupee,
  TrendingUp,
  MapPin,
  Phone,
  Boxes,
  RefreshCw,
  X,
  Search,
  Bike,
  Store
} from 'lucide-react';
import DeliveryOtpModal from '../components/DeliveryOtpModal';

const STATUS_BADGE = {
  placed: 'bg-amber-100 text-amber-900 border-amber-200',
  confirmed: 'bg-amber-100 text-amber-900 border-amber-200',
  packing: 'bg-sky-100 text-sky-900 border-sky-200',
  ready_for_pickup: 'bg-violet-100 text-violet-900 border-violet-200',
  out_for_delivery: 'bg-purple-100 text-purple-900 border-purple-200',
  delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
};

const STATUS_BAR = {
  placed: 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500',
  confirmed: 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500',
  packing: 'bg-sky-500',
  ready_for_pickup: 'bg-violet-500',
  out_for_delivery: 'bg-purple-600',
  delivered: 'bg-emerald-500',
  cancelled: 'bg-rose-500',
};

const Dashboard = ({ onOpenSelfDeliver, onSelfDeliverCountChange }) => {
  const { shop, refreshShop } = useAuth();
  const { incomingOrder, setIncomingOrder, stopLoudAlert } = useSocket();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [notice, setNotice] = useState(null);
  const [otpModalOrder, setOtpModalOrder] = useState(null);
  const [otpError, setOtpError] = useState('');

  const fetchOrdersAndStats = async () => {
    try {
      const [orderRes, statRes] = await Promise.all([
        api.get('/seller/orders'),
        api.get('/seller/stats'),
      ]);
      const list = orderRes.data.orders || [];
      setOrders(list);
      setStats(statRes.data.stats || {});
      onSelfDeliverCountChange?.(
        list.filter((o) => o.deliveryMode === 'self' && o.status === 'out_for_delivery').length
      );
    } catch (err) {
      console.error('Failed to fetch seller orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrdersAndStats();
    const interval = setInterval(fetchOrdersAndStats, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleConfirmDeliveredWithOtp = async (otpCode) => {
    if (!otpModalOrder?._id) return;
    setActionLoading(otpModalOrder._id);
    setOtpError('');
    setNotice(null);
    try {
      await api.put(`/seller/orders/${otpModalOrder._id}/status`, {
        status: 'delivered',
        otp: otpCode,
      });
      await fetchOrdersAndStats();
      setOtpModalOrder(null);
      setNotice({
        type: 'success',
        text: `Order #${otpModalOrder.orderNumber || ''} OTP verified & completed!`,
      });
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid 4-digit OTP. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus, orderMeta = null) => {
    setActionLoading(orderId);
    setNotice(null);
    stopLoudAlert?.();
    try {
      await api.put(`/seller/orders/${orderId}/status`, { status: newStatus });
      await fetchOrdersAndStats();
      if (incomingOrder && incomingOrder.orderId === orderId) {
        setIncomingOrder(null);
      }
      if (newStatus === 'out_for_delivery' && orderMeta?.deliveryMode === 'self') {
        setNotice({
          type: 'self_moved',
          text: `Order #${orderMeta.orderNumber || ''} packed & moved to Self Deliver tab!`,
        });
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to update order' });
    } finally {
      setActionLoading(null);
    }
  };

  const isInActiveOrdersQueue = (o) =>
    ['placed', 'confirmed', 'packing', 'ready_for_pickup', 'out_for_delivery'].includes(o.status) &&
    !(o.deliveryMode === 'self' && o.status === 'out_for_delivery');

  const activeCount = orders.filter(isInActiveOrdersQueue).length;
  const newCount = orders.filter((o) => ['placed', 'confirmed'].includes(o.status)).length;
  const packingCount = orders.filter((o) => o.status === 'packing').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const filteredOrders = orders.filter((o) => {
    const matchesTab =
      filter === 'all'
        ? true
        : filter === 'active'
          ? isInActiveOrdersQueue(o)
          : filter === 'new'
            ? ['placed', 'confirmed'].includes(o.status)
            : o.status === filter;

    if (!matchesTab) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return [
      o.orderNumber,
      o.customer?.name,
      o.customer?.phone,
      o.deliveryAddress?.fullAddress,
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
  });

  if (!shop?.isApproved) {
    return (
      <div className="p-4 sm:p-8 max-w-2xl mx-auto">
        <div className="bg-white border border-amber-200 rounded-3xl p-6 sm:p-8 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
              Verification Pending
            </span>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-2">
              Your Store Is Under Admin Review
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              Your shop <strong>&ldquo;{shop?.name || 'Merchant Store'}&rdquo;</strong> has been submitted for approval.
              Once Super Admin approves your store, you can manage shelf inventory and start accepting live customer orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refreshShop?.()}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Check Approval Status</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
            notice.type === 'self_moved'
              ? 'bg-purple-50 border-purple-200 text-purple-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{notice.text}</span>
          <div className="flex items-center gap-2 shrink-0">
            {notice.type === 'self_moved' && onOpenSelfDeliver && (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  onOpenSelfDeliver();
                }}
                className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-black cursor-pointer"
              >
                Open Self Deliver →
              </button>
            )}
            <button type="button" onClick={() => setNotice(null)} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Live Order Incoming Modal Alert */}
      {incomingOrder && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-4 border-amber-400">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
                <h3 className="text-base font-black text-slate-900">NEW ORDER RECEIVED!</h3>
              </div>
              <span className="text-xs font-black text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
                {incomingOrder.orderNumber}
              </span>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span>Customer:</span>
                <span className="text-slate-900 font-black">{incomingOrder.customerName}</span>
              </div>
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span>Total Bill:</span>
                <span className="text-emerald-700 font-black text-sm">₹{incomingOrder.totalAmount}</span>
              </div>
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span>Items to Pack:</span>
                <span className="text-slate-900 font-bold">{incomingOrder.itemsCount} items</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[10px] font-black text-slate-500 uppercase">Delivery Address</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {incomingOrder.deliveryAddress?.fullAddress}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  stopLoudAlert?.();
                  setIncomingOrder(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus(incomingOrder.orderId, 'packing')}
                className="flex-1 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PackageCheck className="w-4 h-4" />
                <span>Accept &amp; Pack</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Gross Sales',
            value: `₹${stats?.grossRevenue || 0}`,
            sub: 'Total store revenue',
            icon: IndianRupee,
            iconClass: 'bg-slate-900 text-amber-400',
            valClass: 'text-slate-900',
            accent: 'border-t-slate-900',
          },
          {
            label: 'Net Payout',
            value: `₹${stats?.netPayout || 0}`,
            sub: 'After platform fee',
            icon: TrendingUp,
            iconClass: 'bg-emerald-100 text-emerald-700',
            valClass: 'text-emerald-700',
            accent: 'border-t-emerald-500',
          },
          {
            label: 'Pending Orders',
            value: stats?.pendingOrders || 0,
            sub: 'Needs packing now',
            icon: Clock,
            iconClass: 'bg-amber-100 text-amber-700',
            valClass: 'text-amber-700',
            accent: 'border-t-amber-500',
          },
          {
            label: 'Shelf Products',
            value: stats?.totalProducts || 0,
            sub: `${stats?.outOfStock || 0} out of stock`,
            icon: Boxes,
            iconClass: 'bg-indigo-100 text-indigo-700',
            valClass: 'text-slate-900',
            accent: 'border-t-indigo-500',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-white rounded-2xl p-3.5 sm:p-4.5 border border-slate-200/80 border-t-[3px] ${card.accent} shadow-xs flex items-start justify-between gap-2.5`}
            >
              <div className="min-w-0">
                <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
                  {card.label}
                </span>
                <h3 className={`text-lg sm:text-2xl font-black mt-1 tabular-nums truncate ${card.valClass}`}>
                  {card.value}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">{card.sub}</p>
              </div>
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconClass}`}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Order Queue Section */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-slate-900">
                    Live Order Queue
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span>LIVE</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Auto-refreshes every few seconds</p>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search #order, customer, phone..."
                className="w-full pl-8.5 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {[
              { id: 'active', label: 'Active', count: activeCount },
              { id: 'new', label: 'New', count: newCount, urgent: newCount > 0 },
              { id: 'packing', label: 'Packing', count: packingCount },
              { id: 'ready_for_pickup', label: 'Ready Pickup' },
              { id: 'delivered', label: 'Delivered', count: deliveredCount },
              { id: 'all', label: 'All', count: orders.length },
            ].map((st) => {
              const active = filter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilter(st.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/70 border border-slate-200/60'
                  }`}
                >
                  <span>{st.label}</span>
                  {typeof st.count === 'number' && (
                    <span
                      className={`px-1.5 py-[1px] rounded-md text-[10px] font-black ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : st.urgent
                            ? 'bg-amber-400 text-slate-950 animate-pulse'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      {st.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-slate-200/80 shadow-xs">
            <ShoppingBag className="w-11 h-11 text-slate-300 mx-auto mb-3" />
            <h4 className="font-black text-slate-800 text-sm">
              {searchQuery ? 'No matching orders found' : 'No orders in this queue'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              {searchQuery
                ? 'Try clearing your search or switching tabs.'
                : 'New customer orders will appear here in real time.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredOrders.map((ord) => {
              const isUrgent = ord.status === 'placed' || ord.status === 'confirmed';
              const statusStyle =
                STATUS_BADGE[ord.status] || 'bg-slate-100 text-slate-700 border-slate-200';
              const topBar = STATUS_BAR[ord.status] || 'bg-slate-400';
              const totalUnits = (ord.items || []).reduce((sum, i) => sum + Number(i.quantity || 1), 0);
              const customerInitial = (ord.customer?.name || 'C')[0].toUpperCase();
              const paymentLabel =
                String(ord.paymentMethod || 'cod').toUpperCase() === 'COD' ? 'COD' : 'PAID';

              return (
                <div
                  key={ord._id}
                  className={`bg-white rounded-3xl border overflow-hidden shadow-sm hover:shadow-md flex flex-col justify-between transition-all ${
                    isUrgent
                      ? 'border-amber-300 ring-2 ring-amber-400/30'
                      : 'border-slate-200/90'
                  }`}
                >
                  <div>
                    {/* Top Color Status Accent */}
                    <div className={`h-1.5 w-full ${topBar}`} />

                    {/* Order Header */}
                    <div className="px-4 py-3.5 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-sm text-slate-900 tracking-tight">
                            #{ord.orderNumber}
                          </span>
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase border ${
                              paymentLabel === 'COD'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {paymentLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>
                            {new Date(ord.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span>•</span>
                          <span>{totalUnits} {totalUnits === 1 ? 'unit' : 'units'}</span>
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full font-black uppercase border shrink-0 ${statusStyle}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isUrgent ? 'bg-amber-600 animate-ping' : 'bg-current opacity-75'
                          }`}
                        />
                        <span>{ord.status.replace(/_/g, ' ')}</span>
                      </span>
                    </div>

                    {/* Customer & Address Card */}
                    <div className="p-3.5 sm:p-4 space-y-2.5 border-b border-slate-100">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-2xl bg-slate-900 text-amber-300 font-black text-xs flex items-center justify-center shrink-0">
                            {customerInitial}
                          </div>
                          <div className="min-w-0">
                            <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate block">
                              {ord.customer?.name || 'Customer'}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 block">
                              {ord.customer?.phone || 'Phone unavailable'}
                            </span>
                          </div>
                        </div>

                        {ord.customer?.phone && (
                          <a
                            href={`tel:${ord.customer.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-black shrink-0 transition-colors"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Call</span>
                          </a>
                        )}
                      </div>

                      <div className="p-2.5 rounded-2xl bg-slate-50/90 border border-slate-100 space-y-1">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <p className="text-[11px] font-medium text-slate-700 leading-snug line-clamp-2">
                            {ord.deliveryAddress?.fullAddress || 'Address not provided'}
                          </p>
                        </div>
                        {ord.deliveryAddress?.deliveryInstructions && (
                          <p className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-xl">
                            Instruction: &ldquo;{ord.deliveryAddress.deliveryInstructions}&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Delivery Mode & Rider Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-xl border ${
                            ord.deliveryMode === 'self'
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                          }`}
                        >
                          {ord.deliveryMode === 'self' ? (
                            <Store className="w-3 h-3" />
                          ) : (
                            <Bike className="w-3 h-3" />
                          )}
                          <span>{ord.deliveryMode === 'self' ? 'Self Delivery' : 'Partner Fleet'}</span>
                        </span>

                        {ord.deliveryMode === 'delivery_partner' ? (
                          ord.deliveryPartner ? (
                            <a
                              href={`tel:${ord.deliveryPartner.phone}`}
                              className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 hover:bg-emerald-200/80 px-2.5 py-1 rounded-xl inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                              <span>
                                {ord.deliveryPartner.name} • {ord.deliveryPartner.phone}
                              </span>
                            </a>
                          ) : (
                            <span className="text-[10px] font-extrabold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-xl">
                              Waiting for Rider...
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-xl">
                            Store Staff Dispatch
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Pack Items Checklist */}
                    <div className="p-3.5 sm:p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          Items to Pack ({ord.items?.length || 0})
                        </span>
                        <span className="text-[10px] font-extrabold text-slate-500">
                          {totalUnits} qty total
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                        {ord.items?.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2.5 p-2 rounded-2xl bg-slate-50/80 border border-slate-100"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-10 h-10 object-contain rounded-xl bg-white p-1 border border-slate-200/70 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 text-xs truncate leading-tight">
                                  {item.name}
                                </p>
                                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                  {item.unit}
                                </p>
                              </div>
                            </div>
                            <span className="font-black text-white text-xs px-2.5 py-1 bg-slate-900 rounded-xl shrink-0 tabular-nums">
                              ×{item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="px-4 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-extrabold block">
                        Bill Total
                      </span>
                      <span className="text-base font-black text-emerald-700 tabular-nums">
                        ₹{ord.totalAmount}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {(ord.status === 'placed' || ord.status === 'confirmed') && (
                        <button
                          type="button"
                          disabled={actionLoading === ord._id}
                          onClick={() => handleUpdateStatus(ord._id, 'packing')}
                          className="px-4 py-2.5 bg-gradient-to-r from-amber-400 to-amber-300 hover:brightness-95 text-slate-950 font-black text-xs rounded-2xl shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-all"
                        >
                          <PackageCheck className="w-4 h-4" />
                          <span>
                            {actionLoading === ord._id
                              ? 'Updating...'
                              : ord.status === 'placed'
                                ? 'Accept & Pack'
                                : 'Start Packing'}
                          </span>
                        </button>
                      )}

                      {ord.status === 'packing' &&
                        (ord.deliveryMode === 'delivery_partner' ? (
                          <button
                            type="button"
                            disabled={actionLoading === ord._id}
                            onClick={() => handleUpdateStatus(ord._id, 'ready_for_pickup')}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-2xl shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-all"
                          >
                            <PackageCheck className="w-4 h-4" />
                            <span>{actionLoading === ord._id ? 'Updating...' : 'Ready for Pickup'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={actionLoading === ord._id}
                            onClick={() => handleUpdateStatus(ord._id, 'out_for_delivery', ord)}
                            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs rounded-2xl shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-all"
                          >
                            <Truck className="w-4 h-4" />
                            <span>{actionLoading === ord._id ? 'Updating...' : 'Dispatch Self'}</span>
                          </button>
                        ))}

                      {ord.status === 'ready_for_pickup' && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black text-indigo-800 bg-indigo-100 px-2.5 py-1.5 rounded-xl">
                            {ord.deliveryPartner ? 'Rider Assigned' : 'Rider Pending'}
                          </span>
                          <button
                            type="button"
                            disabled={actionLoading === ord._id}
                            onClick={() => handleUpdateStatus(ord._id, 'out_for_delivery')}
                            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[11px] rounded-xl cursor-pointer disabled:opacity-50"
                          >
                            Handed Over
                          </button>
                        </div>
                      )}

                      {ord.status === 'out_for_delivery' &&
                        (ord.deliveryMode === 'self' ? (
                          <button
                            type="button"
                            disabled={actionLoading === ord._id}
                            onClick={() => {
                              setOtpError('');
                              setOtpModalOrder(ord);
                            }}
                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-2xl shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-all"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>{actionLoading === ord._id ? 'Saving...' : 'Enter OTP & Deliver'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] font-black text-purple-800 bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
                            <Bike className="w-3.5 h-3.5" />
                            <span>
                              {ord.deliveryPartner?.name
                                ? `With Rider (${ord.deliveryPartner.name})`
                                : 'Out with Rider'}
                            </span>
                          </span>
                        ))}

                      {ord.status === 'delivered' && (
                        <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
                          <CheckCircle className="w-4 h-4" /> Completed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <DeliveryOtpModal
        order={otpModalOrder}
        loading={Boolean(otpModalOrder && actionLoading === otpModalOrder._id)}
        error={otpError}
        onClose={() => {
          setOtpError('');
          setOtpModalOrder(null);
        }}
        onConfirm={handleConfirmDeliveredWithOtp}
      />
    </div>
  );
};

export default Dashboard;
