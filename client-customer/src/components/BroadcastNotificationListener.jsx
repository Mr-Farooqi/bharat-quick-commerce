import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Bell, X } from 'lucide-react';
import api from '../api';

const SEEN_NOTIFS_KEY = 'bb_seen_broadcast_notifs';

function getSeenIds() {
  try {
    const arr = JSON.parse(localStorage.getItem(SEEN_NOTIFS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function markSeenIds(ids = []) {
  try {
    const merged = [...new Set([...ids.filter(Boolean), ...getSeenIds()])].slice(0, 40);
    localStorage.setItem(SEEN_NOTIFS_KEY, JSON.stringify(merged));
  } catch {}
}

async function triggerSystemOrWebNotification(notif) {
  if (!notif?._id || !notif?.title) return;

  // 1. Native Android APK Notification Channel (deduplicated inside NotificationHelper)
  if (typeof window !== 'undefined' && window.BharatAndroid?.showBroadcastNotification) {
    try {
      window.BharatAndroid.showBroadcastNotification(
        String(notif._id),
        String(notif.title),
        String(notif.body || ''),
        String(notif.tag || 'BharatBasket')
      );
      return;
    } catch {}
  }

  // 2. Web Browser / PWA Notification API
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    const options = {
      body: notif.body || '',
      icon: '/logo.webp',
      badge: '/logo.webp',
      tag: `bb_${notif._id}`,
    };
    try {
      if (navigator.serviceWorker?.controller || navigator.serviceWorker?.ready) {
        const reg = await navigator.serviceWorker.ready;
        if (reg?.showNotification) {
          await reg.showNotification(notif.title, options);
          return;
        }
      }
      new Notification(notif.title, options);
    } catch {}
  }
}

const BroadcastNotificationListener = ({ onNotificationsLoaded = () => {} }) => {
  const [bannerNotif, setBannerNotif] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let dismissTimer = null;

    const showIncoming = (notif) => {
      if (!notif?._id) return;
      const seen = getSeenIds();
      if (seen.includes(notif._id)) return;

      markSeenIds([notif._id]);
      triggerSystemOrWebNotification(notif);

      if (!cancelled) {
        setBannerNotif(notif);
        clearTimeout(dismissTimer);
        dismissTimer = setTimeout(() => {
          setBannerNotif(null);
        }, 7000);
      }
    };

    const syncNotifications = async () => {
      try {
        const res = await api.get(`/customer/notifications?limit=15&t=${Date.now()}`);
        if (cancelled) return;
        const list = Array.isArray(res.data?.notifications) ? res.data.notifications : [];
        onNotificationsLoaded(list);

        if (list.length > 0) {
          const seen = getSeenIds();
          const newest = list[0];
          if (!seen.includes(newest._id)) {
            showIncoming(newest);
          }
          markSeenIds(list.map((n) => n._id));
        }
      } catch {
        // Offline safe
      }
    };

    syncNotifications();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNotifications();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('adminNotification', (notif) => {
      if (cancelled || !notif?._id) return;
      showIncoming(notif);
      onNotificationsLoaded((prev) => {
        const existing = Array.isArray(prev) ? prev : [];
        if (existing.some((x) => x._id === notif._id)) return existing;
        return [notif, ...existing].slice(0, 20);
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(dismissTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      socket.disconnect();
    };
  }, []);

  if (!bannerNotif) return null;

  return (
    <div className="fixed top-3 inset-x-3 sm:left-auto sm:right-4 sm:max-w-sm z-[105] animate-in fade-in slide-in-from-top-3 duration-200">
      <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl p-3.5 shadow-2xl border border-amber-400/35 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 stroke-[2.5]" />
        </div>
        <div className="min-w-0 flex-1">
          {bannerNotif.tag && (
            <span className="inline-block text-[9px] font-black uppercase tracking-wider text-amber-300 mb-0.5">
              {bannerNotif.tag}
            </span>
          )}
          <h4 className="text-xs sm:text-sm font-black leading-snug text-white">
            {bannerNotif.title}
          </h4>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed line-clamp-3">
            {bannerNotif.body}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBannerNotif(null)}
          className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default BroadcastNotificationListener;
