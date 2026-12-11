import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { io } from 'socket.io-client';
import { Sparkles, Download, X, RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import api from '../api';
import {
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  BASELINE_RELEASE_NUMBER,
  REMOTE_VERSION_URL,
  FALLBACK_APK_URL,
} from '../config/appVersion';

const APPLIED_RELEASE_KEY = 'bb_applied_release_customer';

/**
 * Listens for Admin-triggered updates (via Backend API + Real-Time Socket.io)
 * inside the installed native Android APK (`customer`).
 *
 * Rules:
 * - Only triggers when Admin pushes an update (`releaseNumber > applied` or `versionCode > APP_VERSION_CODE`).
 * - Once user completes the update, popup does NOT appear again until Admin triggers a newer update.
 * - Until user updates, popup keeps showing on every open/refresh (and live via Socket.io).
 */
const AppUpdatePopup = () => {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissedForRelease, setDismissedForRelease] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);

  const evaluateRelease = (rel) => {
    if (!rel) return;

    const remoteVersionCode = Number(rel.versionCode || 0);
    const remoteReleaseNum = Number(rel.releaseNumber || 1);
    const appliedRel = Number(localStorage.getItem(APPLIED_RELEASE_KEY) || BASELINE_RELEASE_NUMBER);

    const needsApkBinary = remoteVersionCode > APP_VERSION_CODE;
    const needsInstantSync = !needsApkBinary && remoteReleaseNum > appliedRel;

    if (needsApkBinary || needsInstantSync) {
      setUpdateInfo({
        versionCode: remoteVersionCode,
        versionName: rel.versionName || 'Latest',
        releaseNumber: remoteReleaseNum,
        updateMode: needsApkBinary ? 'apk' : rel.updateMode || 'instant_sync',
        needsApkBinary,
        apkUrl: rel.apkUrl || FALLBACK_APK_URL,
        releaseNotes: rel.releaseNotes || 'New updates and improvements are available.',
        forceUpdate: rel.forceUpdate !== false,
      });
    } else {
      setUpdateInfo(null);
    }
  };

  useEffect(() => {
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
        // 1. Primary check: Live Admin-controlled Backend Release API
        const res = await api.get(`/app-updates/customer?t=${Date.now()}`);
        if (!cancelled && res.data?.success && res.data?.release) {
          evaluateRelease(res.data.release);
          return;
        }
      } catch {
        // Fallback below if backend hasn't redeployed yet
      }

      try {
        // 2. Fallback: Static hosted app-version.json
        const res = await fetch(`${REMOTE_VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          evaluateRelease(data);
        }
      } catch {
        // Offline safe
      }
    };

    checkForUpdate();

    // Re-check whenever app comes back to foreground
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    // Real-time Socket.io push when Admin triggers update live
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('appUpdateTriggered', (rel) => {
      if (!cancelled && rel?.appKey === 'customer') {
        evaluateRelease(rel);
      }
    });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      socket.disconnect();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  if (!updateInfo) return null;
  if (!updateInfo.forceUpdate && dismissedForRelease === updateInfo.releaseNumber) return null;

  const handleUpdateNow = async () => {
    if (updateInfo.needsApkBinary) {
      // Full APK binary update: download & install APK; popup persists until APP_VERSION_CODE >= target
      const targetUrl = `${updateInfo.apkUrl}?v=${updateInfo.versionCode}&r=${updateInfo.releaseNumber}`;
      const opened = window.open(targetUrl, '_system');
      if (!opened) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    // Instant 1-Click Update: sync caches & live data, mark release applied, and reload cleanly
    setUpdating(true);
    setProgress(0);
    if (intervalRef.current) clearInterval(intervalRef.current);

    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore
    }

    let current = 0;
    intervalRef.current = setInterval(() => {
      current += Math.floor(Math.random() * 18) + 14;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        clearInterval(intervalRef.current);
        localStorage.setItem(APPLIED_RELEASE_KEY, String(updateInfo.releaseNumber));
        setTimeout(() => {
          window.location.reload();
        }, 300);
      } else {
        setProgress(current);
      }
    }, 110);
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
    >
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        {!updateInfo.forceUpdate && !updating && (
          <button
            type="button"
            onClick={() => setDismissedForRelease(updateInfo.releaseNumber)}
            aria-label="Close update popup"
            className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3.5 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-sm border border-emerald-200">
            {updateInfo.needsApkBinary ? (
              <RefreshCw className={`w-6 h-6 text-emerald-700 ${updating ? 'animate-spin' : ''}`} />
            ) : (
              <Zap className="w-6 h-6 text-emerald-700" />
            )}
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
              v{APP_VERSION_NAME} &rarr; <span className="text-emerald-700 font-extrabold">v{updateInfo.versionName}</span> (Release #{updateInfo.releaseNumber})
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
          {updating ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
                <span>Installing update...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0c831f] rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleUpdateNow}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.75]" />
              <span>Update App Now</span>
            </button>
          )}

          {!updateInfo.forceUpdate && !updating && (
            <button
              type="button"
              onClick={() => setDismissedForRelease(updateInfo.releaseNumber)}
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
