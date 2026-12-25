import { Capacitor } from '@capacitor/core';
import { io } from 'socket.io-client';
import {
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  BASELINE_RELEASE_NUMBER,
} from '../config/appVersion';

const APP_KEY = 'customer';
const DEVICE_ID_STORAGE_KEY = 'bb_telemetry_device_id_customer';
const APPLIED_RELEASE_KEY = 'bb_applied_release_customer';

export function getOrCreateDeviceId() {
  try {
    let existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const rand =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    existing = `${APP_KEY}-${rand}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, existing);
    return existing;
  } catch {
    return `${APP_KEY}-anon`;
  }
}

export function getTelemetrySnapshot() {
  let nativeInfo = null;
  let isNative = false;
  try {
    isNative = Boolean(Capacitor.isNativePlatform() || window.BharatAndroid);
    if (typeof window !== 'undefined' && window.BharatAndroid?.getInstallInfo) {
      nativeInfo = JSON.parse(window.BharatAndroid.getInstallInfo());
    }
  } catch {
    nativeInfo = null;
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const platform = isNative
    ? 'android_apk'
    : /android|iphone|ipad|mobile/i.test(ua)
      ? 'mobile_web'
      : 'desktop_web';

  const versionCode = Number(nativeInfo?.versionCode || APP_VERSION_CODE) || 0;
  const versionName = String(nativeInfo?.versionName || APP_VERSION_NAME || '');
  const releaseNumber = Number(localStorage.getItem(APPLIED_RELEASE_KEY) || BASELINE_RELEASE_NUMBER) || 1;
  const isAppInstalled = Boolean(
    isNative || localStorage.getItem('bb_app_installed') === '1'
  );

  return {
    appKey: APP_KEY,
    deviceId: getOrCreateDeviceId(),
    platform,
    isAppInstalled,
    versionCode,
    versionName,
    releaseNumber,
  };
}

export function getTelemetryHeaders() {
  const snap = getTelemetrySnapshot();
  return {
    'x-bb-app-key': snap.appKey,
    'x-bb-device-id': snap.deviceId,
    'x-bb-platform': snap.platform,
    'x-bb-version-code': String(snap.versionCode),
    'x-bb-version-name': snap.versionName,
  };
}

export function reportAppDownload(api, source = 'popup_download') {
  try {
    const snap = getTelemetrySnapshot();
    api
      .post('/telemetry/download', {
        ...snap,
        source,
      })
      .catch(() => {});
  } catch {}
}

export function startAppTelemetry(api, userId = null) {
  const snap = getTelemetrySnapshot();
  const sendHeartbeat = (isOnline = true) => {
    api
      .post('/telemetry/heartbeat', {
        ...snap,
        ...(getTelemetrySnapshot()),
        userId: userId || undefined,
        isOnline,
      })
      .catch(() => {});
  };

  sendHeartbeat(true);

  const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
  const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

  const emitHello = () => {
    socket.emit('telemetry:hello', {
      ...getTelemetrySnapshot(),
      userId: userId || undefined,
    });
  };

  socket.on('connect', emitHello);

  const timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      sendHeartbeat(true);
      if (socket.connected) emitHello();
    }
  }, 45000);

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      sendHeartbeat(true);
      if (socket.connected) emitHello();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    socket.disconnect();
  };
}
