import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import api from '../api';
import { reportAppDownload } from '../utils/appTelemetry';
import { useConfig } from '../context/ConfigContext';
import {
  Download,
  Smartphone,
  CheckCircle2,
  X,
  ShieldCheck,
  Zap,
  Sparkles,
  ExternalLink,
  Lock
} from 'lucide-react';

const APK_URL = '/BharatBasket-Customer.apk';
const APK_FILENAME = 'BharatBasket-Customer.apk';
const APK_SIZE_MB = 4.8;
const ANDROID_PACKAGE = 'com.bharatbasket.customer';
const APP_INSTALLED_KEY = 'bb_app_installed';

/**
 * Detects whether the current visitor is on an Android phone/tablet browser
 * (and NOT already inside the native Capacitor Android app or Desktop).
 */
function isAndroidMobileOrTabletBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  // Never trigger inside the installed native Android/iOS Capacitor app
  try {
    if (Capacitor.isNativePlatform()) return false;
  } catch {
    // ignore
  }

  // Never trigger if launched as an installed standalone PWA
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true;
  if (isStandalone) return false;

  const ua = navigator.userAgent || '';
  const platform = navigator.userAgentData?.platform || '';

  return /android/i.test(ua) || /android/i.test(platform);
}

/**
 * Builds an Android intent:// URL that launches the installed BharatBasket APK
 * directly, with a safe browser fallback back to the current page (?bb_checked=1).
 */
function buildAndroidIntentUrl(fallbackUrl) {
  const encodedFallback = encodeURIComponent(fallbackUrl);
  return `intent://open#Intent;scheme=bharatbasket;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodedFallback};end`;
}

const AndroidAppPopup = () => {
  const { config } = useConfig();
  const showPopupConfig = config?.showAndroidDownloadPopup !== false;
  const enforceLockConfig = config?.enforceApkBrowserLock !== false;
  const [isOpen, setIsOpen] = useState(false);
  const [appInstalledLock, setAppInstalledLock] = useState(false);
  const [downloadState, setDownloadState] = useState('idle'); // 'idle' | 'downloading' | 'downloaded'
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);

  const launchInstalledApp = (useFallback = true) => {
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set('bb_checked', '1');
    const fallbackUrl = currentUrl.toString();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        // Native app took foreground -> lock mobile browser if configured
        localStorage.setItem(APP_INSTALLED_KEY, '1');
        if (enforceLockConfig) {
          setAppInstalledLock(true);
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }, 1500);

    if (useFallback) {
      window.location.href = buildAndroidIntentUrl(fallbackUrl);
    } else {
      window.location.href = `intent://open#Intent;scheme=bharatbasket;package=${ANDROID_PACKAGE};end`;
    }
  };

  useEffect(() => {
    if (!isAndroidMobileOrTabletBrowser()) return;

    const url = new URL(window.location.href);
    const hasChecked = url.searchParams.has('bb_checked');

    // Clean ?bb_checked=1 immediately so the next page refresh runs the check & popup again
    if (hasChecked) {
      url.searchParams.delete('bb_checked');
      window.history.replaceState({}, '', url.toString());
    }

    const isKnownInstalled = localStorage.getItem(APP_INSTALLED_KEY) === '1';

    if (isKnownInstalled && enforceLockConfig) {
      // App is already installed on this device -> lock browser and redirect to native app
      setAppInstalledLock(true);
      if (!hasChecked) {
        launchInstalledApp(true);
      }
      return;
    }

    setAppInstalledLock(false);

    // Show download popup on every Android browser visit & refresh if enabled by Admin
    if (showPopupConfig) {
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }

    // Attempt automatic deep-link launch into installed APK on fresh load/refresh
    if (!hasChecked && enforceLockConfig) {
      launchInstalledApp(true);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [showPopupConfig, enforceLockConfig]);

  // Prevent background scrolling while browser is locked to app-only mode
  useEffect(() => {
    if (appInstalledLock) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [appInstalledLock]);

  const handleClosePopup = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    // Only closes for current render; refreshing page will show popup again
    setIsOpen(false);
  };

  const handleDownloadApk = () => {
    reportAppDownload(api, 'popup_download');
    try {
      const link = document.createElement('a');
      link.href = APK_URL;
      link.download = APK_FILENAME;
      link.setAttribute('type', 'application/vnd.android.package-archive');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      window.location.href = APK_URL;
    }

    if (intervalRef.current) clearInterval(intervalRef.current);
    setDownloadState('downloading');
    setProgress(0);

    let current = 0;
    intervalRef.current = setInterval(() => {
      current += Math.floor(Math.random() * 14) + 10;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        clearInterval(intervalRef.current);
        setTimeout(() => {
          setDownloadState('downloaded');
        }, 250);
      } else {
        setProgress(current);
      }
    }, 150);
  };

  const downloadedMb = ((progress / 100) * APK_SIZE_MB).toFixed(1);

  // 1. Fullscreen App-Only Lock Screen when BharatBasket APK is installed on phone
  if (appInstalledLock) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 select-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-lock-title"
      >
        <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl border border-slate-200 space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <img
              src={config?.logoUrl || '/logo.webp'}
              alt="BharatBasket App"
              className="w-16 h-16 rounded-2xl object-contain shadow-lg shadow-amber-400/30 border border-amber-200"
            />
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white shadow-sm">
              <Lock className="w-3 h-3" />
            </span>
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
              App Installed on Device
            </span>
            <h3 id="app-lock-title" className="text-xl font-black text-slate-900 tracking-tight">
              Continue in BharatBasket App
            </h3>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Aapke phone me <strong>BharatBasket App</strong> installed hai. Mobile browser me shopping blocked hai — kripya app open karein.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            {downloadState === 'idle' && (
              <button
                type="button"
                onClick={handleDownloadApk}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 stroke-[2.75]" />
                <span>Download App Now</span>
              </button>
            )}

            {downloadState === 'downloading' && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
                  <span>Downloading BharatBasket-Customer.apk...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0c831f] rounded-full transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-bold text-emerald-700">
                  <span>Fast CDN Download</span>
                  <span>{downloadedMb} MB / {APK_SIZE_MB} MB</span>
                </div>
              </div>
            )}

            {downloadState === 'downloaded' && (
              <div className="space-y-2 text-left">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-black text-emerald-950">
                      APK Downloaded Successfully!
                    </p>
                    <p className="text-[11px] text-emerald-800 font-medium mt-0.5 leading-snug">
                      Notification bar ya Downloads me <strong>BharatBasket-Customer.apk</strong> par tap karke install karein.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadApk}
                  className="w-full py-3 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download App Now</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => launchInstalledApp(false)}
              className="w-full py-3.5 px-4 rounded-2xl bg-amber-50 hover:bg-amber-100 active:scale-[0.98] border border-amber-300 text-amber-950 font-black text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 stroke-[2.5]" />
              <span>Open BharatBasket App</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isOpen) return null;

  // 2. Android Mobile / Tablet Download Popup (shown on every load & refresh)
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-app-popup-title"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClosePopup}
          aria-label="Close popup"
          className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header: Brand Icon & Title */}
        <div className="flex items-center gap-3.5 pr-8">
          <div className="relative shrink-0">
            <img
              src={config?.logoUrl || '/logo.webp'}
              alt="BharatBasket App"
              className="w-14 h-14 rounded-2xl object-contain shadow-md shadow-amber-400/30 border border-amber-200"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs border-2 border-white">
              <Smartphone className="w-2.5 h-2.5" />
            </span>
          </div>

          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-2.5 h-2.5 text-emerald-700" />
              <span>Android App Available</span>
            </span>
            <h3
              id="android-app-popup-title"
              className="text-lg font-black text-slate-900 tracking-tight mt-0.5 leading-snug"
            >
              Get BharatBasket App
            </h3>
            <p className="text-[11px] text-slate-500 font-semibold">
              Official APK • v1.0 • {APK_SIZE_MB} MB
            </p>
          </div>
        </div>

        {/* Highlights */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-700">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>10-Min Express Order</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Verified & Safe APK</span>
          </div>
        </div>

        {/* Action States */}
        <div className="mt-5 space-y-2.5">
          {downloadState === 'idle' && (
            <button
              type="button"
              onClick={handleDownloadApk}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.75]" />
              <span>Download App Now (APK)</span>
            </button>
          )}

          {downloadState === 'downloading' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
                <span>Downloading BharatBasket-Customer.apk...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0c831f] rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold text-emerald-700">
                <span>Fast CDN Download</span>
                <span>{downloadedMb} MB / {APK_SIZE_MB} MB</span>
              </div>
            </div>
          )}

          {downloadState === 'downloaded' && (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-emerald-950">
                    APK Downloaded Successfully!
                  </p>
                  <p className="text-[11px] text-emerald-800 font-medium mt-0.5 leading-snug">
                    Notification bar ya Browser Downloads me <strong>BharatBasket-Customer.apk</strong> par tap karke install karein.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadApk}
                className="w-full py-3 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download APK Again</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => launchInstalledApp(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Already Installed? Open BharatBasket App</span>
          </button>

          <button
            type="button"
            onClick={handleClosePopup}
            className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Continue in Browser
          </button>
        </div>
      </div>
    </div>
  );
};

export default AndroidAppPopup;
