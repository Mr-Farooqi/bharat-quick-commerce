const AppDownloadEvent = require('../models/AppDownloadEvent');
const AppDeviceSession = require('../models/AppDeviceSession');
const AppAuthLog = require('../models/AppAuthLog');
const AppRelease = require('../models/AppRelease');
const {
  getClientIp,
  inferAppKey,
  getDeviceIdFromReq,
  extractUserIdFromAuthHeader,
  upsertDeviceSession,
  recordAppDownload,
} = require('../utils/telemetryHelper');

const ONLINE_WINDOW_MS = 95 * 1000;

function formatDurationSince(dateValue) {
  if (!dateValue) return 'Unknown';
  const diffMs = Math.max(0, Date.now() - new Date(dateValue).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

// @desc    Record an APK download / update download event (Customer / Seller / Delivery)
// @route   POST /api/telemetry/download
// @access  Public
exports.trackAppDownload = async (req, res, next) => {
  try {
    const event = await recordAppDownload(req, req.body || {});
    res.status(201).json({
      success: true,
      eventId: event._id,
      ipAddress: event.ipAddress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record live device heartbeat, installed version, and online status
// @route   POST /api/telemetry/heartbeat
// @access  Public
exports.trackDeviceHeartbeat = async (req, res, next) => {
  try {
    const appKey = inferAppKey(req, 'customer');
    const deviceId = getDeviceIdFromReq(req);
    const ipAddress = getClientIp(req);
    const userId = extractUserIdFromAuthHeader(req) || req.body?.userId || null;

    const session = await upsertDeviceSession({
      appKey,
      deviceId,
      ipAddress,
      userAgent: req.headers['user-agent'] || '',
      platformHint: req.body?.platform || req.headers['x-bb-platform'] || '',
      deviceNameHint: req.body?.deviceName || '',
      isAppInstalled: Boolean(req.body?.isAppInstalled),
      installedVersionCode: req.body?.versionCode,
      installedVersionName: req.body?.versionName,
      appliedReleaseNumber: req.body?.releaseNumber,
      userId,
      isOnline: req.body?.isOnline !== false,
    });

    res.json({
      success: true,
      deviceId,
      ipAddress,
      isOnline: session?.isOnline ?? true,
      lastSeenAt: session?.lastSeenAt || new Date(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin telemetry dashboard: Downloads, IPs, Users, Wrong Passwords, Multi-Device, Outdated Apps, Online & Last Seen
// @route   GET /api/admin/telemetry
// @access  Private (Admin only)
exports.getAdminAppTelemetry = async (req, res, next) => {
  try {
    const appFilter = ['customer', 'seller', 'delivery'].includes(req.query.appKey)
      ? req.query.appKey
      : 'all';
    const search = String(req.query.search || '').trim().toLowerCase();

    const appQuery = appFilter === 'all' ? {} : { appKey: appFilter };

    const [releases, downloadEvents, rawDevices, rawAuthLogs] = await Promise.all([
      AppRelease.find({}).lean(),
      AppDownloadEvent.find(appQuery)
        .populate('user', 'name email phone role')
        .sort({ createdAt: -1 })
        .limit(400)
        .lean(),
      AppDeviceSession.find(appQuery)
        .populate('user', 'name email phone role isActive')
        .sort({ lastSeenAt: -1 })
        .limit(500)
        .lean(),
      AppAuthLog.find(appQuery)
        .populate('user', 'name email phone role')
        .sort({ createdAt: -1 })
        .limit(400)
        .lean(),
    ]);

    const releaseMap = {};
    for (const rel of releases) {
      releaseMap[rel.appKey] = rel;
    }

    const nowMs = Date.now();

    // Enrich devices with live online state + outdated version detection
    const enrichedDevices = rawDevices.map((dev) => {
      const rel = releaseMap[dev.appKey] || {};
      const latestVerCode = Number(rel.versionCode || 0);
      const latestVerName = rel.versionName || '1.0.0';
      const latestRelNum = Number(rel.releaseNumber || 1);

      const devVerCode = Number(dev.installedVersionCode || 0);
      const devRelNum = Number(dev.appliedReleaseNumber || 1);

      const lastSeenMs = dev.lastSeenAt ? new Date(dev.lastSeenAt).getTime() : 0;
      const isOnlineLive = Boolean(dev.isOnline && nowMs - lastSeenMs <= ONLINE_WINDOW_MS);

      let isOutdated = false;
      let updateGapReason = '';
      if (dev.isAppInstalled || dev.platform === 'android_apk') {
        if (rel.updateMode === 'apk' && latestVerCode > 0 && devVerCode > 0 && devVerCode < latestVerCode) {
          isOutdated = true;
          updateGapReason = `APK v${dev.installedVersionName || devVerCode} -> Latest v${latestVerName} (code ${latestVerCode})`;
        } else if (latestRelNum > 1 && devRelNum < latestRelNum) {
          isOutdated = true;
          updateGapReason = `Release #${devRelNum} -> Latest #${latestRelNum}`;
        }
      }

      const outdatedSince = isOutdated
        ? rel.triggeredAt || dev.lastUpdatedAt || dev.firstInstalledAt || dev.createdAt
        : null;

      return {
        ...dev,
        isOnline: isOnlineLive,
        lastSeenLabel: formatDurationSince(dev.lastSeenAt),
        latestVersionCode: latestVerCode,
        latestVersionName: latestVerName,
        latestReleaseNumber: latestRelNum,
        isOutdated,
        updateGapReason,
        outdatedSince,
        outdatedSinceLabel: outdatedSince ? formatDurationSince(outdatedSince) : '',
      };
    });

    // Aggregate per-app & global summary across ALL 3 apps
    const summaryByApp = {
      customer: {
        appKey: 'customer',
        appName: 'Customer App',
        totalDownloads: 0,
        uniqueDownloadIps: 0,
        installedDevices: 0,
        onlineNow: 0,
        outdatedDevices: 0,
        totalLogins: 0,
        failedPasswords: 0,
      },
      seller: {
        appKey: 'seller',
        appName: 'Seller App',
        totalDownloads: 0,
        uniqueDownloadIps: 0,
        installedDevices: 0,
        onlineNow: 0,
        outdatedDevices: 0,
        totalLogins: 0,
        failedPasswords: 0,
      },
      delivery: {
        appKey: 'delivery',
        appName: 'Rider App',
        totalDownloads: 0,
        uniqueDownloadIps: 0,
        installedDevices: 0,
        onlineNow: 0,
        outdatedDevices: 0,
        totalLogins: 0,
        failedPasswords: 0,
      },
    };

    const dlIpSets = {
      customer: new Set(),
      seller: new Set(),
      delivery: new Set(),
    };

    // Group downloads by appKey + ipAddress
    const downloadIpMap = new Map();
    for (const ev of downloadEvents) {
      if (summaryByApp[ev.appKey]) {
        summaryByApp[ev.appKey].totalDownloads += 1;
        if (ev.ipAddress) dlIpSets[ev.appKey].add(ev.ipAddress);
      }
      const key = `${ev.appKey}::${ev.ipAddress || 'unknown'}`;
      if (!downloadIpMap.has(key)) {
        downloadIpMap.set(key, {
          key,
          appKey: ev.appKey,
          ipAddress: ev.ipAddress || 'unknown',
          downloadCount: 0,
          firstDownloadAt: ev.createdAt,
          lastDownloadAt: ev.createdAt,
          deviceName: ev.deviceName,
          platform: ev.platform,
          versionName: ev.versionName,
          deviceIds: [],
          lastUser: ev.user || null,
        });
      }
      const row = downloadIpMap.get(key);
      row.downloadCount += 1;
      if (ev.deviceId && !row.deviceIds.includes(ev.deviceId)) {
        row.deviceIds.push(ev.deviceId);
      }
      if (new Date(ev.createdAt) < new Date(row.firstDownloadAt)) {
        row.firstDownloadAt = ev.createdAt;
      }
    }

    for (const k of ['customer', 'seller', 'delivery']) {
      summaryByApp[k].uniqueDownloadIps = dlIpSets[k].size;
    }

    for (const dev of enrichedDevices) {
      const bucket = summaryByApp[dev.appKey];
      if (!bucket) continue;
      if (dev.isAppInstalled || dev.platform === 'android_apk') bucket.installedDevices += 1;
      if (dev.isOnline) bucket.onlineNow += 1;
      if (dev.isOutdated) bucket.outdatedDevices += 1;
    }

    for (const log of rawAuthLogs) {
      const bucket = summaryByApp[log.appKey];
      if (!bucket) continue;
      if (['login_success', 'otp_success', 'register'].includes(log.eventType)) {
        bucket.totalLogins += 1;
      }
      if (['login_failed', 'otp_failed'].includes(log.eventType)) {
        bucket.failedPasswords += 1;
      }
    }

    // Build User Multi-IP & Multi-Device breakdown
    const userMap = new Map();
    const ensureUserRow = (userObj) => {
      if (!userObj?._id) return null;
      const uid = String(userObj._id);
      if (!userMap.has(uid)) {
        userMap.set(uid, {
          userId: uid,
          name: userObj.name || 'Unknown',
          email: userObj.email || '',
          phone: userObj.phone || '',
          role: userObj.role || 'customer',
          isActive: userObj.isActive !== false,
          deviceSet: new Set(),
          ipSet: new Set(),
          onlineDeviceCount: 0,
          totalLogins: 0,
          failedPasswordCount: 0,
          lastLoginAt: null,
          lastSeenAt: null,
          sessions: [],
        });
      }
      return userMap.get(uid);
    };

    for (const dev of enrichedDevices) {
      if (!dev.user?._id) continue;
      const uRow = ensureUserRow(dev.user);
      if (!uRow) continue;
      uRow.deviceSet.add(`${dev.appKey}:${dev.deviceId}`);
      if (dev.ipAddress && dev.ipAddress !== 'unknown') uRow.ipSet.add(dev.ipAddress);
      if (Array.isArray(dev.ipHistory)) {
        dev.ipHistory.forEach((ip) => {
          if (ip && ip !== 'unknown') uRow.ipSet.add(ip);
        });
      }
      if (dev.isOnline) uRow.onlineDeviceCount += 1;
      if (!uRow.lastSeenAt || (dev.lastSeenAt && new Date(dev.lastSeenAt) > new Date(uRow.lastSeenAt))) {
        uRow.lastSeenAt = dev.lastSeenAt;
      }
      if (!uRow.lastLoginAt || (dev.lastLoginAt && new Date(dev.lastLoginAt) > new Date(uRow.lastLoginAt))) {
        uRow.lastLoginAt = dev.lastLoginAt;
      }
      uRow.sessions.push({
        appKey: dev.appKey,
        deviceId: dev.deviceId,
        ipAddress: dev.ipAddress,
        deviceName: dev.deviceName,
        platform: dev.platform,
        isAppInstalled: dev.isAppInstalled,
        isOutdated: dev.isOutdated,
        isOnline: dev.isOnline,
        lastSeenAt: dev.lastSeenAt,
        lastLoginAt: dev.lastLoginAt,
        failedLoginCount: dev.failedLoginCount || 0,
      });
    }

    for (const log of rawAuthLogs) {
      if (!log.user?._id) continue;
      const uRow = ensureUserRow(log.user);
      if (!uRow) continue;
      if (log.deviceId) uRow.deviceSet.add(`${log.appKey}:${log.deviceId}`);
      if (log.ipAddress && log.ipAddress !== 'unknown') uRow.ipSet.add(log.ipAddress);
      if (['login_success', 'otp_success', 'register'].includes(log.eventType)) {
        uRow.totalLogins += 1;
      } else if (['login_failed', 'otp_failed'].includes(log.eventType)) {
        uRow.failedPasswordCount += 1;
      }
    }

    let userMultiDevice = Array.from(userMap.values())
      .map((u) => ({
        userId: u.userId,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        uniqueDeviceCount: u.deviceSet.size,
        uniqueIpCount: u.ipSet.size,
        ips: Array.from(u.ipSet),
        onlineDeviceCount: u.onlineDeviceCount,
        totalLogins: u.totalLogins,
        failedPasswordCount: u.failedPasswordCount,
        lastLoginAt: u.lastLoginAt,
        lastSeenAt: u.lastSeenAt,
        lastSeenLabel: formatDurationSince(u.lastSeenAt),
        sessions: u.sessions,
      }))
      .sort((a, b) => b.uniqueDeviceCount - a.uniqueDeviceCount || b.failedPasswordCount - a.failedPasswordCount);

    let downloadsByIp = Array.from(downloadIpMap.values());
    let filteredDevices = enrichedDevices;
    let filteredAuthLogs = rawAuthLogs;
    let filteredDownloads = downloadEvents;

    if (search) {
      const matches = (...vals) =>
        vals.filter(Boolean).some((v) => String(v).toLowerCase().includes(search));

      downloadsByIp = downloadsByIp.filter((d) =>
        matches(d.ipAddress, d.deviceName, d.appKey, d.lastUser?.name, d.lastUser?.email, d.lastUser?.phone)
      );
      filteredDownloads = filteredDownloads.filter((d) =>
        matches(d.ipAddress, d.deviceName, d.deviceId, d.appKey, d.user?.name, d.user?.email, d.user?.phone)
      );
      filteredDevices = filteredDevices.filter((d) =>
        matches(
          d.ipAddress,
          ...(d.ipHistory || []),
          d.deviceId,
          d.deviceName,
          d.appKey,
          d.user?.name,
          d.user?.email,
          d.user?.phone
        )
      );
      filteredAuthLogs = filteredAuthLogs.filter((l) =>
        matches(l.ipAddress, l.deviceId, l.deviceName, l.identifier, l.appKey, l.user?.name, l.user?.email, l.user?.phone, l.reason)
      );
      userMultiDevice = userMultiDevice.filter((u) =>
        matches(u.name, u.email, u.phone, u.role, ...(u.ips || []))
      );
    }

    const totals = Object.values(summaryByApp).reduce(
      (acc, cur) => ({
        totalDownloads: acc.totalDownloads + cur.totalDownloads,
        installedDevices: acc.installedDevices + cur.installedDevices,
        onlineNow: acc.onlineNow + cur.onlineNow,
        outdatedDevices: acc.outdatedDevices + cur.outdatedDevices,
        totalLogins: acc.totalLogins + cur.totalLogins,
        failedPasswords: acc.failedPasswords + cur.failedPasswords,
      }),
      {
        totalDownloads: 0,
        installedDevices: 0,
        onlineNow: 0,
        outdatedDevices: 0,
        totalLogins: 0,
        failedPasswords: 0,
      }
    );

    res.json({
      success: true,
      totals,
      summaryByApp,
      releases: releaseMap,
      downloadsByIp,
      recentDownloads: filteredDownloads,
      devices: filteredDevices,
      outdatedDevices: filteredDevices.filter((d) => d.isOutdated),
      userMultiDevice,
      authLogs: filteredAuthLogs,
      serverTime: nowMs,
    });
  } catch (error) {
    next(error);
  }
};
