import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Sparkles, Download, X, RefreshCw } from 'lucide-react';
import api from '../api';

const APPLIED_RELEASE_KEY = 'bb_applied_release_delivery';
const CURRENT_VERSION_CODE = 1;

const AppUpdatePopup = () => {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissedRel, setDismissedRel] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);

  const evaluateRelease = (rel) => {
    if (!rel) return;
    const remoteCode = Number(rel.versionCode || 1);
    const remoteRel = Number(rel.releaseNumber || 1);
    const appliedRel = Number(localStorage.getItem(APPLIED_RELEASE_KEY) || 1);

    const needsApk = rel.updateMode === 'apk' && Boolean(rel.apkUrl) && remoteCode > CURRENT_VERSION_CODE;
    const needsSync = !needsApk && remoteRel > appliedRel;

    if (needsApk || needsSync) {
      setUpdateInfo({
        versionCode: remoteCode,
        versionName: rel.versionName || 'Latest',
        releaseNumber: remoteRel,
        needsApk,
        apkUrl: rel.apkUrl || '',
        releaseNotes: rel.releaseNotes || 'Rider App update is ready.',
        forceUpdate: rel.forceUpdate !== false,
      });
    } else {
      setUpdateInfo(null);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const checkUpdate = async () => {
      try {
        const res = await api.get(`/app-updates/delivery?t=${Date.now()}`);
        if (!cancelled && res.data?.success && res.data?.release) {
          evaluateRelease(res.data.release);
        }
      } catch {
        // ignore if offline
      }
    };

    checkUpdate();

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('appUpdateTriggered', (rel) => {
      if (!cancelled && rel?.appKey === 'delivery') {
        evaluateRelease(rel);
      }
    });

    return () => {
      cancelled = true;
      socket.disconnect();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  if (!updateInfo) return null;
  if (!updateInfo.forceUpdate && dismissedRel === updateInfo.releaseNumber) return null;

  const handleUpdate = async () => {
    if (updateInfo.needsApk && updateInfo.apkUrl) {
      window.open(`${updateInfo.apkUrl}?v=${updateInfo.versionCode}`, '_blank', 'noopener,noreferrer');
      return;
    }

    setUpdating(true);
    setProgress(0);
    if (intervalRef.current) clearInterval(intervalRef.current);

    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}

    let current = 0;
    intervalRef.current = setInterval(() => {
      current += 25;
      if (current >= 100) {
        setProgress(100);
        clearInterval(intervalRef.current);
        localStorage.setItem(APPLIED_RELEASE_KEY, String(updateInfo.releaseNumber));
        setTimeout(() => window.location.reload(), 250);
      } else {
        setProgress(current);
      }
    }, 110);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-slate-700 text-white relative">
        {!updateInfo.forceUpdate && !updating && (
          <button
            type="button"
            onClick={() => setDismissedRel(updateInfo.releaseNumber)}
            className="absolute right-4 top-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <RefreshCw className={`w-5 h-5 ${updating ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black uppercase">
              <Sparkles className="w-2.5 h-2.5" /> Update Available
            </span>
            <h3 className="text-base font-black text-white mt-0.5">BharatBasket Rider App</h3>
            <p className="text-[11px] font-semibold text-slate-400">
              v{updateInfo.versionName} (Release #{updateInfo.releaseNumber})
            </p>
          </div>
        </div>

        <p className="mt-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-200 font-medium">
          {updateInfo.releaseNotes}
        </p>

        <div className="mt-4">
          {updating ? (
            <div className="p-3 rounded-xl bg-emerald-950 border border-emerald-700 space-y-1.5">
              <div className="flex justify-between text-xs font-extrabold text-emerald-300">
                <span>Updating Rider App...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-emerald-900 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleUpdate}
              className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Update Rider App Now</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppUpdatePopup;
