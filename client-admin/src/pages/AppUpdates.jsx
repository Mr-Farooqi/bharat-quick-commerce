import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Smartphone,
  Store,
  Bike,
  RefreshCw,
  Rocket,
  CheckCircle2,
  AlertCircle,
  Zap,
  Package,
  Clock,
  ShieldCheck,
  Link2
} from 'lucide-react';

const APP_META = {
  customer: {
    icon: Smartphone,
    badge: 'Android APK Live',
    accent: 'emerald',
    bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    desc: 'Consumer grocery storefront & Android APK (com.bharatbasket.customer)',
  },
  seller: {
    icon: Store,
    badge: 'Merchant POS',
    accent: 'amber',
    bgClass: 'bg-amber-50 text-amber-700 border-amber-200',
    desc: 'Shop partner terminal, live orders & shelf stock hub',
  },
  delivery: {
    icon: Bike,
    badge: 'Rider Fleet',
    accent: 'cyan',
    bgClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    desc: 'Delivery partner duty switch, pickups & live trip tracker',
  },
};

const bumpSemver = (ver = '1.0.0') => {
  const parts = String(ver).split('.').map((n) => parseInt(n, 10));
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  }
  return ver;
};

const AppUpdates = () => {
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState('customer');

  // Form states for selected app
  const [updateMode, setUpdateMode] = useState('instant_sync');
  const [versionCode, setVersionCode] = useState(2);
  const [versionName, setVersionName] = useState('1.0.1');
  const [apkUrl, setApkUrl] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [forceUpdate, setForceUpdate] = useState(true);

  const [triggering, setTriggering] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const loadReleases = async (preserveSelection = true) => {
    try {
      const res = await api.get('/admin/app-releases');
      const list = res.data.releases || [];
      setReleases(list);

      const active = list.find((r) => r.appKey === (preserveSelection ? selectedKey : 'customer')) || list[0];
      if (active) {
        syncFormFromRelease(active);
      }
    } catch (err) {
      console.error('Failed to load app releases:', err);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load app release settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  const syncFormFromRelease = (rel) => {
    if (!rel) return;
    setSelectedKey(rel.appKey);
    // Default Admin form to instant_sync so routine UI/feature updates run 100% in-app without Chrome redirect
    setUpdateMode('instant_sync');
    setVersionCode(rel.versionCode || 1);
    setVersionName(bumpSemver(rel.versionName || '1.0.0'));
    setApkUrl(rel.apkUrl || '');
    setReleaseNotes('New improvements, latest store updates & performance fixes.');
    setForceUpdate(rel.forceUpdate !== false);
  };

  useEffect(() => {
    loadReleases(false);
  }, []);

  const handleSelectApp = (rel) => {
    setFeedback(null);
    syncFormFromRelease(rel);
  };

  const handleModeChange = (mode) => {
    setUpdateMode(mode);
    const current = releases.find((r) => r.appKey === selectedKey);
    if (!current) return;
    if (mode === 'apk') {
      setVersionCode((current.versionCode || 1) + 1);
    } else {
      setVersionCode(current.versionCode || 1);
    }
  };

  const handleTriggerUpdate = async (e) => {
    e.preventDefault();
    setTriggering(true);
    setFeedback(null);

    try {
      const payload = {
        updateMode,
        versionCode: Number(versionCode),
        versionName,
        apkUrl,
        releaseNotes,
        forceUpdate,
      };

      const res = await api.post(`/admin/app-releases/${selectedKey}/trigger`, payload);
      if (res.data.success) {
        setFeedback({
          type: 'success',
          text: res.data.message || 'Update popup triggered across all devices!',
        });
        await loadReleases(true);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to trigger update.',
      });
    } finally {
      setTriggering(false);
    }
  };

  const activeRelease = releases.find((r) => r.appKey === selectedKey);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* 3 App Cards Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {releases.map((rel) => {
          const meta = APP_META[rel.appKey] || APP_META.customer;
          const Icon = meta.icon;
          const isSelected = selectedKey === rel.appKey;

          return (
            <button
              key={rel.appKey}
              type="button"
              onClick={() => handleSelectApp(rel)}
              className={`text-left p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xl ring-2 ring-yellow-400'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 ${
                    isSelected ? 'bg-yellow-400 text-slate-950 border-yellow-300' : meta.bgClass
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Release #{rel.releaseNumber}
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base tracking-tight">{rel.appName}</h3>
                <p className={`text-xs mt-1 leading-snug ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {meta.desc}
                </p>
              </div>

              <div
                className={`pt-3 border-t flex items-center justify-between text-xs font-bold ${
                  isSelected ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-600'
                }`}
              >
                <span>
                  Live: <strong className={isSelected ? 'text-yellow-400' : 'text-slate-900'}>v{rel.versionName}</strong> (Code {rel.versionCode})
                </span>
                <span className="uppercase text-[10px] tracking-wider">
                  {rel.updateMode === 'apk' ? '📦 APK' : '⚡ Sync'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-xs sm:text-sm font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Selected App Update Trigger Panel */}
      {activeRelease && (
        <form
          onSubmit={handleTriggerUpdate}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  Push Update for {activeRelease.appName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  Currently Release #{activeRelease.releaseNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Last triggered: {activeRelease.triggeredAt ? new Date(activeRelease.triggeredAt).toLocaleString() : 'Never'} by {activeRelease.triggeredBy || 'Admin'}
                </span>
              </p>
            </div>
          </div>

          {/* Update Mode Switcher */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-slate-600 block">
              Select Update Behavior
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange('instant_sync')}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  updateMode === 'instant_sync'
                    ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>Instant 1-Click In-App Update (UI &amp; Sync)</span>
                  </div>
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0">
                    Zero Chrome
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  <strong>Recommended:</strong> Naya UI, pages, features aur admin changes app ke andar hi progress bar ke saath background me update ho jayenge — bina Chrome redirect aur bina Play Protect warning ke.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('apk')}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  updateMode === 'apk'
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                  <Package className="w-4 h-4 text-amber-600" />
                  <span>Native APK Re-install (Only if APK Changed)</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  Sirf tab select karein jab native Android APK file (`versionCode`) badli ho. Naya APK link browser me download hoga.
                </p>
              </button>
            </div>
          </div>

          {/* Version Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                New Version Name
              </label>
              <input
                type="text"
                required
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                placeholder="e.g. 1.0.2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Target Version Code {updateMode === 'apk' ? '(Must match new APK)' : '(Current APK Code)'}
              </label>
              <input
                type="number"
                min="1"
                required
                value={versionCode}
                onChange={(e) => setVersionCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* APK Download URL */}
          <div>
            <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-slate-400" />
              <span>APK Download URL {updateMode === 'instant_sync' && '(Optional for Instant Sync)'}</span>
            </label>
            <input
              type="url"
              value={apkUrl}
              onChange={(e) => setApkUrl(e.target.value)}
              placeholder="https://bharat-customer.vercel.app/BharatBasket-Customer.apk"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Release Notes */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Update Message (Users ko popup me dikhega)
            </label>
            <textarea
              rows="2"
              required
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              placeholder="Describe what's new in this update..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Mandatory Lock Option */}
          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer">
            <input
              type="checkbox"
              checked={forceUpdate}
              onChange={(e) => setForceUpdate(e.target.checked)}
              className="w-4 h-4 accent-emerald-600 rounded"
            />
            <div>
              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Mandatory Update (Jab tak update na kare tab tak popup show ho)</span>
              </div>
              <p className="text-[11px] text-slate-500">
                User popup close/skip nahi kar payega jab tak update complete na ho jaye.
              </p>
            </div>
          </label>

          {/* Submit */}
          <button
            type="submit"
            disabled={triggering}
            className="w-full py-4 px-6 rounded-2xl bg-slate-950 hover:bg-slate-800 disabled:opacity-60 text-yellow-400 font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {triggering ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Broadcasting Update Popup to All Devices...</span>
              </>
            ) : (
              <>
                <Rocket className="w-5 h-5" />
                <span>Trigger Update Popup for {activeRelease.appName}</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};

export default AppUpdates;
