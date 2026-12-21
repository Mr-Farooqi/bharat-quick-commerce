import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import confetti from 'canvas-confetti';
import api from '../api';
import { useAuth } from './AuthContext';
import { useSellerConfig } from './SellerConfigContext';

const SocketContext = createContext();
const SEEN_ALERT_ORDERS_KEY = 'bb_seller_alerted_orders';

function getSeenAlertOrders() {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_ALERT_ORDERS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function markAlertOrderSeen(orderId) {
  if (!orderId) return;
  try {
    const merged = [...new Set([String(orderId), ...getSeenAlertOrders()])].slice(0, 60);
    localStorage.setItem(SEEN_ALERT_ORDERS_KEY, JSON.stringify(merged));
  } catch {}
}

// Loud multi-burst alert chime using Web Audio API (for Desktop/Web browsers & foreground backup)
export const playLoudWebOrderChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const playTone = (freq1, freq2, startOffset, duration) => {
      const start = ctx.currentTime + startOffset;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, start);
      gain.gain.linearRampToValueAtTime(0.75, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
      gain.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq1, start);
      osc1.connect(gain);
      osc1.start(start);
      osc1.stop(start + duration);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq2, start);
      osc2.connect(gain);
      osc2.start(start);
      osc2.stop(start + duration);
    };

    // 3 loud ascending store alarm bursts
    playTone(880, 1320, 0.0, 0.22);
    playTone(1174, 1760, 0.25, 0.22);
    playTone(1396, 2093, 0.50, 0.30);

    playTone(880, 1320, 1.05, 0.22);
    playTone(1174, 1760, 1.30, 0.22);
    playTone(1396, 2093, 1.55, 0.32);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2400);
  } catch (err) {
    console.warn('Audio alert error:', err);
  }
};

export const SocketProvider = ({ children }) => {
  const { shop, token } = useAuth();
  const { sellerLogoUrl } = useSellerConfig();
  const [socket, setSocket] = useState(null);
  const [incomingOrder, setIncomingOrder] = useState(null);
  const mountTimeRef = useRef(Date.now());

  const triggerOrderNotificationAndSound = (orderData) => {
    const orderId = String(orderData?.orderId || orderData?._id || '');
    if (!orderId) return;
    if (getSeenAlertOrders().includes(orderId)) return;
    markAlertOrderSeen(orderId);

    setIncomingOrder(orderData);

    // 1. Native Android Seller APK -> loud ringtone/alarm + system notification bar + vibration
    if (typeof window !== 'undefined' && window.BharatAndroid?.notifyNewOrder) {
      try {
        window.BharatAndroid.notifyNewOrder(
          orderId,
          String(orderData.orderNumber || 'NEW'),
          String(orderData.customerName || orderData.customer?.name || 'Customer'),
          String(orderData.totalAmount || 0),
          Number(orderData.itemsCount || orderData.items?.length || 1)
        );
      } catch {}
    } else {
      // 2. Web Browser -> loud multi-burst chime + Browser Notification API
      playLoudWebOrderChime();
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`New Order #${orderData.orderNumber || ''}!`, {
            body: `${orderData.customerName || 'Customer'} • ₹${orderData.totalAmount || 0} (${orderData.itemsCount || 1} items)`,
            icon: sellerLogoUrl || '/logo.webp',
            requireInteraction: true,
            tag: `seller_order_${orderId}`,
          });
        } catch {}
      }
    }

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {}
  };

  useEffect(() => {
    if (token && shop?._id) {
      try {
        window.BharatAndroid?.setSellerSession?.(token, String(shop._id));
      } catch {}
    }
  }, [token, shop?._id]);

  useEffect(() => {
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
    });

    const syncPlacedOrdersFallback = async () => {
      if (!shop?._id || !token) return;
      try {
        const res = await api.get('/seller/orders?status=placed');
        const list = res.data?.orders || [];
        for (const ord of list) {
          const createdMs = Number(ord.createdAtMs || (ord.createdAt ? new Date(ord.createdAt).getTime() : 0));
          // Alert only fresh orders placed since session started or within last 10 mins
          const isRecent = createdMs >= mountTimeRef.current - 10 * 60 * 1000;
          if (isRecent && !getSeenAlertOrders().includes(String(ord._id))) {
            triggerOrderNotificationAndSound({
              orderId: ord._id,
              orderNumber: ord.orderNumber,
              customerName: ord.customer?.name || 'Customer',
              totalAmount: ord.totalAmount,
              itemsCount: ord.itemsCount || ord.items?.length || 1,
              deliveryAddress: ord.deliveryAddress,
            });
          } else {
            markAlertOrderSeen(String(ord._id));
          }
        }
      } catch {}
    };

    newSocket.on('connect', () => {
      if (shop?._id) {
        newSocket.emit('joinShop', shop._id);
      }
      syncPlacedOrdersFallback();
    });

    newSocket.on('newOrderPlaced', (orderData) => {
      triggerOrderNotificationAndSound(orderData);
    });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (newSocket.connected && shop?._id) {
          newSocket.emit('joinShop', shop._id);
        }
        syncPlacedOrdersFallback();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    setSocket(newSocket);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      newSocket.disconnect();
    };
  }, [shop?._id, token]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        incomingOrder,
        setIncomingOrder,
        testLoudAlert: () => {
          if (typeof window !== 'undefined' && window.BharatAndroid?.testOrderAlert) {
            window.BharatAndroid.testOrderAlert();
          } else {
            playLoudWebOrderChime();
          }
        },
        stopLoudAlert: () => {
          try {
            window.BharatAndroid?.stopOrderAlert?.();
          } catch {}
        },
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
