import { useEffect } from 'react';
import { io } from 'socket.io-client';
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

  // 1. Native Android APK -> strictly show in phone's swipe-down Notification Bar (no in-app popup)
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

  // 2. Web Browser / PWA -> strictly system browser Notification API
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
  useEffect(() => {
    let cancelled = false;

    const deliverIfUnseen = (notif) => {
      if (!notif?._id) return;
      const seen = getSeenIds();
      if (seen.includes(notif._id)) return;
      markSeenIds([notif._id]);
      triggerSystemOrWebNotification(notif);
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
            deliverIfUnseen(newest);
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
      deliverIfUnseen(notif);
      onNotificationsLoaded((prev) => {
        const existing = Array.isArray(prev) ? prev : [];
        if (existing.some((x) => x._id === notif._id)) return existing;
        return [notif, ...existing].slice(0, 20);
      });
    });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      socket.disconnect();
    };
  }, []);

  // Strictly renders nothing inside the app UI — notifications appear only in phone's system shade
  return null;
};

export default BroadcastNotificationListener;
