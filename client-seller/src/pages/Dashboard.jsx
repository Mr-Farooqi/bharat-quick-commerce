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
  Store,
  Bike,
  X,
  Bell,
  Volume2
} from 'lucide-react';

const STATUS_BADGE = {
  placed: 'bg-amber-100 text-amber-900 border-amber-200',
  confirmed: 'bg-amber-100 text-amber-900 border-amber-200',
  packing: 'bg-sky-100 text-sky-900 border-sky-200',
  ready_for_pickup: 'bg-violet-100 text-violet-900 border-violet-200',
  out_for_delivery: 'bg-purple-100 text-purple-900 border-purple-200',
  delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
};

const Dashboard = () => {
  const { shop, refreshShop } = useAuth();
  const { incomingOrder, setIncomingOrder, testLoudAlert, stopLoudAlert } = useSocket();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [notice, setNotice] = useState(null);
  const [notifPermissionOk, setNotifPermissionOk] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.areNotificationsEnabled) {
        return Boolean(window.BharatAndroid.areNotificationsEnabled());
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        return Notification.permission === 'granted';
      }
    } catch {}
    return true;
  });
  const [batteryOptOk, setBatteryOptOk] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.isBatteryOptimizationIgnored) {
        return Boolean(window.BharatAndroid.isBatteryOptimizationIgnored());
      }
    } catch {}
    return true;
  });

  useEffect(() => {
    const syncPerm = () => {
      try {
        if (typeof window !== 'undefined' && window.BharatAndroid?.areNotificationsEnabled) {
          setNotifPermissionOk(Boolean(window.BharatAndroid.areNotificationsEnabled()));
        } else if (typeof window !== 'undefined' && 'Notification' in window) {
          setNotifPermissionOk(Notification.permission === 'granted');
        }
        if (typeof window !== 'undefined' && window.BharatAndroid?.isBatteryOptimizationIgnored) {
          setBatteryOptOk(Boolean(window.BharatAndroid.isBatteryOptimizationIgnored()));
        }
      } catch {}
    };
    window.addEventListener('focus', syncPerm);
    document.addEventListener('visibilitychange', syncPerm);
    return () => {
      window.removeEventListener('focus', syncPerm);
      document.removeEventListener('visibilitychange', syncPerm);
    };
  }, []);

  const handleOpenBatterySettings = () => {
    try {
      window.BharatAndroid?.openBatterySettings?.();
    } catch {}
  };

  const handleEnableNotifications = async () => {
    try {
      if (typeof window !== 'undefined' && window.BharatAndroid?.openNotificationSettings) {
        window.BharatAndroid.openNotificationSettings();
        return;
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const res = await Notification.requestPermission();
        setNotifPermissionOk(res === 'granted');
      }
    } catch {}
  };

  const handleToggleDeliveryMode = async () => {
    if (!shop?._id) return;
    const newMode = shop?.deliveryMode === 'self' ? 'delivery_partner' : 'self';
    try {
      await api.put('/seller/shop', { deliveryMode: newMode });
      if (refreshShop) refreshShop();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to toggle delivery mode' });
    }
  };

  const fetchOrdersAndStats = async () => {
    try {
      const [orderRes, statRes] = await Promise.all([
        api.get('/seller/orders'),
        api.get('/seller/stats'),
      ]);
      setOrders(orderRes.data.orders || []);
      setStats(statRes.data.stats || {});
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

  const handleUpdateStatus = async (orderId, newStatus) => {
    setActionLoading(orderId);
    setNotice(null);
    stopLoudAlert?.();
    try {
      await api.put(`/seller/orders/${orderId}/status`, { status: newStatus });
      fetchOrdersAndStats();
      if (incomingOrder && incomingOrder.orderId === orderId) {
        setIncomingOrder(null);
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to update order' });
    } finally {
      setActionLoading(null);
    }
  };

  const activeCount = orders.filter((o) =>
    ['placed', 'confirmed', 'packing', 'ready_for_pickup', 'out_for_delivery'].includes(o.status)
  ).length;
  const packingCount = orders.filter((o) => o.status === 'packing').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'active') {
      return ['placed', 'confirmed', 'packing', 'ready_for_pickup', 'out_for_delivery'].includes(o.status);
    }
    return o.status === filter;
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
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-3">
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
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

      {/* Loud Order Alert Permission & Sound Test Strip */}
      <div
        className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          !notifPermissionOk
            ? 'bg-rose-50 border-rose-200'
            : !batteryOptOk
              ? 'bg-amber-50 border-amber-200'
              : 'bg-emerald-50/70 border-emerald-200'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              !notifPermissionOk
                ? 'bg-rose-600 text-white animate-pulse'
                : !batteryOptOk
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-emerald-600 text-white'
            }`}
          >
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-900">
              {!notifPermissionOk
                ? 'Allow Notification Permission for Loud Order Alerts!'
                : !batteryOptOk
                  ? 'Set Battery to Unrestricted for Closed & Reboot Alarms'
                  : 'Loud Order Alert Active (Open, Locked, Closed & After Reboot)'}
            </p>
            <p className="text-[11px] text-slate-600">
              {!notifPermissionOk
                ? 'Tap Enable Alerts so customer orders ring loudly even when phone is locked.'
                : !batteryOptOk
                  ? 'Tap Battery Settings -> select BharatBasket Seller -> Unrestricted so alarm rings even after closing app or phone restart.'
                  : 'Background order monitor service & loud multi-beep alarm are ready 24/7.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!notifPermissionOk && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
            >
              Enable Alerts
            </button>
          )}
          {notifPermissionOk && !batteryOptOk && (
            <button
              type="button"
              onClick={handleOpenBatterySettings}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer"
            >
              Battery Settings
            </button>
          )}
          <button
            type="button"
            onClick={() => testLoudAlert?.()}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Test Beep</span>
          </button>
        </div>
      </div>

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
          },
          {
            label: 'Net Payout',
            value: `₹${stats?.netPayout || 0}`,
            sub: 'After platform fee',
            icon: TrendingUp,
            iconClass: 'bg-emerald-100 text-emerald-700',
            valClass: 'text-emerald-700',
          },
          {
            label: 'Pending Orders',
            value: stats?.pendingOrders || 0,
            sub: 'Needs packing now',
            icon: Clock,
            iconClass: 'bg-amber-100 text-amber-700',
            valClass: 'text-amber-700',
          },
          {
            label: 'Shelf Products',
            value: stats?.totalProducts || 0,
            sub: `${stats?.outOfStock || 0} out of stock`,
            icon: Boxes,
            iconClass: 'bg-indigo-100 text-indigo-700',
            valClass: 'text-slate-900',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0">
                <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
                  {card.label}
                </span>
                <h3 className={`text-xl sm:text-2xl font-black mt-1 tabular-nums truncate ${card.valClass}`}>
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

      {/* Delivery Mode Quick Banner */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
          shop?.deliveryMode === 'self'
            ? 'bg-amber-50/70 border-amber-200'
            : 'bg-indigo-50/70 border-indigo-200'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-xs shrink-0 ${
              shop?.deliveryMode === 'self' ? 'bg-amber-500' : 'bg-indigo-600'
            }`}
          >
            {shop?.deliveryMode === 'self' ? <Store className="w-5 h-5" /> : <Bike className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Delivery Mode:
              </span>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase ${
                  shop?.deliveryMode === 'self'
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-indigo-200 text-indigo-950'
                }`}
              >
                {shop?.deliveryMode === 'self' ? 'Self Delivery (Store Staff)' : 'Partner Rider Fleet'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {shop?.deliveryMode === 'self'
                ? 'Your store staff directly handles pickup and customer delivery.'
                : 'Orders automatically broadcast to nearby active BharatBasket riders.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleDeliveryMode}
          className={`w-full md:w-auto px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0 ${
            shop?.deliveryMode === 'self'
              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
              : 'bg-amber-600 hover:bg-amber-700 text-white'
          }`}
        >
          <span>
            Switch to {shop?.deliveryMode === 'self' ? 'Partner Fleet' : 'Self Delivery'}
          </span>
        </button>
      </div>

      {/* Live Order Queue Section */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Live Order Fulfillment Queue
            </h2>
            <p className="text-xs text-slate-500">Real-time orders stream automatically every few seconds</p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'packing', label: `Packing (${packingCount})` },
              { id: 'ready_for_pickup', label: 'Ready Pickup' },
              { id: 'delivered', label: `Delivered (${deliveredCount})` },
              { id: 'all', label: `All (${orders.length})` },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setFilter(st.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  filter === st.id
                    ? 'bg-slate-900 text-emerald-400 shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-slate-200/80 shadow-xs">
            <ShoppingBag className="w-11 h-11 text-slate-300 mx-auto mb-3" />
            <h4 className="font-black text-slate-800 text-sm">No orders in this queue</h4>
            <p className="text-xs text-slate-500 mt-1">
              New customer orders will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredOrders.map((ord) => {
              const isUrgent = ord.status === 'placed' || ord.status === 'confirmed';
              const statusStyle =
                STATUS_BADGE[ord.status] || 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <div
                  key={ord._id}
                  className={`bg-white rounded-3xl border overflow-hidden shadow-xs flex flex-col justify-between transition-all ${
                    isUrgent ? 'border-amber-300 ring-2 ring-amber-400/25' : 'border-slate-200/80'
                  }`}
                >
                  <div>
                    {/* Order Header */}
                    <div className="p-4 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-black text-sm text-slate-900">#{ord.orderNumber}</span>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(ord.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase border ${statusStyle}`}
                      >
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Customer & Address */}
                    <div className="p-4 border-b border-slate-100 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-900 truncate">
                          {ord.customer?.name || 'Customer'}
                        </span>
                        {ord.customer?.phone && (
                          <a
                            href={`tel:${ord.customer.phone}`}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold hover:underline shrink-0"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{ord.customer.phone}</span>
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{ord.deliveryAddress?.fullAddress}</span>
                      </p>
                    </div>

                    {/* Delivery Mode & Rider */}
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-xs flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-[11px] text-slate-600">
                        {ord.deliveryMode === 'self' ? 'Self Delivery' : 'Partner Fleet'}
                      </span>
                      {ord.deliveryMode === 'delivery_partner' ? (
                        ord.deliveryPartner ? (
                          <a
                            href={`tel:${ord.deliveryPartner.phone}`}
                            className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-lg inline-flex items-center gap-1"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>
                              {ord.deliveryPartner.name} ({ord.deliveryPartner.phone})
                            </span>
                          </a>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg">
                            Waiting for Rider...
                          </span>
                        )
                      ) : (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-lg">
                          Store Staff
                        </span>
                      )}
                    </div>

                    {/* Items List */}
                    <div className="p-4 space-y-2">
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        Pack Items ({ord.items?.length || 0})
                      </div>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {ord.items?.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-8 h-8 object-contain rounded-lg bg-white p-0.5 border border-slate-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 text-[11px] truncate">{item.name}</p>
                                <p className="text-[10px] text-slate-400">{item.unit}</p>
                              </div>
                            </div>
                            <span className="font-black text-slate-900 text-xs px-2 py-0.5 bg-amber-100 rounded-md shrink-0">
                              x{item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Bill Total</span>
                      <span className="text-sm font-black text-slate-900 tabular-nums">
                        ₹{ord.totalAmount}
                      </span>
                    </div>

                    {(ord.status === 'placed' || ord.status === 'confirmed') && (
                      <button
                        type="button"
                        disabled={actionLoading === ord._id}
                        onClick={() => handleUpdateStatus(ord._id, 'packing')}
                        className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {ord.status === 'placed' ? 'Accept & Pack' : 'Start Packing'}
                      </button>
                    )}

                    {ord.status === 'packing' &&
                      (ord.deliveryMode === 'delivery_partner' ? (
                        <button
                          type="button"
                          disabled={actionLoading === ord._id}
                          onClick={() => handleUpdateStatus(ord._id, 'ready_for_pickup')}
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Ready for Pickup</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionLoading === ord._id}
                          onClick={() => handleUpdateStatus(ord._id, 'out_for_delivery')}
                          className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Dispatch Self</span>
                        </button>
                      ))}

                    {ord.status === 'ready_for_pickup' && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold text-indigo-800 bg-indigo-100 px-2.5 py-1 rounded-xl">
                          {ord.deliveryPartner ? 'Rider Assigned' : 'Rider Pending'}
                        </span>
                        <button
                          type="button"
                          disabled={actionLoading === ord._id}
                          onClick={() => handleUpdateStatus(ord._id, 'out_for_delivery')}
                          className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-extrabold text-[11px] rounded-xl cursor-pointer"
                        >
                          Handed Over
                        </button>
                      </div>
                    )}

                    {ord.status === 'out_for_delivery' && (
                      <button
                        type="button"
                        disabled={actionLoading === ord._id}
                        onClick={() => handleUpdateStatus(ord._id, 'delivered')}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Mark Delivered</span>
                      </button>
                    )}

                    {ord.status === 'delivered' && (
                      <span className="text-xs font-black text-emerald-600 inline-flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> Completed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
