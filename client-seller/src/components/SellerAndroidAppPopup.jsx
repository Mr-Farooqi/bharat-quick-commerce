import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import api from '../api';
import { reportAppDownload } from '../utils/appTelemetry';
import { useSellerConfig } from '../context/SellerConfigContext';
import {
  Download,
  Smartphone,
  CheckCircle2,
  X,
  ShieldCheck,
  Zap,
  Sparkles,
  ExternalLink
} from 'lucide-react';

const APK_URL = '/BharatBasket-Seller.apk';
const APK_FILENAME = 'BharatBasket-Seller.apk';
const ANDROID_PACKAGE = 'com.bharatbasket.seller';

function isAndroidMobileOrTabletBrowser() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform()) return false;
  } catch {}
  if (window.BharatAndroid) return false;

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true;
  if (isStandalone) return false;

  const ua = navigator.userAgent || '';
  const platform = navigator.userAgentData?.platform || '';
  return /android/i.test(ua) || /android/i.test(platform);
}

function buildAndroidIntentUrl(fallbackUrl) {
  const encodedFallback = encodeURIComponent(fallbackUrl);
  return `intent://open#Intent;scheme=bharatseller;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodedFallback};end`;
}

const SellerAndroidAppPopup = () => {
  const { sellerLogoUrl } = useSellerConfig();
  const [isOpen, setIsOpen] = useState(false);
  const [downloadState, setDownloadState] = useState('idle');
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!isAndroidMobileOrTabletBrowser()) return;
    setIsOpen(true);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  if (!isOpen) return null;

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
      current += 16;
      if (current >= 100) {
        setProgress(100);
        clearInterval(intervalRef.current);
        setTimeout(() => setDownloadState('downloaded'), 250);
      } else {
        setProgress(current);
      }
    }, 140);
  };

  const launchInstalledApp = () => {
    window.location.href = buildAndroidIntentUrl(window.location.href);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close popup"
          className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 pr-8">
          <div className="relative shrink-0">
            <img
              src={sellerLogoUrl || '/logo.webp'}
              alt="BharatBasket Seller"
              className="w-14 h-14 rounded-2xl object-contain shadow-md border border-amber-200"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white">
              <Smartphone className="w-2.5 h-2.5" />
            </span>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
              <Sparkles className="w-2.5 h-2.5" /> Seller Android App
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-0.5">
              BharatBasket Seller APK
            </h3>
            <p className="text-[11px] text-slate-500 font-semibold">
              Manage orders &amp; stock faster on mobile
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-700">
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Live Order Terminal</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Verified &amp; Safe APK</span>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {downloadState === 'idle' && (
            <button
              type="button"
              onClick={handleDownloadApk}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] text-white font-black text-sm shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.75]" />
              <span>Download Seller App Now (APK)</span>
            </button>
          )}

          {downloadState === 'downloading' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
                <span>Downloading BharatBasket-Seller.apk...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0c831f] rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {downloadState === 'downloaded' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black text-emerald-950">
                  APK Downloaded Successfully!
                </p>
                <p className="text-[11px] text-emerald-800 font-medium mt-0.5">
                  Notification bar ya Downloads me <strong>BharatBasket-Seller.apk</strong> par tap karke install karein.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={launchInstalledApp}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Already Installed? Open Seller App</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            Continue in Browser
          </button>
        </div>
      </div>
    </div>
  );
};

export default SellerAndroidAppPopup;
