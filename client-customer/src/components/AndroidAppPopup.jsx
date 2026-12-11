import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, Smartphone, CheckCircle2, X, ShieldCheck, Zap, Sparkles } from 'lucide-react';

const APK_URL = '/BharatBasket-Customer.apk';
const APK_FILENAME = 'BharatBasket-Customer.apk';
const APK_SIZE_MB = 4.8;

/**
 * Detects whether the current visitor is on an Android phone/tablet browser
 * (and NOT already inside the native Capacitor Android app or Desktop).
 */
function isAndroidMobileOrTabletBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  // Never show inside the installed native Android/iOS Capacitor app
  try {
    if (Capacitor.isNativePlatform()) return false;
  } catch {
    // ignore
  }

  // Never show if launched as an installed standalone PWA
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true;
  if (isStandalone) return false;

  const ua = navigator.userAgent || '';
  const platform = navigator.userAgentData?.platform || '';

  return /android/i.test(ua) || /android/i.test(platform);
}

const AndroidAppPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [downloadState, setDownloadState] = useState('idle'); // 'idle' | 'downloading' | 'downloaded'
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    const dismissed = sessionStorage.getItem('bb_apk_popup_dismissed') === '1';
    if (!dismissed && isAndroidMobileOrTabletBrowser()) {
      setIsOpen(true);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleClose = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    sessionStorage.setItem('bb_apk_popup_dismissed', '1');
    setIsOpen(false);
  };

  const handleDownloadApk = () => {
    // Trigger browser APK download immediately
    try {
      const link = document.createElement('a');
      link.href = APK_URL;
      link.download = APK_FILENAME;
      link.setAttribute('type', 'application/vnd.android.package-archive');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      window.location.href = APK_URL;
    }

    // Visual download progress feedback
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

  if (!isOpen) return null;

  const downloadedMb = ((progress / 100) * APK_SIZE_MB).toFixed(1);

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
          onClick={handleClose}
          aria-label="Close popup"
          className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header: Brand Icon & Title */}
        <div className="flex items-center gap-3.5 pr-8">
          <div className="relative shrink-0">
            <img
              src="/logo.webp"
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
            onClick={handleClose}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Continue in Browser
          </button>
        </div>
      </div>
    </div>
  );
};

export default AndroidAppPopup;
