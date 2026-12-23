import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  TrendingUp,
  ShoppingBag,
  Store,
  Clock,
  Users,
  DollarSign,
  ArrowUpRight,
  ShieldAlert,
  Package,
  Sliders,
  Smartphone
} from 'lucide-react';

const Dashboard = ({ setActiveTab }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[420px]">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];

  const cards = [
    {
      label: 'Gross Sales',
      value: `₹${stats.totalSales || 0}`,
      sub: 'Delivered & active GMV',
      icon: TrendingUp,
      iconWrap: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
      borderAccent: 'border-t-emerald-500',
      badge: 'Live GMV',
      badgeClass: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Platform Revenue',
      value: `₹${stats.platformRevenue || 0}`,
      sub: 'Estimated 10% margin',
      icon: DollarSign,
      iconWrap: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
      borderAccent: 'border-t-amber-500',
      badge: 'Commission',
      badgeClass: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders || 0,
      sub: 'Across all dark stores',
      icon: ShoppingBag,
      iconWrap: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70',
      borderAccent: 'border-t-indigo-500',
      badge: 'Realtime',
      badgeClass: 'text-indigo-700 bg-indigo-50',
      action: () => setActiveTab('orders'),
    },
    {
      label: 'Pending Shops',
      value: stats.totalPendingShops || 0,
      sub: 'Vendors awaiting review',
      icon: Clock,
      iconWrap:
        stats.totalPendingShops > 0
          ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'
          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
      borderAccent: stats.totalPendingShops > 0 ? 'border-t-rose-500' : 'border-t-slate-400',
      badge: stats.totalPendingShops > 0 ? 'Action Needed' : 'All Clear',
      badgeClass:
        stats.totalPendingShops > 0
          ? 'text-rose-700 bg-rose-50'
          : 'text-slate-600 bg-slate-100',
      action: () => setActiveTab('shops'),
    },
  ];

  const shortcuts = [
    {
      id: 'customer_control',
      title: 'Customer App Studio',
      desc: 'Banners, posters, sky theme & rules',
      icon: Sliders,
      accent: 'from-amber-400 to-yellow-400 text-slate-950',
    },
    {
      id: 'app_updates',
      title: 'OTA App Updates',
      desc: 'Push popup syncs or new APK',
      icon: Smartphone,
      accent: 'from-emerald-500 to-teal-600 text-white',
    },
    {
      id: 'shops',
      title: 'Store Directory',
      desc: `${stats.totalApprovedShops || 0} active partner stores`,
      icon: Store,
      accent: 'from-indigo-500 to-violet-600 text-white',
    },
    {
      id: 'products',
      title: 'Master Catalog',
      desc: 'Add or update global SKUs',
      icon: Package,
      accent: 'from-slate-800 to-slate-950 text-white',
    },
  ];

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* Pending Store Alert */}
      {stats.totalPendingShops > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-amber-950">
                {stats.totalPendingShops} New Merchant Application{stats.totalPendingShops > 1 ? 's' : ''} Pending
              </h4>
              <p className="text-xs text-amber-800/80 mt-0.5">
                Review store details and location before approving them live.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('shops')}
            className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-extrabold rounded-xl transition-colors cursor-pointer"
          >
            Review Applications
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              onClick={card.action}
              className={`bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 border-t-[3px] ${card.borderAccent} shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                card.action ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                    {card.label}
                  </span>
                  <h3 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1 tabular-nums truncate">
                    {card.value}
                  </h3>
                </div>
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconWrap}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
                <span className="text-slate-500 font-medium truncate">{card.sub}</span>
                <span className={`font-extrabold px-2 py-0.5 rounded-md shrink-0 ${card.badgeClass}`}>
                  {card.badge}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Studio Shortcuts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="group bg-white hover:bg-slate-50/90 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-all flex items-center gap-3 text-left cursor-pointer"
            >
              <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${item.accent} flex items-center justify-center shrink-0 shadow-xs`}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-slate-900 flex items-center justify-between gap-1">
                  <span className="truncate">{item.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 shrink-0 hidden sm:inline" />
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 truncate mt-0.5">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Secondary Ecosystem Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Approved Stores</p>
            <h4 className="text-xl font-black text-slate-900 tabular-nums">{stats.totalApprovedShops || 0} Shops</h4>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Customers</p>
            <h4 className="text-xl font-black text-slate-900 tabular-nums">{stats.totalUsers || 0} Users</h4>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Partner Sellers</p>
            <h4 className="text-xl font-black text-slate-900 tabular-nums">{stats.totalSellers || 0} Sellers</h4>
          </div>
        </div>
      </div>

      {/* Recent Orders: Mobile Cards + Desktop Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">Recent Platform Orders</h3>
            <p className="text-xs text-slate-500 mt-0.5">Live stream across all active partner stores</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className="w-full sm:w-auto text-center text-xs font-extrabold text-slate-900 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            View All Orders →
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">No orders placed yet.</div>
        ) : (
          <>
            {/* Mobile Compact Cards */}
            <div className="md:hidden space-y-2.5">
              {recentOrders.map((ord) => {
                const statusColors = {
                  placed: 'bg-blue-50 text-blue-700 border-blue-200',
                  confirmed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  packing: 'bg-amber-50 text-amber-700 border-amber-200',
                  ready_for_pickup: 'bg-cyan-50 text-cyan-800 border-cyan-200',
                  out_for_delivery: 'bg-purple-50 text-purple-700 border-purple-200',
                  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
                };
                return (
                  <div
                    key={ord._id}
                    className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-xs text-slate-900">{ord.orderNumber}</span>
                      <span
                        className={`text-[9.5px] px-2 py-0.5 rounded-full font-extrabold uppercase border ${
                          statusColors[ord.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{ord.customer?.name || 'Customer'}</p>
                        <p className="text-[11px] text-slate-500 truncate">{ord.shop?.name || 'Store'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-black text-emerald-700 tabular-nums">₹{ord.totalAmount}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">
                          {ord.items?.length || 0} items • {ord.paymentMethod}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-3 pr-4">Order ID</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Store</th>
                    <th className="pb-3 pr-4">Items</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Payment</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {recentOrders.map((ord) => {
                    const statusColors = {
                      placed: 'bg-blue-50 text-blue-700 border-blue-200',
                      confirmed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                      packing: 'bg-amber-50 text-amber-700 border-amber-200',
                      ready_for_pickup: 'bg-cyan-50 text-cyan-800 border-cyan-200',
                      out_for_delivery: 'bg-purple-50 text-purple-700 border-purple-200',
                      delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
                    };

                    return (
                      <tr key={ord._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pr-4 font-extrabold text-slate-900 text-xs sm:text-sm">
                          {ord.orderNumber}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-slate-800 text-xs sm:text-sm">
                            {ord.customer?.name || 'Customer'}
                          </div>
                          <div className="text-[11px] text-slate-400">{ord.customer?.phone}</div>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-700 font-semibold text-xs sm:text-sm">
                          {ord.shop?.name || 'Store'}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-500 text-xs">
                          {ord.items?.length || 0} items
                        </td>
                        <td className="py-3.5 pr-4 font-extrabold text-slate-900 tabular-nums">
                          ₹{ord.totalAmount}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="text-[10px] px-2 py-0.5 rounded-md font-extrabold uppercase bg-slate-100 text-slate-700">
                            {ord.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3.5">
                          <span
                            className={`text-[10px] px-2.5 py-1 rounded-full font-extrabold uppercase border ${
                              statusColors[ord.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {ord.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
