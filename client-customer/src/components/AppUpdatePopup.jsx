import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { Sparkles, Download, X, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  REMOTE_VERSION_URL,
  FALLBACK_APK_URL,
} from '../config/appVersion';

/**
 * Checks for APK updates ONLY inside the installed native Android APK.
 * Displays the update modal strictly when remote versionCode > current APP_VERSION_CODE.
 */
const AppUpdatePopup = () => {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Only check for APK updates inside the installed native Capacitor app
    let isNative = false;
    try {
      isNative = Capacitor.isNativePlatform();
    } catch {
      isNative = false;
    }
    if (!isNative) return;

    let cancelled = false;

    const checkForUpdate = async () => {
      try {
        const res = await fetch(`${REMOTE_VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();

        const remoteCode = Number(data?.versionCode || 0);
        if (!cancelled && remoteCode > APP_VERSION_CODE) {
          setUpdateInfo({
            versionCode: remoteCode,
            versionName: data.versionName || 'Latest',
            apkUrl: data.apkUrl || FALLBACK_APK_URL,
            releaseNotes: data.releaseNotes || 'New features and improvements are ready.',
            forceUpdate: Boolean(data.forceUpdate),
          });
        }
      } catch (err) {
        // Silent fail if offline
        console.warn('Update check skipped:', err?.message || err);
      }
    };

    checkForUpdate();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!updateInfo || dismissed) return null;

  const handleUpdateNow = () => {
    const targetUrl = `${updateInfo.apkUrl}?v=${updateInfo.versionCode}`;
    const opened = window.open(targetUrl, '_system');
    if (!opened) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
    >
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        {!updateInfo.forceUpdate && (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Close update popup"
            className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3.5 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-sm border border-emerald-200">
            <RefreshCw className="w-6 h-6 text-emerald-700" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-2.5 h-2.5 text-amber-600" />
              <span>New Update Available</span>
            </span>
            <h3
              id="app-update-title"
              className="text-lg font-black text-slate-900 tracking-tight mt-0.5"
            >
              Update BharatBasket
            </h3>
            <p className="text-[11px] font-semibold text-slate-500">
              v{APP_VERSION_NAME} &rarr; <span className="text-emerald-700 font-extrabold">v{updateInfo.versionName}</span>
            </p>
          </div>
        </div>

        <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 font-medium leading-relaxed">
          {updateInfo.releaseNotes}
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Your login, cart & saved addresses stay safe.</span>
        </div>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={handleUpdateNow}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 stroke-[2.75]" />
            <span>Update App Now</span>
          </button>

          {!updateInfo.forceUpdate && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Later
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppUpdatePopup;
