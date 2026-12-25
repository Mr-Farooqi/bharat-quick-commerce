import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';
import {
  Activity,
  Download,
  Smartphone,
  Wifi,
  WifiOff,
  AlertTriangle,
  ShieldAlert,
  Users,
  Search,
  RefreshCw,
  Clock,
  Globe,
  CheckCircle2,
  KeyRound,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const APP_META = {
  customer: {
    label: 'Customer App',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accentBorder: 'border-emerald-200',
  },
  seller: {
    label: 'Seller App',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    accentBorder: 'border-amber-200',
  },
  delivery: {
    label: 'Rider App',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accentBorder: 'border-indigo-200',
  },
};

function formatDateTime(val) {
  if (!val) return 'Never';
  try {
    return new Date(val).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(val);
  }
}

const AppTelemetry = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [appFilter, setAppFilter] = useState('all'); // 'all' | 'customer' | 'seller' | 'delivery'
  const [searchInput, setSearchInput] = useState('');
  const [subTab, setSubTab] = useState('devices'); // 'devices' | 'downloads' | 'users' | 'auth'
  const [deviceSubFilter, setDeviceSubFilter] = useState('all'); // 'all' | 'online' | 'installed' | 'outdated'
  const [expandedUserId, setExpandedUserId] = useState(null);

  const fetchTelemetry = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await api.get('/admin/telemetry', {
          params: {
            appKey: appFilter,
            search: searchInput.trim() || undefined,
          },
        });
        if (res.data?.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load app telemetry:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [appFilter, searchInput]
  );

  useEffect(() => {
    fetchTelemetry();
    const timer = setInterval(() => fetchTelemetry(false), 15000);
    return () => clearInterval(timer);
  }, [fetchTelemetry]);

  const totals = data?.totals || {
    totalDownloads: 0,
    installedDevices: 0,
    onlineNow: 0,
    outdatedDevices: 0,
    totalLogins: 0,
    failedPasswords: 0,
  };
  const summaryByApp = data?.summaryByApp || {};
  const allDevices = Array.isArray(data?.devices) ? data.devices : [];
  const filteredDevices = allDevices.filter((d) => {
    if (deviceSubFilter === 'online') return d.isOnline;
    if (deviceSubFilter === 'installed') return d.isAppInstalled || d.platform === 'android_apk';
    if (deviceSubFilter === 'outdated') return d.isOutdated;
    return true;
  });

  const downloadsByIp = Array.isArray(data?.downloadsByIp) ? data.downloadsByIp : [];
  const recentDownloads = Array.isArray(data?.recentDownloads) ? data.recentDownloads : [];
  const userMultiDevice = Array.isArray(data?.userMultiDevice) ? data.userMultiDevice : [];
  const authLogs = Array.isArray(data?.authLogs) ? data.authLogs : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5">
      {/* Top Filter & Refresh Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All 3 Apps' },
            { id: 'customer', label: 'Customer App' },
            { id: 'seller', label: 'Seller App' },
            { id: 'delivery', label: 'Rider App' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAppFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                appFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search IP, user, phone, email, device..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchTelemetry(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Global KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Total Downloads',
            value: totals.totalDownloads,
            icon: Download,
            tone: 'bg-blue-50 text-blue-700 border-blue-200',
          },
          {
            label: 'Installed Phones',
            value: totals.installedDevices,
            icon: Smartphone,
            tone: 'bg-slate-50 text-slate-800 border-slate-200',
          },
          {
            label: 'Online Now',
            value: totals.onlineNow,
            icon: Wifi,
            tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          },
          {
            label: 'Not Updated',
            value: totals.outdatedDevices,
            icon: AlertTriangle,
            tone: 'bg-amber-50 text-amber-800 border-amber-200',
          },
          {
            label: 'Successful Logins',
            value: totals.totalLogins,
            icon: CheckCircle2,
            tone: 'bg-violet-50 text-violet-700 border-violet-200',
          },
          {
            label: 'Wrong Passwords',
            value: totals.failedPasswords,
            icon: ShieldAlert,
            tone: 'bg-rose-50 text-rose-700 border-rose-200',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`rounded-2xl p-3.5 border shadow-2xs ${kpi.tone}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider opacity-80">
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4 shrink-0" />
              </div>
              <div className="text-2xl font-black mt-1 tabular-nums">{kpi.value}</div>
            </div>
          );
        })}
      </div>

      {/* Per-App Breakdown Cards (Customer, Seller, Rider) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {['customer', 'seller', 'delivery'].map((key) => {
          const meta = APP_META[key];
          const s = summaryByApp[key] || {};
          const rel = data?.releases?.[key];
          return (
            <div
              key={key}
              className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 ${meta.accentBorder}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <p className="text-[11px] text-slate-500 font-semibold mt-1">
                    Latest: v{rel?.versionName || '1.0.0'} (Release #{rel?.releaseNumber || 1})
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {s.onlineNow || 0} Online
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center pt-2 border-t border-slate-100">
                <div>
                  <div className="text-sm font-black text-slate-900 tabular-nums">{s.totalDownloads || 0}</div>
                  <div className="text-[10px] font-bold text-slate-500">Downloads</div>
                </div>
                <div>
                  <div className="text-sm font-black text-slate-900 tabular-nums">{s.uniqueDownloadIps || 0}</div>
                  <div className="text-[10px] font-bold text-slate-500">Unique IPs</div>
                </div>
                <div>
                  <div className="text-sm font-black text-amber-700 tabular-nums">{s.outdatedDevices || 0}</div>
                  <div className="text-[10px] font-bold text-slate-500">Outdated</div>
                </div>
                <div>
                  <div className="text-sm font-black text-rose-600 tabular-nums">{s.failedPasswords || 0}</div>
                  <div className="text-[10px] font-bold text-slate-500">Wrong Pass</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
        {[
          { id: 'devices', label: `Devices, Online & Outdated (${allDevices.length})`, icon: Smartphone },
          { id: 'downloads', label: `Downloads & IPs (${downloadsByIp.length})`, icon: Download },
          { id: 'users', label: `Multi-Device Users (${userMultiDevice.length})`, icon: Users },
          { id: 'auth', label: `Login & Wrong Password Logs (${authLogs.length})`, icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-12 flex flex-col items-center justify-center gap-3 border border-slate-200">
          <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-slate-500">Loading real-time app telemetry...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: DEVICES, ONLINE STATUS, INSTALLED & OUTDATED TRACKING */}
          {subTab === 'devices' && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                <div className="text-xs font-black text-slate-900">
                  Live IP / Phone Registry ({filteredDevices.length})
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: 'All Devices' },
                    { id: 'online', label: 'Online Only' },
                    { id: 'installed', label: 'App Installed' },
                    { id: 'outdated', label: 'Not Updated Yet' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setDeviceSubFilter(f.id)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                        deviceSubFilter === f.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredDevices.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 font-semibold">
                  No devices match this filter yet. Devices register automatically when users open Customer, Seller, or Rider apps.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredDevices.map((dev) => {
                    const meta = APP_META[dev.appKey] || APP_META.customer;
                    return (
                      <div
                        key={dev._id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/60"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>

                            {dev.isOnline ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                                Online Now
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                <WifiOff className="w-3 h-3" />
                                Last seen: {dev.lastSeenLabel || formatDateTime(dev.lastSeenAt)}
                              </span>
                            )}

                            {dev.isAppInstalled || dev.platform === 'android_apk' ? (
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black">
                                APK Installed • v{dev.installedVersionName || '1.0'} (R#{dev.appliedReleaseNumber || 1})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                Web Browser
                              </span>
                            )}

                            {dev.isOutdated && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black">
                                <AlertTriangle className="w-3 h-3" />
                                Outdated since {dev.outdatedSinceLabel} ({formatDateTime(dev.outdatedSince)})
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                            <span className="font-black text-slate-900 flex items-center gap-1">
                              <Globe className="w-3.5 h-3.5 text-slate-400" />
                              IP: {dev.ipAddress}
                            </span>
                            <span className="font-bold text-slate-700">{dev.deviceName}</span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              ID: {dev.deviceId}
                            </span>
                          </div>

                          {dev.isOutdated && dev.updateGapReason && (
                            <p className="text-[11px] font-bold text-amber-700">
                              Pending Update: {dev.updateGapReason}
                            </p>
                          )}

                          {Array.isArray(dev.ipHistory) && dev.ipHistory.length > 1 && (
                            <p className="text-[11px] text-slate-500">
                              Previous IPs: {dev.ipHistory.join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="lg:text-right space-y-1 shrink-0 bg-slate-50 lg:bg-transparent p-3 lg:p-0 rounded-2xl border lg:border-0 border-slate-100">
                          {dev.user ? (
                            <>
                              <div className="text-xs font-black text-slate-900">
                                {dev.user.name} ({dev.user.role})
                              </div>
                              <div className="text-[11px] text-slate-600 font-semibold">
                                {dev.user.phone || dev.user.email}
                              </div>
                            </>
                          ) : (
                            <div className="text-xs font-bold text-slate-400">Guest / Not Logged In</div>
                          )}

                          <div className="flex flex-wrap lg:justify-end gap-2 pt-1 text-[10px] font-extrabold">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                              Logins: {dev.loginCount || 0}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md ${
                                (dev.failedLoginCount || 0) > 0
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              Wrong Password/OTP: {dev.failedLoginCount || 0}
                            </span>
                          </div>
                          {dev.lastLoginAt && (
                            <div className="text-[10px] text-slate-400">
                              Last login: {formatDateTime(dev.lastLoginAt)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DOWNLOADS BY IP & CHRONOLOGICAL DOWNLOAD LOGS */}
          {subTab === 'downloads' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 font-black text-xs text-slate-900">
                  Downloads Grouped by IP Address ({downloadsByIp.length})
                </div>
                {downloadsByIp.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No APK downloads recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                    {downloadsByIp.map((row) => {
                      const meta = APP_META[row.appKey] || APP_META.customer;
                      return (
                        <div key={row.key} className="p-4 flex items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="font-black text-xs text-slate-900">{row.ipAddress}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 font-semibold truncate">
                              {row.deviceName} • Devices: {row.deviceIds.length}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Last download: {formatDateTime(row.lastDownloadAt)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 font-black text-xs">
                              {row.downloadCount}x
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 font-black text-xs text-slate-900">
                  Recent APK Download Events ({recentDownloads.length})
                </div>
                {recentDownloads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No download events yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                    {recentDownloads.map((ev) => {
                      const meta = APP_META[ev.appKey] || APP_META.customer;
                      return (
                        <div key={ev._id} className="p-4 flex items-center justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="text-xs font-black text-slate-900">{ev.ipAddress}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {ev.source}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 truncate">
                              {ev.deviceName} {ev.versionName ? `• v${ev.versionName}` : ''}
                              {ev.user?.name ? ` • User: ${ev.user.name}` : ''}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 shrink-0">
                            {formatDateTime(ev.createdAt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: MULTI-DEVICE / MULTI-IP PER USER ID */}
          {subTab === 'users' && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 font-black text-xs text-slate-900">
                User IDs Logged In Across IPs &amp; Devices ({userMultiDevice.length})
              </div>
              {userMultiDevice.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No user login telemetry recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {userMultiDevice.map((u) => {
                    const expanded = expandedUserId === u.userId;
                    return (
                      <div key={u.userId} className="p-4 sm:p-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-black text-sm text-slate-900">{u.name}</span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase">
                                {u.role}
                              </span>
                              {u.onlineDeviceCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                  {u.onlineDeviceCount} Online
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 font-semibold">
                              {u.email} {u.phone ? `• ${u.phone}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-800 text-[11px] font-black">
                              {u.uniqueDeviceCount} Devices
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-blue-50 text-blue-800 text-[11px] font-black">
                              {u.uniqueIpCount} IPs
                            </span>
                            <span className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-black">
                              Wrong Pass: {u.failedPasswordCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => setExpandedUserId(expanded ? null : u.userId)}
                              className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{expanded ? 'Hide IPs' : 'View IPs'}</span>
                              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                            {u.sessions.map((s, idx) => {
                              const meta = APP_META[s.appKey] || APP_META.customer;
                              return (
                                <div
                                  key={`${s.deviceId}-${idx}`}
                                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase border ${meta.badgeClass}`}>
                                      {meta.label}
                                    </span>
                                    <span className={`text-[10px] font-black ${s.isOnline ? 'text-emerald-700' : 'text-slate-500'}`}>
                                      {s.isOnline ? '● Online' : `Last seen ${formatDateTime(s.lastSeenAt)}`}
                                    </span>
                                  </div>
                                  <div className="font-black text-slate-900">
                                    IP: {s.ipAddress} • {s.deviceName}
                                  </div>
                                  <div className="text-[10px] text-slate-500 flex flex-wrap gap-3">
                                    <span>Last login: {formatDateTime(s.lastLoginAt)}</span>
                                    <span>Wrong Pass: {s.failedLoginCount}</span>
                                    {s.isOutdated && <span className="text-rose-600 font-black">Outdated APK</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LOGIN & WRONG PASSWORD / OTP LOGS */}
          {subTab === 'auth' && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 font-black text-xs text-slate-900">
                Chronological Login &amp; Failed Password Attempts ({authLogs.length})
              </div>
              {authLogs.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No authentication logs recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                  {authLogs.map((log) => {
                    const meta = APP_META[log.appKey] || APP_META.customer;
                    const isFailed = log.eventType === 'login_failed' || log.eventType === 'otp_failed';
                    return (
                      <div key={log._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                isFailed
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {log.eventType.replace(/_/g, ' ')}
                            </span>
                            <span className="text-xs font-black text-slate-900">
                              IP: {log.ipAddress}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 font-bold truncate">
                            {log.user?.name ? `${log.user.name} • ` : ''}
                            {log.identifier || 'Unknown identifier'}
                            {log.reason ? ` — ${log.reason}` : ''}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {log.deviceName} • Device ID: {log.deviceId}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AppTelemetry;
