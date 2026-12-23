import React, { useState, useEffect, useMemo, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import {
  Headphones,
  Search,
  Send,
  User,
  Phone,
  Mail,
  MapPin,
  Store,
  ShoppingBag,
  CheckCircle2,
  Clock,
  RefreshCw,
  Smartphone,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';

const STATUS_BADGE = {
  open: 'bg-rose-100 text-rose-800 border-rose-200',
  answered: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const QUICK_SOLUTIONS = [
  'Namaste! Hamne aapki problem check kar li hai, store partner ko turant notify kar diya gaya hai.',
  'Aapke missing/damaged item ka refund process kar diya gaya hai — jaldi reflect ho jayega.',
  'Aapka order dispatch ho chuka hai aur kuch hi minutes mein aapke doorstep par pahunch jayega.',
];

function formatAddressValue(addr) {
  if (!addr) return '';
  if (typeof addr === 'string') {
    return addr === '[object Object]' ? '' : addr;
  }
  if (typeof addr === 'object') {
    return [addr.fullAddress, addr.street, addr.city, addr.state]
      .filter((v) => typeof v === 'string' && v.trim())
      .join(', ');
  }
  return '';
}

const SupportTickets = ({ onUnreadCountChange = () => {} }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'open' | 'answered' | 'resolved'
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const chatEndRef = useRef(null);

  const syncUnread = (list) => {
    const unread = (list || []).reduce((acc, t) => acc + Number(t.unreadForAdmin || 0), 0);
    onUnreadCountChange(unread);
  };

  const fetchTickets = async () => {
    try {
      const res = await api.get('/admin/support');
      const list = Array.isArray(res.data?.tickets) ? res.data.tickets : [];
      setTickets(list);
      syncUnread(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0]._id);
      }
    } catch (err) {
      console.error('Failed to load support tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      socket.emit('joinAdminSupport');
    });

    const upsertTicket = (incoming) => {
      if (!incoming?._id) return;
      setTickets((prev) => {
        const idx = prev.findIndex((t) => t._id === incoming._id);
        let next;
        if (idx >= 0) {
          next = [...prev];
          next[idx] = incoming;
        } else {
          next = [incoming, ...prev];
        }
        next.sort(
          (a, b) => new Date(b.lastMessageAt || b.updatedAt) - new Date(a.lastMessageAt || a.updatedAt)
        );
        syncUnread(next);
        return next;
      });
    };

    socket.on('supportMessageFromCustomer', (payload) => {
      if (payload?.ticket) upsertTicket(payload.ticket);
    });
    socket.on('supportTicketUpdated', (payload) => {
      if (payload?.ticket) upsertTicket(payload.ticket);
    });
    socket.on('supportTicketsPurged', (payload) => {
      if (!payload?.userId) return;
      const uid = String(payload.userId);
      const sids = Array.isArray(payload.shopIds) ? payload.shopIds.map(String) : [];
      setTickets((prev) => {
        const next = prev.filter((t) => {
          const tCust = String(t.customer?._id || t.customer || '');
          const tShop = String(t.shop?._id || t.shop || '');
          return tCust !== uid && !sids.includes(tShop);
        });
        syncUnread(next);
        return next;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const snap = t.customerSnapshot || {};
      const cust = t.customer || {};
      const shopObj = t.shop || {};
      const haystack = [
        t.userRole,
        cust.name,
        cust.email,
        cust.phone,
        shopObj.name,
        snap.name,
        snap.shopName,
        snap.email,
        snap.phone,
        snap.address,
        t.topic,
        ...(t.messages || []).map((m) => m.text),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tickets, statusFilter, search]);

  const activeTicket =
    tickets.find((t) => t._id === selectedId) || filteredTickets[0] || null;

  // Clear unread counter when selecting a ticket that has unread messages
  useEffect(() => {
    if (!activeTicket?._id) return;
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 80);

    if (activeTicket.unreadForAdmin > 0) {
      api
        .put(`/admin/support/${activeTicket._id}/status`, { markReadOnly: true })
        .then((res) => {
          if (res.data?.ticket) {
            setTickets((prev) => {
              const next = prev.map((t) => (t._id === activeTicket._id ? res.data.ticket : t));
              syncUnread(next);
              return next;
            });
          }
        })
        .catch(() => {});
    }
  }, [activeTicket?._id, activeTicket?.messages?.length]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket?._id || !replyText.trim() || sending) return;

    setSending(true);
    setErrorMsg('');
    try {
      const res = await api.post(`/admin/support/${activeTicket._id}/reply`, {
        text: replyText.trim(),
        status: 'answered',
      });
      if (res.data?.ticket) {
        setTickets((prev) => {
          const next = prev.map((t) => (t._id === activeTicket._id ? res.data.ticket : t));
          syncUnread(next);
          return next;
        });
      }
      setReplyText('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send solution.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async (nextStatus) => {
    if (!activeTicket?._id) return;
    try {
      const res = await api.put(`/admin/support/${activeTicket._id}/status`, {
        status: nextStatus,
      });
      if (res.data?.ticket) {
        setTickets((prev) => prev.map((t) => (t._id === activeTicket._id ? res.data.ticket : t)));
      }
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  const cust = activeTicket?.customer || {};
  const shopInfo = activeTicket?.shop || {};
  const snap = activeTicket?.customerSnapshot || {};
  const isSellerTicket = activeTicket?.userRole === 'seller' || snap.userRole === 'seller';
  const displayName = cust.name || snap.name || (isSellerTicket ? 'Seller Partner' : 'Guest Customer');
  const displayEmail = cust.email || snap.email || 'Not provided';
  const displayPhone = cust.phone || shopInfo.phone || snap.phone || 'Not provided';
  const shopAddrStr = formatAddressValue(shopInfo.address);
  const custAddrStr =
    cust.addresses?.find((a) => a.isDefault)?.fullAddress ||
    cust.addresses?.[0]?.fullAddress ||
    '';
  const snapAddrStr = formatAddressValue(snap.address);
  const defaultAddr = shopAddrStr || custAddrStr || snapAddrStr || 'Address not shared';
  const displayPincode = shopInfo.address?.pincode || snap.pincode || '';

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[75vh]">
        {/* Left Pane: Ticket List (hidden on mobile when chat is active) */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex-col bg-slate-50/50 ${
            mobileShowChat ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Support Tickets</h3>
                  <p className="text-[11px] text-slate-500 font-medium">{tickets.length} conversations</p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchTickets}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Refresh tickets"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, phone, message..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-violet-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open' },
                { id: 'answered', label: 'Answered' },
                { id: 'resolved', label: 'Resolved' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 max-h-[340px] lg:max-h-[calc(75vh-150px)]">
            {loading ? (
              <div className="py-14 flex justify-center">
                <div className="w-7 h-7 border-3 border-violet-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="py-14 px-4 text-center text-slate-400">
                <Headphones className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-bold text-slate-600">No support chats yet</p>
                <p className="text-[11px] mt-0.5">Customer queries will appear here live.</p>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = activeTicket?._id === t._id;
                const tIsSeller = t.userRole === 'seller' || t.customerSnapshot?.userRole === 'seller';
                const tName = t.customer?.name || t.customerSnapshot?.name || (tIsSeller ? 'Seller Partner' : 'Guest Customer');
                const tShop = t.shop?.name || t.customerSnapshot?.shopName || '';
                const tPhone = t.customer?.phone || t.shop?.phone || t.customerSnapshot?.phone || '';
                const lastMsg = t.messages?.[t.messages.length - 1]?.text || t.topic;
                return (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => {
                      setSelectedId(t._id);
                      setMobileShowChat(true);
                    }}
                    className={`w-full p-3.5 text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected ? 'bg-violet-50/90 border-l-4 border-l-violet-600' : 'hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-slate-900 truncate">{tName}</span>
                        {tIsSeller && (
                          <span className="px-1.5 py-[1px] rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9px] font-black uppercase">
                            Seller
                          </span>
                        )}
                        {t.unreadForAdmin > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black">
                            {t.unreadForAdmin} new
                          </span>
                        )}
                      </div>
                      {(tShop || tPhone) && (
                        <p className="text-[10px] font-bold text-slate-500 mt-0.5 truncate">
                          {tShop ? `${tShop}${tPhone ? ` • ${tPhone}` : ''}` : tPhone}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-600 truncate mt-1">{lastMsg}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={`inline-block text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          STATUS_BADGE[t.status] || STATUS_BADGE.open
                        }`}
                      >
                        {t.status}
                      </span>
                      <p className="text-[9px] text-slate-400 font-semibold">
                        {new Date(t.lastMessageAt || t.updatedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Full Customer Details + Live Chat */}
        <div
          className={`lg:col-span-8 flex-col bg-white ${
            mobileShowChat ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {mobileShowChat && (
            <div className="lg:hidden px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-400 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Support Tickets</span>
              </button>
              <span className="text-[11px] text-slate-300 font-semibold truncate">{displayName}</span>
            </div>
          )}
          {!activeTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-400">
              <Headphones className="w-12 h-12 mb-3 opacity-35" />
              <h4 className="text-sm font-black text-slate-700">Select a Customer Conversation</h4>
              <p className="text-xs mt-1 max-w-sm">
                Pick any ticket on the left to inspect complete customer details, recent orders, and send a live solution.
              </p>
            </div>
          ) : (
            <>
              {/* Full Customer Details Header Card */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-black flex items-center justify-center shrink-0">
                      {displayName?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                          {displayName}
                        </h3>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            isSellerTicket
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900 text-white'
                          }`}
                        >
                          {isSellerTicket
                            ? 'Seller Partner'
                            : cust._id
                            ? 'Logged-In Customer'
                            : 'Guest User'}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                            STATUS_BADGE[activeTicket.status] || STATUS_BADGE.open
                          }`}
                        >
                          {activeTicket.status}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-violet-700 mt-0.5">
                        Topic: {activeTicket.topic || 'General Support'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeTicket.status !== 'resolved' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus('resolved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus('open')}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-extrabold cursor-pointer"
                      >
                        Reopen Ticket
                      </button>
                    )}
                  </div>
                </div>

                {/* Full Detail Grid: Phone, Email, Address, Store, Platform, Orders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Phone</span>
                      {displayPhone !== 'Not provided' ? (
                        <a href={`tel:${displayPhone}`} className="font-extrabold text-slate-900 hover:underline truncate block">
                          {displayPhone}
                        </a>
                      ) : (
                        <span className="font-semibold text-slate-500">Not provided</span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Email</span>
                      <span className="font-extrabold text-slate-900 truncate block">{displayEmail}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Platform &amp; Orders</span>
                      <span className="font-extrabold text-slate-900 truncate block">
                        {snap.platform || 'App'} • {activeTicket.orderStats?.totalOrders || 0} orders (₹{activeTicket.orderStats?.totalSpent || 0})
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2 sm:col-span-2">
                    <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">
                        {isSellerTicket ? 'Store Address' : 'Delivery Location'}
                      </span>
                      <span className="font-bold text-slate-800 truncate block">
                        {defaultAddr} {displayPincode ? `(${displayPincode})` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                    <Store className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">
                        {isSellerTicket ? 'Seller Store' : 'Active Store'}
                      </span>
                      <span className="font-bold text-slate-800 truncate block">
                        {shopInfo.name || snap.shopName || snap.activeShopName || 'All Nearby Stores'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent Orders of Customer */}
                {Array.isArray(activeTicket.recentOrders) && activeTicket.recentOrders.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                    <span className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-1 shrink-0">
                      <ShoppingBag className="w-3 h-3" />
                      <span>Recent Orders:</span>
                    </span>
                    {activeTicket.recentOrders.map((ord) => (
                      <span
                        key={ord._id}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-800 shrink-0"
                      >
                        {ord.orderNumber} • ₹{ord.totalAmount} • <span className="uppercase text-emerald-700">{ord.status}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Chat History */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F8FAFC] max-h-[340px] lg:max-h-[420px]">
                {(activeTicket.messages || []).map((msg, idx) => {
                  const isAdmin = msg.senderRole === 'admin';
                  return (
                    <div
                      key={msg._id || idx}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                          isAdmin
                            ? 'bg-slate-900 text-white rounded-br-sm'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                        }`}
                      >
                        <span
                          className={`block text-[9px] font-black uppercase tracking-wide mb-0.5 ${
                            isAdmin ? 'text-amber-300' : 'text-violet-700'
                          }`}
                        >
                          {isAdmin ? `Solution by ${msg.senderName || 'Admin'}` : displayName}
                        </span>
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        <span
                          className={`block text-[9px] mt-1 text-right ${
                            isAdmin ? 'text-slate-400' : 'text-slate-400'
                          }`}
                        >
                          {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Solution Snippets + Composer */}
              <div className="p-3.5 sm:p-4 border-t border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase shrink-0">Quick Reply:</span>
                  {QUICK_SOLUTIONS.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReplyText(q)}
                      className="px-2.5 py-1 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-[10px] font-bold whitespace-nowrap cursor-pointer"
                    >
                      {q.slice(0, 40)}...
                    </button>
                  ))}
                </div>

                {errorMsg && (
                  <div className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSendReply} className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write solution or reply for customer..."
                    className="flex-1 resize-none px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-violet-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="h-11 px-5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sending ? 'Sending...' : 'Send Solution'}</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportTickets;
