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

export function isIosBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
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

export async function triggerBrowserHomeScreenInstall() {
  const promptEvt = deferredInstallPrompt || (typeof window !== 'undefined' && window.__bbDeferredInstallPrompt);
  if (!promptEvt) {
    return { usedNativePrompt: false, outcome: 'unavailable' };
  }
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
    return { usedNativePrompt: false, outcome: 'error' };
  }
}

export function openInstallShortcutModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bb-open-install-shortcut'));
  }
}
