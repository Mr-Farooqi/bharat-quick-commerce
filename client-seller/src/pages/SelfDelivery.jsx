import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  Search,
  RefreshCw,
  Navigation,
  Package,
  X
} from 'lucide-react';
import DeliveryOtpModal from '../components/DeliveryOtpModal';

const SelfDelivery = ({ onSelfDeliverCountChange }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [notice, setNotice] = useState(null);
  const [subTab, setSubTab] = useState('pending'); // 'pending' (out_for_delivery) | 'delivered'
  const [searchQuery, setSearchQuery] = useState('');
  const [otpModalOrder, setOtpModalOrder] = useState(null);
  const [otpError, setOtpError] = useState('');

  const fetchSelfOrders = async () => {
    try {
      const res = await api.get('/seller/orders');
      const all = Array.isArray(res.data?.orders) ? res.data.orders : [];
      const selfOrders = all.filter((o) => o.deliveryMode === 'self');
      setOrders(selfOrders);
      const activeCount = selfOrders.filter((o) => o.status === 'out_for_delivery').length;
      onSelfDeliverCountChange?.(activeCount);
    } catch (err) {
      console.error('Failed to fetch self-delivery orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSelfOrders();
    const interval = setInterval(fetchSelfOrders, 6000);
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
      setNotice({
        type: 'success',
        text: `Order #${otpModalOrder.orderNumber} OTP verified & marked Delivered!`,
      });
      setOtpModalOrder(null);
      fetchSelfOrders();
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid 4-digit OTP. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const outForDeliveryOrders = orders.filter((o) => o.status === 'out_for_delivery');
  const deliveredSelfOrders = orders.filter((o) => o.status === 'delivered');

  const sourceList = subTab === 'pending' ? outForDeliveryOrders : deliveredSelfOrders;
  const visibleOrders = sourceList.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return [
      o.orderNumber,
      o.customer?.name,
      o.customer?.phone,
      o.deliveryAddress?.contactPhone,
      o.deliveryAddress?.fullAddress,
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const openMapsUrl = (addr) => {
    const query = [addr?.fullAddress, addr?.city, addr?.pincode].filter(Boolean).join(', ');
    if (!query) return '#';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-5 max-w-7xl mx-auto">
      {notice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Filter Bar */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Self Delivery Queue
                </h2>
                {outForDeliveryOrders.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black">
                    {outForDeliveryOrders.length} Pending
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Orders packed &amp; dispatched by store staff ready for customer handover
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search #order, customer, phone..."
                className="w-full pl-8.5 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-500"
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
            <button
              type="button"
              onClick={fetchSelfOrders}
              title="Refresh"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('pending')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              subTab === 'pending'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>Ready to Deliver</span>
            <span
              className={`px-1.5 py-[1px] rounded-md text-[10px] font-black ${
                subTab === 'pending' ? 'bg-white text-purple-700' : 'bg-white text-slate-700'
              }`}
            >
              {outForDeliveryOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('delivered')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              subTab === 'delivered'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>Completed</span>
            <span
              className={`px-1.5 py-[1px] rounded-md text-[10px] font-black ${
                subTab === 'delivered' ? 'bg-white text-emerald-700' : 'bg-white text-slate-700'
              }`}
            >
              {deliveredSelfOrders.length}
            </span>
          </button>
        </div>
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-slate-200/80 shadow-xs">
          <Truck className="w-11 h-11 text-slate-300 mx-auto mb-3" />
          <h4 className="font-black text-slate-800 text-sm">
            {subTab === 'pending'
              ? 'No self-delivery orders pending'
              : 'No completed self deliveries yet'}
          </h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {subTab === 'pending'
              ? 'Orders tap karke "Dispatch Self" karne par wo yahan customer ko deliver karne ke liye aa jayenge.'
              : 'Delivered self orders ka record yahan dikhega.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {visibleOrders.map((ord) => {
            const isOut = ord.status === 'out_for_delivery';
            const contactPhone = ord.deliveryAddress?.contactPhone || ord.customer?.phone;
            const totalUnits = (ord.items || []).reduce((sum, i) => sum + Number(i.quantity || 1), 0);
            const paymentLabel =
              String(ord.paymentMethod || 'cod').toUpperCase() === 'COD' ? 'COD' : 'PAID';
            const customerInitial = (ord.customer?.name || 'C')[0].toUpperCase();

            return (
              <div
                key={ord._id}
                className={`bg-white rounded-3xl border overflow-hidden shadow-sm flex flex-col justify-between transition-all ${
                  isOut
                    ? 'border-purple-300 ring-2 ring-purple-400/20'
                    : 'border-slate-200/90'
                }`}
              >
                <div>
                  <div
                    className={`h-1.5 w-full ${
                      isOut
                        ? 'bg-gradient-to-r from-purple-600 via-indigo-500 to-violet-500'
                        : 'bg-emerald-500'
                    }`}
                  />

                  {/* Order Header */}
                  <div className="px-4 py-3.5 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm text-slate-900">
                          #{ord.orderNumber}
                        </span>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase border ${
                            paymentLabel === 'COD'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {paymentLabel === 'COD' ? `Collect ₹${ord.totalAmount}` : 'PREPAID'}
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
                      className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full font-black uppercase border shrink-0 ${
                        isOut
                          ? 'bg-purple-100 text-purple-900 border-purple-200'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isOut ? 'bg-purple-600 animate-ping' : 'bg-emerald-600'
                        }`}
                      />
                      <span>{isOut ? 'Out for Delivery' : 'Delivered'}</span>
                    </span>
                  </div>

                  {/* Customer & Quick Actions (Call + Maps) */}
                  <div className="p-3.5 sm:p-4 space-y-2.5 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-2xl bg-purple-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                          {customerInitial}
                        </div>
                        <div className="min-w-0">
                          <span className="font-extrabold text-xs sm:text-sm text-slate-900 truncate block">
                            {ord.customer?.name || 'Customer'}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 block">
                            {contactPhone || 'Phone unavailable'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {contactPhone && (
                          <a
                            href={`tel:${contactPhone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-black"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Call</span>
                          </a>
                        )}
                        <a
                          href={openMapsUrl(ord.deliveryAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-black"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>Map</span>
                        </a>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <p className="text-[11px] font-medium text-slate-700 leading-snug">
                          {ord.deliveryAddress?.fullAddress || 'Address not provided'}
                          {ord.deliveryAddress?.pincode ? ` - ${ord.deliveryAddress.pincode}` : ''}
                        </p>
                      </div>
                      {ord.deliveryAddress?.deliveryInstructions && (
                        <p className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-xl">
                          Note: &ldquo;{ord.deliveryAddress.deliveryInstructions}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Packed Items Preview */}
                  <div className="p-3.5 sm:p-4 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        <span>Packed Items ({ord.items?.length || 0})</span>
                      </span>
                      <span className="text-slate-500">{totalUnits} qty</span>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                      {ord.items?.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-slate-50/80 border border-slate-100"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-9 h-9 object-contain rounded-xl bg-white p-1 border border-slate-200/70 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 text-xs truncate leading-tight">
                                {item.name}
                              </p>
                              <p className="text-[10px] font-semibold text-slate-400">{item.unit}</p>
                            </div>
                          </div>
                          <span className="font-black text-white text-xs px-2 py-0.5 bg-slate-900 rounded-lg shrink-0">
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
                      {paymentLabel === 'COD' ? 'Cash to Collect' : 'Paid Online'}
                    </span>
                    <span className="text-base font-black text-emerald-700 tabular-nums">
                      ₹{ord.totalAmount}
                    </span>
                  </div>

                  {isOut ? (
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
                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" /> Delivered
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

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

export default SelfDelivery;
