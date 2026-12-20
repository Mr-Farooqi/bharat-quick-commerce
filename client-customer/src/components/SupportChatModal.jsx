import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { io } from 'socket.io-client';
import {
  X,
  Send,
  Headphones,
  CheckCircle2,
  ShieldCheck,
  PhoneCall,
  AlertCircle,
  Sparkles,
  User
} from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useConfig } from '../context/ConfigContext';

const SUPPORT_SESSION_KEY = 'bb_support_session_id';
const GUEST_PROFILE_KEY = 'bb_support_guest_profile';

export function getOrCreateSupportSessionId() {
  try {
    let id = localStorage.getItem(SUPPORT_SESSION_KEY);
    if (!id) {
      id = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(SUPPORT_SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'guest_default';
  }
}

const QUICK_TOPICS = [
  'Order Late / Status',
  'Missing or Wrong Item',
  'Payment / Refund Issue',
  'Store / App Help',
];

const SupportChatModal = ({ isOpen, onClose, onUnreadChange = () => {} }) => {
  const { user } = useAuth();
  const { location } = useLocation();
  const { activeShop } = useShop();
  const { config } = useConfig();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [topic, setTopic] = useState('General Support');
  const [messageText, setMessageText] = useState('');

  const [guestName, setGuestName] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}');
      return saved.name || '';
    } catch {
      return '';
    }
  });
  const [guestPhone, setGuestPhone] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) || '{}');
      return saved.phone || '';
    } catch {
      return '';
    }
  });

  const messagesEndRef = useRef(null);
  const sessionId = getOrCreateSupportSessionId();

  const getPlatformLabel = () => {
    try {
      if (Capacitor.isNativePlatform() || window.BharatAndroid) return 'Android APK';
    } catch {}
    return /android|iphone|ipad/i.test(navigator.userAgent || '') ? 'Mobile Web' : 'Desktop Web';
  };

  const fetchThread = async (markRead = false) => {
    try {
      const res = await api.get('/customer/support', {
        headers: { 'x-support-session': sessionId },
      });
      const fetched = res.data?.ticket || null;
      setTicket(fetched);
      if (fetched?.topic) setTopic(fetched.topic);

      if (markRead && fetched && fetched.unreadForCustomer > 0) {
        await api.post(
          '/customer/support/read',
          { guestSessionId: sessionId },
          { headers: { 'x-support-session': sessionId } }
        );
        onUnreadChange(0);
      } else {
        onUnreadChange(Number(fetched?.unreadForCustomer || 0));
      }
    } catch (err) {
      console.error('Failed to load support chat:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch initial unread count & subscribe to live Admin replies even when modal is closed
  useEffect(() => {
    fetchThread(false);

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      if (user?._id) socket.emit('joinCustomer', user._id);
      if (sessionId) socket.emit('joinSupportGuest', sessionId);
      if (ticket?._id) socket.emit('joinSupportTicket', ticket._id);
    });

    const handleIncoming = (payload) => {
      if (!payload) return;
      const incomingTicket = payload.ticket;
      if (incomingTicket) {
        setTicket(incomingTicket);
        if (isOpen) {
          api
            .post(
              '/customer/support/read',
              { guestSessionId: sessionId },
              { headers: { 'x-support-session': sessionId } }
            )
            .catch(() => {});
          onUnreadChange(0);
        } else {
          onUnreadChange(Number(incomingTicket.unreadForCustomer || 1));
        }
      }
    };

    socket.on('supportReplyReceived', handleIncoming);
    socket.on('supportNewMessage', handleIncoming);
    socket.on('supportTicketUpdated', handleIncoming);

    return () => {
      socket.disconnect();
    };
  }, [user?._id, sessionId, isOpen, ticket?._id]);

  // Refresh & mark read whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setErrorMsg('');
    fetchThread(true);
  }, [isOpen]);

  // Auto-scroll chat to newest message
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [isOpen, ticket?.messages?.length]);

  if (!isOpen) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = messageText.trim();
    if (!clean || sending) return;

    if (!user && !guestPhone.trim() && !ticket?.customerSnapshot?.phone) {
      setErrorMsg('Please enter your phone number so Support Admin can contact & help you.');
      return;
    }

    setErrorMsg('');
    setSending(true);

    if (!user) {
      try {
        localStorage.setItem(
          GUEST_PROFILE_KEY,
          JSON.stringify({ name: guestName.trim(), phone: guestPhone.trim() })
        );
      } catch {}
    }

    try {
      const res = await api.post(
        '/customer/support/message',
        {
          text: clean,
          topic,
          guestSessionId: sessionId,
          customerName: user?.name || guestName.trim() || 'Guest Customer',
          customerPhone: user?.phone || guestPhone.trim(),
          customerEmail: user?.email || '',
          address: location?.fullAddress || location?.title || '',
          city: location?.city || '',
          pincode: location?.pincode || '',
          activeShopName: activeShop?.name || '',
          platform: getPlatformLabel(),
        },
        { headers: { 'x-support-session': sessionId } }
      );

      if (res.data?.ticket) {
        setTicket(res.data.ticket);
      }
      setMessageText('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const messages = Array.isArray(ticket?.messages) ? ticket.messages : [];
  const statusLabel =
    ticket?.status === 'resolved'
      ? 'Resolved'
      : ticket?.status === 'answered'
      ? 'Solution Received'
      : ticket
      ? 'Waiting for Admin Reply'
      : 'Live Support Ready';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-lg h-[90dvh] sm:h-[620px] max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Chat Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#8B5CF6] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight truncate">
                  {config?.brandPrefix || 'Bharat'}{config?.brandSuffix || 'Basket'} Support
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-[10px] font-extrabold text-emerald-100 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <span>Live</span>
                </span>
              </div>
              <p className="text-[11px] text-white/85 font-medium truncate">
                {statusLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeShop?.phone && (
              <a
                href={`tel:${activeShop.phone}`}
                className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-extrabold inline-flex items-center gap-1"
                title={`Call ${activeShop.name}`}
              >
                <PhoneCall className="w-3 h-3" />
                <span className="hidden sm:inline">Call Store</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              aria-label="Close customer support chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* User / Guest Context Bar */}
        {user ? (
          <div className="px-4 py-2 bg-violet-50/80 border-b border-violet-100 flex items-center justify-between gap-2 text-[11px] text-violet-950 shrink-0">
            <div className="flex items-center gap-1.5 truncate font-bold">
              <User className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              <span className="truncate">{user.name}</span>
              {user.phone && <span className="text-violet-600/80">• {user.phone}</span>}
            </div>
            <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
              Verified Account
            </span>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 gap-2 shrink-0">
            <input
              type="text"
              placeholder="Your Name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-violet-500"
            />
            <input
              type="tel"
              placeholder="Phone Number *"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-violet-500"
            />
          </div>
        )}

        {/* Quick Problem Topic Chips */}
        <div className="px-3.5 py-2 border-b border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {QUICK_TOPICS.map((t) => {
            const active = topic === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Chat Messages Thread */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-[#F8FAFC]">
          {loading && messages.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
              <div className="w-7 h-7 border-3 border-violet-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold">Loading support chat...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">How can we help you today?</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-xs mx-auto">
                  Neeche apni problem detail mein likh kar bhejein. Hamari Admin team aapko yahin chat mein live solution bhejegi!
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isCustomer = msg.senderRole === 'customer';
              return (
                <div
                  key={msg._id || idx}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      isCustomer
                        ? 'bg-[#0c831f] text-white rounded-br-sm font-medium'
                        : 'bg-white text-slate-800 border border-violet-200 rounded-bl-sm shadow-sm'
                    }`}
                  >
                    {!isCustomer && (
                      <div className="flex items-center gap-1 text-[10px] font-black text-violet-700 uppercase tracking-wide mb-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>{msg.senderName || 'Support Solution'}</span>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <span
                      className={`block text-[9px] mt-1 text-right ${
                        isCustomer ? 'text-white/75' : 'text-slate-400'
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
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Error notice */}
        {errorMsg && (
          <div className="px-3.5 py-2 bg-rose-50 border-t border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1.5 shrink-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0"
        >
          <textarea
            rows={1}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder="Describe your problem here..."
            className="flex-1 resize-none px-3.5 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-violet-500 max-h-24"
          />
          <button
            type="submit"
            disabled={sending || !messageText.trim()}
            className="h-10 px-4 rounded-2xl bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] hover:opacity-95 active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>

        <div className="px-4 pb-2 bg-white text-[10px] text-slate-400 flex items-center justify-center gap-1 shrink-0">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          <span>Your account &amp; delivery details are shared securely with Admin Support</span>
        </div>
      </div>
    </div>
  );
};

export default SupportChatModal;
