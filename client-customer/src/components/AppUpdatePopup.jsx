import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { io } from 'socket.io-client';
import { Sparkles, Download, X, RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import api from '../api';
import { reportAppDownload } from '../utils/appTelemetry';
import {
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  BASELINE_RELEASE_NUMBER,
  REMOTE_VERSION_URL,
  FALLBACK_APK_URL,
  FALLBACK_BUNDLE_URL,
} from '../config/appVersion';

const APPLIED_RELEASE_KEY = 'bb_applied_release_customer';
const WAITING_REINSTALL_TIME_KEY = 'bb_apk_waiting_reinstall_time';
const WAITING_REINSTALL_REL_KEY = 'bb_apk_waiting_release';

function getNativeInstallInfo() {
  try {
    if (typeof window !== 'undefined' && window.BharatAndroid?.getInstallInfo) {
      const parsed = JSON.parse(window.BharatAndroid.getInstallInfo());
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Listens for Admin-triggered updates (via Backend API + Real-Time Socket.io)
 * inside the installed native Android APK (`customer`).
 *
 * Detects real APK re-installations via Android PackageManager `lastUpdateTime`
 * + `versionCode`, so once a user re-installs/updates the APK, the popup stops
 * showing until Admin triggers a new update.
 */
const AppUpdatePopup = () => {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissedForRelease, setDismissedForRelease] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Updating app...');
  const [errorMsg, setErrorMsg] = useState('');
  const intervalRef = useRef(null);
  const latestUpdateRef = useRef(null);
  latestUpdateRef.current = updateInfo;

  const markReleaseApplied = (releaseNum) => {
    localStorage.setItem(APPLIED_RELEASE_KEY, String(releaseNum));
    localStorage.removeItem(WAITING_REINSTALL_TIME_KEY);
    localStorage.removeItem(WAITING_REINSTALL_REL_KEY);
    setUpdateInfo(null);
  };

  const evaluateRelease = (rel, serverTimeMs = null) => {
    if (!rel) return;

    const nativeInfo = getNativeInstallInfo();
    const currentVersionCode = Number(nativeInfo?.versionCode || APP_VERSION_CODE);
    const currentInstallTime = Number(nativeInfo?.lastUpdateTime || 0);

    const remoteVersionCode = Number(rel.versionCode || 0);
    const remoteReleaseNum = Number(rel.releaseNumber || 1);
    const appliedRel = Number(localStorage.getItem(APPLIED_RELEASE_KEY) || BASELINE_RELEASE_NUMBER);

    const effectiveServerMs = Number(serverTimeMs || rel.serverTime || 0);
    const clockOffset = effectiveServerMs > 0 ? effectiveServerMs - Date.now() : 0;
    const triggeredAtMs = rel.triggeredAt ? new Date(rel.triggeredAt).getTime() : 0;

    // 1. Deterministic check: Did Android re-install the APK since we started waiting for this release?
    const waitingTime = Number(localStorage.getItem(WAITING_REINSTALL_TIME_KEY) || 0);
    const waitingRel = Number(localStorage.getItem(WAITING_REINSTALL_REL_KEY) || 0);
    if (currentInstallTime > 0 && waitingTime > 0 && currentInstallTime > waitingTime && remoteReleaseNum >= waitingRel) {
      markReleaseApplied(remoteReleaseNum);
      return;
    }

    // 2. Timestamp check: Was this APK installed or re-installed AFTER Admin triggered the update?
    if (currentInstallTime > 0 && triggeredAtMs > 0 && currentInstallTime + clockOffset >= triggeredAtMs - 10000) {
      markReleaseApplied(remoteReleaseNum);
      return;
    }

    const isApkUpdate = rel.updateMode === 'apk';
    const hasOtaLoader = Boolean(
      nativeInfo?.hasOtaLoader ||
      (typeof window !== 'undefined' && window.BharatAndroid?.applyWebBundleUpdate)
    );

    // Never redirect to Chrome when the APK has the in-app OTA loader (`hasOtaLoader`);
    // only legacy pre-OTA APKs without `applyWebBundleUpdate` fall back to APK download.
    const needsApkBinary =
      !hasOtaLoader &&
      isApkUpdate &&
      remoteVersionCode > currentVersionCode &&
      remoteReleaseNum > appliedRel;

    const needsInstantSync = !needsApkBinary && remoteReleaseNum > appliedRel;

    if (needsApkBinary) {
      // Remember current APK install timestamp before user re-installs
      if (currentInstallTime > 0 && waitingRel !== remoteReleaseNum) {
        localStorage.setItem(WAITING_REINSTALL_TIME_KEY, String(currentInstallTime));
        localStorage.setItem(WAITING_REINSTALL_REL_KEY, String(remoteReleaseNum));
      }

      setUpdateInfo({
        versionCode: remoteVersionCode,
        versionName: rel.versionName || 'Latest',
        releaseNumber: remoteReleaseNum,
        updateMode: 'apk',
        needsApkBinary: true,
        hasOtaLoader,
        apkUrl: rel.apkUrl || FALLBACK_APK_URL,
        bundleUrl: rel.bundleUrl || FALLBACK_BUNDLE_URL,
        releaseNotes: rel.releaseNotes || 'New APK update is available. Install to continue.',
        forceUpdate: rel.forceUpdate !== false,
      });
    } else if (needsInstantSync) {
      setUpdateInfo({
        versionCode: remoteVersionCode,
        versionName: rel.versionName || 'Latest',
        releaseNumber: remoteReleaseNum,
        updateMode: 'instant_sync',
        needsApkBinary: false,
        hasOtaLoader,
        apkUrl: rel.apkUrl || FALLBACK_APK_URL,
        bundleUrl: rel.bundleUrl || FALLBACK_BUNDLE_URL,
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
        const res = await api.get(`/app-updates/customer?t=${Date.now()}`);
        if (!cancelled && res.data?.success && res.data?.release) {
          evaluateRelease(res.data.release, res.data.serverTime);
          return;
        }
      } catch {
        // Fallback below
      }

      try {
        const res = await fetch(`${REMOTE_VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          evaluateRelease(data, null);
        }
      } catch {
        // Offline safe
      }
    };

    checkForUpdate();

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('appUpdateTriggered', (rel) => {
      if (!cancelled && rel?.appKey === 'customer') {
        evaluateRelease(rel, rel.serverTime);
      }
    });

    const onOtaProgress = (payload) => {
      if (cancelled || !payload) return;
      if (payload.status === 'downloading') {
        setErrorMsg('');
        setUpdating(true);
        const pct = Math.max(2, Math.min(85, Number(payload.progress || 2)));
        setProgress(pct);
        const dlKb = payload.downloadedBytes ? Math.round(payload.downloadedBytes / 1024) : null;
        const totKb = payload.totalBytes > 0 ? Math.round(payload.totalBytes / 1024) : null;
        if (dlKb && totKb) {
          setStatusText(`Downloading update (${dlKb} / ${totKb} KB)...`);
        } else {
          setStatusText('Downloading update inside app...');
        }
      } else if (payload.status === 'applying') {
        setUpdating(true);
        setProgress(92);
        setStatusText('Applying new features in background...');
      } else if (payload.status === 'applied') {
        setUpdating(true);
        setProgress(100);
        setStatusText('Update complete! Reloading...');
        const currentRel = latestUpdateRef.current?.releaseNumber;
        if (currentRel) {
          markReleaseApplied(currentRel);
        }
      } else if (payload.status === 'error') {
        setUpdating(false);
        setProgress(0);
        setErrorMsg(payload.message || 'Update download failed. Please check internet & try again.');
      }
    };

    window.__bharatOtaProgress = onOtaProgress;

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      socket.disconnect();
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (window.__bharatOtaProgress === onOtaProgress) {
        delete window.__bharatOtaProgress;
      }
    };
  }, []);

  if (!updateInfo) return null;
  if (!updateInfo.forceUpdate && dismissedForRelease === updateInfo.releaseNumber) return null;

  const handleUpdateNow = async () => {
    setErrorMsg('');

    // Always prefer In-App OTA Web Bundle update when native loader is available (never open Chrome)
    if (typeof window !== 'undefined' && window.BharatAndroid?.applyWebBundleUpdate) {
      setUpdating(true);
      setProgress(2);
      setStatusText('Connecting to update server...');
      const bundleUrl = `${updateInfo.bundleUrl || FALLBACK_BUNDLE_URL}?v=${updateInfo.versionCode}&r=${updateInfo.releaseNumber}`;
      window.BharatAndroid.applyWebBundleUpdate(bundleUrl, `r${updateInfo.releaseNumber}`);
      return;
    }

    if (updateInfo.needsApkBinary) {
      reportAppDownload(api, 'apk_update');
      const targetUrl = `${updateInfo.apkUrl}?v=${updateInfo.versionCode}&r=${updateInfo.releaseNumber}`;
      const opened = window.open(targetUrl, '_system');
      if (!opened) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    setUpdating(true);
    setProgress(0);
    setStatusText('Installing update...');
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
        markReleaseApplied(updateInfo.releaseNumber);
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

        <div className="mt-5 space-y-2.5">
          {errorMsg && !updating && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold">
              {errorMsg}
            </div>
          )}

          {updating ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-emerald-900">
                <span className="truncate">{statusText || 'Updating app...'}</span>
                <span className="shrink-0 tabular-nums">{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-emerald-200/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0c831f] rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[10px] font-semibold text-emerald-800/80">
                Please keep app open. Applying updates seamlessly...
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleUpdateNow}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#0c831f] hover:bg-[#0a701a] active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.75]" />
              <span>{errorMsg ? 'Retry Update' : 'Update App Now'}</span>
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
