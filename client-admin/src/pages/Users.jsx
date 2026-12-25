import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';
import {
  Users as UsersIcon,
  UserCheck,
  Store,
  Bike,
  Ban,
  Search,
  Eye,
  LogIn,
  Trash2,
  ShieldCheck,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Package,
  Headphones
} from 'lucide-react';

const ROLE_META = {
  customer: {
    label: 'Customer',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    avatar: 'from-sky-500 to-blue-600',
    icon: UserCheck,
  },
  seller: {
    label: 'Seller',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    avatar: 'from-amber-400 to-orange-500',
    icon: Store,
  },
  delivery_partner: {
    label: 'Rider',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    avatar: 'from-violet-500 to-purple-600',
    icon: Bike,
  },
};

function getDefaultPortalUrls() {
  const isLocal =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);
  return {
    customer: isLocal ? 'http://localhost:3000' : 'https://bharat-customer.vercel.app',
    seller: isLocal ? 'http://localhost:3001' : 'https://bharat-seller.vercel.app',
    delivery_partner: isLocal ? 'http://localhost:3003' : 'https://bharat-delivery.vercel.app',
  };
}

function formatDate(d) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

const Users = () => {
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    customer: 0,
    seller: 0,
    delivery_partner: 0,
    blocked: 0,
  });
  const [roleFilter, setRoleFilter] = useState('all'); // all | customer | seller | delivery_partner | blocked
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Detail Modal
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState(null);

  // Confirm Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Portal URLs & Impersonation Banner
  const [showPortalSettings, setShowPortalSettings] = useState(false);
  const [portalUrls, setPortalUrls] = useState(() => {
    const defaults = getDefaultPortalUrls();
    try {
      const saved = JSON.parse(localStorage.getItem('bharat_admin_portal_urls') || '{}');
      return {
        customer: saved.customer || defaults.customer,
        seller: saved.seller || defaults.seller,
        delivery_partner: saved.delivery_partner || defaults.delivery_partner,
      };
    } catch {
      return defaults;
    }
  });
  const [lastImpersonation, setLastImpersonation] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter === 'blocked') {
        params.set('status', 'blocked');
      } else if (roleFilter !== 'all') {
        params.set('role', roleFilter);
      }
      if (search.trim()) {
        params.set('search', search.trim());
      }
      const query = params.toString();
      const res = await api.get(query ? `/admin/users?${query}` : '/admin/users');
      if (res.data?.success) {
        setUsers(res.data.users || []);
        if (res.data.summary) setSummary(res.data.summary);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load users list.',
      });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleOpenDetails = async (userId) => {
    setDetailLoading(true);
    setSelectedDetails({ loading: true, user: null });
    try {
      const res = await api.get(`/admin/users/${userId}`);
      if (res.data?.success) {
        setSelectedDetails(res.data);
      }
    } catch (err) {
      setSelectedDetails(null);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to fetch user details.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleCatalogApproval = async (user) => {
    const shop = user?.stats?.primaryShop;
    if (!shop?._id) return;
    setBusyId(user._id);
    setFeedback(null);
    try {
      const nextRequire = shop.requireCatalogApproval === false;
      const res = await api.put(`/admin/shops/${shop._id}`, {
        requireCatalogApproval: nextRequire,
      });
      if (res.data?.success) {
        setFeedback({ type: 'success', text: res.data.message });
        await fetchUsers();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update seller catalog approval mode.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBlock = async (user) => {
    setBusyId(user._id);
    setFeedback(null);
    try {
      const nextActive = user.isActive === false;
      const res = await api.put(`/admin/users/${user._id}/block`, { isActive: nextActive });
      if (res.data?.success) {
        setFeedback({ type: 'success', text: res.data.message });
        await fetchUsers();
        if (selectedDetails?.user?._id === user._id) {
          handleOpenDetails(user._id);
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update user block status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    setFeedback(null);
    try {
      const res = await api.delete(`/admin/users/${deleteTarget._id}`);
      if (res.data?.success) {
        setFeedback({ type: 'success', text: res.data.message });
        if (selectedDetails?.user?._id === deleteTarget._id) {
          setSelectedDetails(null);
        }
        setDeleteTarget(null);
        await fetchUsers();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to remove user.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleImpersonate = async (user) => {
    setBusyId(user._id);
    setFeedback(null);

    // Open blank tab synchronously during click event to avoid browser popup blocker
    const popup = window.open('', '_blank');
    try {
      const res = await api.post(`/admin/users/${user._id}/impersonate`);
      if (res.data?.success && res.data?.token) {
        const base = String(portalUrls[user.role] || getDefaultPortalUrls().customer).replace(/\/+$/, '');
        const loginUrl = `${base}/#adminLoginToken=${encodeURIComponent(res.data.token)}`;
        setLastImpersonation({
          user: res.data.user,
          loginUrl,
        });
        setCopiedLink(false);
        if (popup) {
          popup.location.href = loginUrl;
        } else {
          window.open(loginUrl, '_blank');
        }
        setFeedback({
          type: 'success',
          text: `Logged into ${user.name}'s (${ROLE_META[user.role]?.label || user.role}) ID in a new tab!`,
        });
      } else if (popup) {
        popup.close();
      }
    } catch (err) {
      if (popup) popup.close();
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to open user session.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const savePortalUrl = (roleKey, value) => {
    const next = { ...portalUrls, [roleKey]: value };
    setPortalUrls(next);
    try {
      localStorage.setItem('bharat_admin_portal_urls', JSON.stringify(next));
    } catch {}
  };

  const copyImpersonationLink = async () => {
    if (!lastImpersonation?.loginUrl) return;
    try {
      await navigator.clipboard.writeText(lastImpersonation.loginUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const summaryCards = [
    {
      id: 'all',
      label: 'All Users',
      count: summary.total,
      icon: UsersIcon,
      tone: 'bg-slate-900 text-amber-400',
    },
    {
      id: 'customer',
      label: 'Customers',
      count: summary.customer,
      icon: UserCheck,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'seller',
      label: 'Sellers',
      count: summary.seller,
      icon: Store,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      id: 'delivery_partner',
      label: 'Riders',
      count: summary.delivery_partner,
      icon: Bike,
      tone: 'bg-violet-50 text-violet-700',
    },
    {
      id: 'blocked',
      label: 'Blocked',
      count: summary.blocked,
      icon: Ban,
      tone: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-7xl mx-auto">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-bold shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Last Impersonation Quick Link Bar */}
      {lastImpersonation && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-indigo-950">
            <span className="font-black">Active Impersonation Link:</span>{' '}
            <span className="font-semibold">
              {lastImpersonation.user?.name} ({ROLE_META[lastImpersonation.user?.role]?.label})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyImpersonationLink}
              className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-900 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-indigo-100/60"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied!' : 'Copy Login Link'}</span>
            </button>
            <a
              href={lastImpersonation.loginUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-indigo-700"
            >
              <span>Open Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Role Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const active = roleFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setRoleFilter(card.id)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-900/15'
                  : 'bg-white text-slate-900 border-slate-200/80 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <p
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${
                    active ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {card.label}
                </p>
                <p className="text-2xl font-black mt-1 tabular-nums">{card.count}</p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-amber-400 text-slate-950' : card.tone
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Portal URL Settings */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any customer, seller or rider by name, email, phone, vehicle..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPortalSettings((s) => !s)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-extrabold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>App URLs</span>
            </button>
            <button
              type="button"
              onClick={fetchUsers}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {showPortalSettings && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { key: 'customer', label: 'Customer App URL' },
              { key: 'seller', label: 'Seller App URL' },
              { key: 'delivery_partner', label: 'Rider / Delivery App URL' },
            ].map((item) => (
              <div key={item.key}>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  {item.label}
                </label>
                <input
                  type="url"
                  value={portalUrls[item.key] || ''}
                  onChange={(e) => savePortalUrl(item.key, e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-800"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Users List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-9 h-9 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold text-slate-500 mt-3">Loading users directory...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <UsersIcon className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-slate-800">No users found</p>
            <p className="text-xs text-slate-500">Try clearing your search or switching role filters.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-4">Role &amp; Status</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Activity / Profile</th>
                    <th className="py-3.5 px-4">Joined</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {users.map((u) => {
                    const meta = ROLE_META[u.role] || ROLE_META.customer;
                    const blocked = u.isActive === false;
                    const isBusy = busyId === u._id;
                    return (
                      <tr key={u._id} className={`hover:bg-slate-50/70 transition-colors ${blocked ? 'bg-rose-50/25' : ''}`}>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.avatar} text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs`}
                            >
                              {u.name?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-slate-900 text-sm truncate">{u.name}</p>
                              <p className="text-[10px] font-mono text-slate-400">ID: {String(u._id).slice(-8)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col items-start gap-1">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${meta.badge}`}>
                              {meta.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                                blocked
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${blocked ? 'bg-rose-600' : 'bg-emerald-600'}`} />
                              {blocked ? 'Blocked' : 'Active'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 space-y-0.5">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{u.email}</span>
                          </p>
                          <p className="text-slate-500 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{u.phone || 'Not added'}</span>
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          {u.role === 'customer' && (
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-slate-800">
                                {u.stats?.orderCount || 0} orders • ₹{u.stats?.totalSpent || 0}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {u.addresses?.length || 0} saved addresses
                              </p>
                            </div>
                          )}
                          {u.role === 'seller' && (
                            <div className="space-y-1">
                              <p className="font-extrabold text-slate-800 truncate max-w-[190px]">
                                {u.stats?.primaryShop?.name || 'No shop linked'}
                              </p>
                              {u.stats?.primaryShop && (
                                <>
                                  <p className="text-[11px] text-slate-500">
                                    {u.stats.primaryShop.isApproved ? 'Approved' : 'Pending'} •{' '}
                                    {u.stats.primaryShop.isOpen ? 'Open' : 'Closed'}
                                  </p>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleToggleCatalogApproval(u)}
                                    title="Toggle whether this seller needs Admin approval to add/edit categories & products"
                                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors disabled:opacity-50 ${
                                      u.stats.primaryShop.requireCatalogApproval === false
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                    }`}
                                  >
                                    {u.stats.primaryShop.requireCatalogApproval === false
                                      ? 'Approval Not Need'
                                      : 'Approval Need'}
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                          {u.role === 'delivery_partner' && (
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-slate-800">
                                {u.stats?.deliveredCount || 0} delivered ({u.stats?.totalAssigned || 0} total)
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {u.vehicleType || 'Bike'} • {u.vehicleNumber || '—'}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[11px] text-slate-500">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(u._id)}
                              title="View Full Details"
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || blocked}
                              onClick={() => handleImpersonate(u)}
                              title={blocked ? 'Unblock user first to login' : `Login as ${u.name}`}
                              className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              <span>Login</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleBlock(u)}
                              title={blocked ? 'Unblock User' : 'Block User'}
                              className={`px-2.5 py-1.5 rounded-xl font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                blocked
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                              }`}
                            >
                              {blocked ? <ShieldCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                              <span>{blocked ? 'Unblock' : 'Block'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(u)}
                              title="Remove User Permanently"
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {users.map((u) => {
                const meta = ROLE_META[u.role] || ROLE_META.customer;
                const blocked = u.isActive === false;
                const isBusy = busyId === u._id;
                return (
                  <div key={u._id} className={`p-4 space-y-3 ${blocked ? 'bg-rose-50/30' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.avatar} text-white font-black text-sm flex items-center justify-center shrink-0`}
                        >
                          {u.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm text-slate-900 truncate">{u.name}</p>
                          <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          {u.phone && <p className="text-[11px] text-slate-500">{u.phone}</p>}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${meta.badge}`}>
                          {meta.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            blocked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {blocked ? 'Blocked' : 'Active'}
                        </span>
                        {u.role === 'seller' && u.stats?.primaryShop && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleCatalogApproval(u)}
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer ${
                              u.stats.primaryShop.requireCatalogApproval === false
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {u.stats.primaryShop.requireCatalogApproval === false
                              ? 'Approval Not Need'
                              : 'Approval Need'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(u._id)}
                        className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || blocked}
                        onClick={() => handleImpersonate(u)}
                        className="py-2 px-3 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Login ID</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleBlock(u)}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          blocked ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {blocked ? <ShieldCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                        <span>{blocked ? 'Unblock' : 'Block'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(u)}
                        className="py-2 px-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* FULL USER DETAILS MODAL */}
      {selectedDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setSelectedDetails(null)}
          />
          <div className="relative z-10 w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
            {detailLoading || !selectedDetails.user ? (
              <div className="p-12 text-center">
                <div className="w-9 h-9 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-500 mt-3">Fetching full user records...</p>
              </div>
            ) : (
              (() => {
                const u = selectedDetails.user;
                const meta = ROLE_META[u.role] || ROLE_META.customer;
                const blocked = u.isActive === false;
                const metrics = selectedDetails.metrics || {};
                const orders = selectedDetails.orders || [];
                const shops = selectedDetails.shops || [];
                const tickets = selectedDetails.supportTickets || [];

                return (
                  <>
                    {/* Header */}
                    <div className="px-5 sm:px-6 py-4 bg-[#0B0F19] text-white flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${meta.avatar} text-white font-black text-lg flex items-center justify-center shrink-0`}
                        >
                          {u.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base sm:text-lg font-black truncate">{u.name}</h3>
                            <span className="px-2 py-0.5 rounded-full bg-white/10 text-amber-300 text-[10px] font-black uppercase">
                              {meta.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                blocked ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                              }`}
                            >
                              {blocked ? 'Blocked' : 'Active'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                            User ID: {u._id}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedDetails(null)}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Body */}
                    <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
                      {/* Quick Actions Row */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === u._id || blocked}
                          onClick={() => handleImpersonate(u)}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Login as {u.name}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u._id}
                          onClick={() => handleToggleBlock(u)}
                          className={`px-4 py-2 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                            blocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                          }`}
                        >
                          {blocked ? <ShieldCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                          <span>{blocked ? 'Unblock Account' : 'Block Account'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u._id}
                          onClick={() => setDeleteTarget(u)}
                          className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Remove User</span>
                        </button>
                      </div>

                      {/* Contact & Account Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                        <div className="flex items-center gap-2.5">
                          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                            <p className="font-extrabold text-slate-900">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Phone</p>
                            <p className="font-extrabold text-slate-900">{u.phone || 'Not provided'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Joined On</p>
                            <p className="font-bold text-slate-800">{formatDate(u.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Last Updated</p>
                            <p className="font-bold text-slate-800">{formatDate(u.updatedAt)}</p>
                          </div>
                        </div>
                        {u.role === 'delivery_partner' && (
                          <>
                            <div className="flex items-center gap-2.5">
                              <Bike className="w-4 h-4 text-slate-400 shrink-0" />
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Vehicle</p>
                                <p className="font-extrabold text-slate-900">
                                  {u.vehicleType || 'Bike'} • {u.vehicleNumber || '—'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Rider Status</p>
                                <p className="font-extrabold text-slate-900">
                                  {u.isOnline ? 'Online & Ready' : 'Offline'}
                                </p>
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Role Metrics Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {Object.entries(metrics).map(([k, val]) => (
                          <div key={k} className="p-3 rounded-2xl bg-white border border-slate-200">
                            <p className="text-[10px] font-bold uppercase text-slate-400">
                              {k.replace(/([A-Z])/g, ' $1')}
                            </p>
                            <p className="text-lg font-black text-slate-900 mt-0.5 tabular-nums">
                              {k.toLowerCase().includes('spent') ||
                              k.toLowerCase().includes('revenue') ||
                              k.toLowerCase().includes('fee')
                                ? `₹${val}`
                                : val}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Saved Addresses (Customer / General) */}
                      {Array.isArray(u.addresses) && u.addresses.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Saved Addresses ({u.addresses.length})</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {u.addresses.map((addr, idx) => (
                              <div key={addr._id || idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-black text-slate-900">{addr.label || 'Address'}</span>
                                  {addr.isDefault && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black">
                                      DEFAULT
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-700 font-medium">{addr.fullAddress}</p>
                                <p className="text-[11px] text-slate-500">
                                  {[addr.city, addr.pincode].filter(Boolean).join(' • ')}
                                  {Array.isArray(addr.coordinates) && addr.coordinates.length === 2
                                    ? ` (${addr.coordinates[1]?.toFixed(4)}, ${addr.coordinates[0]?.toFixed(4)})`
                                    : ''}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Seller Shops */}
                      {shops.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-amber-600" />
                            <span>Owned Stores ({shops.length})</span>
                          </h4>
                          <div className="space-y-2">
                            {shops.map((s) => (
                              <div key={s._id} className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-black text-slate-900 text-sm">{s.name}</p>
                                  <p className="text-[11px] text-slate-600">
                                    {[s.address?.street, s.address?.city, s.address?.pincode].filter(Boolean).join(', ')}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    <Package className="w-3 h-3 inline mr-1" />
                                    {s.inventoryCount || 0} products • Commission {s.commissionPercent ?? 10}%
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${s.isApproved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                                    {s.isApproved ? 'Approved' : 'Pending'}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${s.isOpen ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'}`}>
                                    {s.isOpen ? 'Open' : 'Closed'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recent Orders */}
                      <div className="space-y-2">
                        <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Recent Orders ({orders.length})</span>
                        </h4>
                        {orders.length === 0 ? (
                          <p className="text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                            No orders recorded yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {orders.slice(0, 12).map((o) => (
                              <div
                                key={o._id}
                                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div>
                                  <p className="font-extrabold text-slate-900">
                                    #{o.orderNumber} • ₹{o.totalAmount}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {o.shop?.name ? `Shop: ${o.shop.name}` : ''}{' '}
                                    {o.customer?.name ? `• Customer: ${o.customer.name}` : ''} •{' '}
                                    {formatDate(o.createdAt)}
                                  </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-black uppercase text-slate-700">
                                  {o.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Customer Support Tickets */}
                      {tickets.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-black text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <Headphones className="w-3.5 h-3.5 text-violet-600" />
                            <span>Support Tickets ({tickets.length})</span>
                          </h4>
                          <div className="space-y-2">
                            {tickets.map((t) => (
                              <div key={t._id} className="p-3 rounded-2xl bg-violet-50/50 border border-violet-200 flex items-center justify-between gap-2">
                                <div>
                                  <p className="font-extrabold text-slate-900">{t.subject || 'Support Query'}</p>
                                  <p className="text-[11px] text-slate-600 line-clamp-1">{t.lastMessage}</p>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-white border border-violet-200 text-[10px] font-black uppercase text-violet-700">
                                  {t.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Permanently Delete {deleteTarget.name}?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                This will permanently erase this{' '}
                <strong className="text-slate-900">
                  {ROLE_META[deleteTarget.role]?.label || deleteTarget.role}
                </strong>{' '}
                account ({deleteTarget.email}) and all related database data:
                {deleteTarget.role === 'seller'
                  ? ' their shop, shop inventory, all shop orders, and support chats will be completely deleted.'
                  : deleteTarget.role === 'customer'
                    ? ' all their orders, saved addresses, and support chats will be completely deleted.'
                    : ' their profile, support chats, and active rider assignments will be removed.'}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget._id}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
              >
                {busyId === deleteTarget._id ? 'Removing...' : 'Yes, Remove User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
