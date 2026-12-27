import { Capacitor } from '@capacitor/core';

let deferredInstallPrompt = null;
let installedInSession = false;
const listeners = new Set();

function notifyListeners() {
  for (const cb of listeners) {
    try {
      cb({
        canPrompt: Boolean(deferredInstallPrompt),
        installed: installedInSession,
      });
    } catch {
      // ignore listener errors
    }
  }
}

if (typeof window !== 'undefined' && !window.__bbPwaListenersBound) {
  window.__bbPwaListenersBound = true;

  // Register Service Worker as early as possible so beforeinstallprompt fires quickly
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.__bbDeferredInstallPrompt = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    window.__bbDeferredInstallPrompt = null;
    installedInSession = true;
    notifyListeners();
  });
}

export function isNativeOrStandaloneApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform() || window.BharatAndroid) return true;
  } catch {
    // ignore
  }
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true
  );
}

export function isMobileWebBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (isNativeOrStandaloneApp()) return false;
  const ua = navigator.userAgent || '';
  const platform = navigator.userAgentData?.platform || '';
  return /android|iphone|ipad|ipod|mobile/i.test(ua) || /android|ios/i.test(platform);
}

export function isAndroidInAppBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /android/i.test(ua) && /;\s*wv\)|FBAN|FBAV|Instagram|WhatsApp|Telegram|Line\//i.test(ua);
}

export function getPwaInstallState() {
  return {
    canPrompt: Boolean(deferredInstallPrompt || (typeof window !== 'undefined' && window.__bbDeferredInstallPrompt)),
    installed: installedInSession,
  };
}

export function subscribePwaInstallState(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

/**
 * Triggers the browser's direct native "Add to Home Screen / Install" dialog.
 * Keeps `.prompt()` synchronous inside the click gesture so Chrome allows it.
 */
export async function triggerBrowserHomeScreenInstall() {
  const promptEvt = deferredInstallPrompt || (typeof window !== 'undefined' && window.__bbDeferredInstallPrompt);
  if (promptEvt) {
    try {
      promptEvt.prompt();
      const choiceResult = await promptEvt.userChoice;
      if (choiceResult?.outcome === 'accepted') {
        deferredInstallPrompt = null;
        window.__bbDeferredInstallPrompt = null;
        installedInSession = true;
        notifyListeners();
        return { usedNativePrompt: true, outcome: 'accepted' };
      }
      return { usedNativePrompt: true, outcome: choiceResult?.outcome || 'dismissed' };
    } catch {
      // fall through
    }
  }

  // If inside Android in-app browser (WhatsApp / Instagram / FB), open directly in Chrome where 1-tap install works
  if (typeof window !== 'undefined' && isAndroidInAppBrowser()) {
    try {
      const target = `${window.location.host}${window.location.pathname}${window.location.search}`;
      window.location.href = `intent://${target}#Intent;scheme=https;package=com.android.chrome;end`;
      return { usedNativePrompt: false, outcome: 'opened_chrome' };
    } catch {
      // ignore
    }
  }

  // If browser doesn't implement beforeinstallprompt (e.g., iOS Safari / Firefox), open native Share sheet directly (no tutorial text)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'BharatBasket - 10-Min Grocery Delivery',
        text: 'BharatBasket',
        url: window.location.origin,
      });
      return { usedNativePrompt: false, outcome: 'shared' };
    } catch {
      return { usedNativePrompt: false, outcome: 'dismissed' };
    }
  }

  return { usedNativePrompt: false, outcome: 'unavailable' };
}

export function openInstallShortcutModal() {
  const promptEvt = deferredInstallPrompt || (typeof window !== 'undefined' && window.__bbDeferredInstallPrompt);
  if (promptEvt) {
    triggerBrowserHomeScreenInstall().then((res) => {
      if (res.outcome === 'accepted' && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bb-install-shortcut-done'));
      }
    });
    return;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bb-open-install-shortcut'));
  }
}
