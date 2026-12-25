const jwt = require('jsonwebtoken');
const AppDownloadEvent = require('../models/AppDownloadEvent');
const AppDeviceSession = require('../models/AppDeviceSession');
const AppAuthLog = require('../models/AppAuthLog');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_blinkit_production_2026_secure';

function normalizeIp(rawIp) {
  let ip = String(rawIp || '').trim();
  if (!ip) return 'unknown';
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  if (ip === '::1') {
    return '127.0.0.1';
  }
  return ip || 'unknown';
}

function getClientIp(req) {
  if (!req) return 'unknown';
  const fwd = req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'];
  if (fwd) return normalizeIp(fwd);
  return normalizeIp(req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress);
}

function getSocketIp(socket) {
  if (!socket) return 'unknown';
  const fwd = socket.handshake?.headers?.['x-forwarded-for'] || socket.handshake?.headers?.['x-real-ip'];
  if (fwd) return normalizeIp(fwd);
  return normalizeIp(socket.handshake?.address || socket.conn?.remoteAddress);
}

function parseDeviceSummary(userAgent = '', platformHint = '', deviceNameHint = '') {
  const ua = String(userAgent || '');
  const hint = String(deviceNameHint || '').trim();
  if (hint && hint !== 'Unknown Device') {
    return {
      deviceName: hint.slice(0, 80),
      platform: ['android_apk', 'mobile_web', 'desktop_web'].includes(platformHint)
        ? platformHint
        : /android/i.test(ua)
          ? 'mobile_web'
          : 'desktop_web',
    };
  }

  let platform = ['android_apk', 'mobile_web', 'desktop_web'].includes(platformHint)
    ? platformHint
    : 'unknown';

  if (platform === 'unknown') {
    if (/wv\)/i.test(ua) || /capacitor/i.test(ua)) platform = 'android_apk';
    else if (/android|iphone|ipad|mobile/i.test(ua)) platform = 'mobile_web';
    else if (/windows|macintosh|linux/i.test(ua)) platform = 'desktop_web';
  }

  let osLabel = 'Device';
  if (/android/i.test(ua)) {
    const modelMatch = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|\))/i);
    const model = modelMatch?.[1]?.trim();
    osLabel = model && !/^(K|U|wv)$/i.test(model) ? `Android • ${model}` : 'Android Phone';
  } else if (/iphone/i.test(ua)) {
    osLabel = 'iPhone';
  } else if (/ipad/i.test(ua)) {
    osLabel = 'iPad';
  } else if (/windows/i.test(ua)) {
    osLabel = 'Windows PC';
  } else if (/macintosh/i.test(ua)) {
    osLabel = 'Mac';
  } else if (/linux/i.test(ua)) {
    osLabel = 'Linux';
  }

  const browser = /edg/i.test(ua)
    ? 'Edge'
    : /chrome|crios/i.test(ua)
      ? 'Chrome'
      : /firefox/i.test(ua)
        ? 'Firefox'
        : /safari/i.test(ua)
          ? 'Safari'
          : '';

  const label =
    platform === 'android_apk'
      ? `${osLabel} (APK)`
      : browser
        ? `${osLabel} • ${browser}`
        : osLabel;

  return {
    deviceName: label.slice(0, 80),
    platform,
  };
}

function inferAppKey(req, fallback = 'customer') {
  const raw = String(
    req?.body?.appKey ||
      req?.headers?.['x-bb-app-key'] ||
      req?.query?.appKey ||
      ''
  )
    .trim()
    .toLowerCase();
  if (['customer', 'seller', 'delivery'].includes(raw)) return raw;
  const role = String(req?.body?.requestedRole || req?.body?.role || '').toLowerCase();
  if (role === 'seller') return 'seller';
  if (role === 'delivery_partner' || role === 'delivery') return 'delivery';
  return ['customer', 'seller', 'delivery'].includes(fallback) ? fallback : 'customer';
}

function getDeviceIdFromReq(req) {
  const raw = String(
    req?.body?.deviceId ||
      req?.headers?.['x-bb-device-id'] ||
      req?.query?.deviceId ||
      ''
  ).trim();
  if (raw) return raw.slice(0, 80);
  const ip = getClientIp(req);
  return `ip-${ip.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
}

function extractUserIdFromAuthHeader(req) {
  try {
    if (req?.user?.id || req?.user?._id) return req.user.id || req.user._id;
    const auth = req?.headers?.authorization || '';
    if (auth.startsWith('Bearer ')) {
      const token = auth.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      return decoded?.id || null;
    }
  } catch {
    // ignore invalid/expired token in telemetry
  }
  return null;
}

async function upsertDeviceSession({
  appKey,
  deviceId,
  ipAddress,
  userAgent = '',
  platformHint = '',
  deviceNameHint = '',
  isAppInstalled,
  installedVersionCode,
  installedVersionName,
  appliedReleaseNumber,
  userId,
  isOnline,
  socketDelta = 0,
}) {
  if (!appKey || !deviceId) return null;

  const { deviceName, platform } = parseDeviceSummary(userAgent, platformHint, deviceNameHint);
  const now = new Date();

  let session = await AppDeviceSession.findOne({ appKey, deviceId });
  if (!session) {
    session = new AppDeviceSession({
      appKey,
      deviceId,
      ipAddress: ipAddress || 'unknown',
      ipHistory: ipAddress && ipAddress !== 'unknown' ? [ipAddress] : [],
      deviceName,
      userAgent: String(userAgent || '').slice(0, 300),
      platform,
      isAppInstalled: Boolean(isAppInstalled || platform === 'android_apk'),
      installedVersionCode: Number(installedVersionCode || 0) || 0,
      installedVersionName: String(installedVersionName || ''),
      appliedReleaseNumber: Number(appliedReleaseNumber || 1) || 1,
      firstInstalledAt: isAppInstalled || platform === 'android_apk' ? now : null,
      lastUpdatedAt: isAppInstalled || platform === 'android_apk' ? now : null,
      user: userId || null,
      isOnline: Boolean(isOnline),
      activeSocketCount: socketDelta > 0 ? socketDelta : 0,
      lastSeenAt: now,
    });
    await session.save();
    return session;
  }

  if (ipAddress && ipAddress !== 'unknown') {
    session.ipAddress = ipAddress;
    if (!Array.isArray(session.ipHistory)) session.ipHistory = [];
    if (!session.ipHistory.includes(ipAddress)) {
      session.ipHistory = [ipAddress, ...session.ipHistory].slice(0, 15);
    }
  }
  if (deviceName && deviceName !== 'Unknown Device') {
    session.deviceName = deviceName;
  }
  if (userAgent) {
    session.userAgent = String(userAgent).slice(0, 300);
  }
  if (platform && platform !== 'unknown') {
    if (session.platform !== 'android_apk' || platform === 'android_apk') {
      session.platform = platform;
    }
  }

  const nextInstallFlag = Boolean(isAppInstalled || platform === 'android_apk');
  if (nextInstallFlag && !session.isAppInstalled) {
    session.isAppInstalled = true;
    session.firstInstalledAt = session.firstInstalledAt || now;
    session.lastUpdatedAt = session.lastUpdatedAt || now;
  }

  const incomingVer = Number(installedVersionCode || 0) || 0;
  const incomingRel = Number(appliedReleaseNumber || 0) || 0;
  let versionChanged = false;

  if (incomingVer > 0 && incomingVer !== (session.installedVersionCode || 0)) {
    if (incomingVer > (session.installedVersionCode || 0)) {
      versionChanged = true;
    }
    session.installedVersionCode = incomingVer;
  }
  if (installedVersionName && String(installedVersionName).trim()) {
    session.installedVersionName = String(installedVersionName).trim();
  }
  if (incomingRel > 0 && incomingRel !== (session.appliedReleaseNumber || 1)) {
    if (incomingRel > (session.appliedReleaseNumber || 1)) {
      versionChanged = true;
    }
    session.appliedReleaseNumber = incomingRel;
  }
  if (versionChanged) {
    session.lastUpdatedAt = now;
  } else if (session.isAppInstalled && !session.lastUpdatedAt) {
    session.lastUpdatedAt = session.firstInstalledAt || session.createdAt || now;
  }

  if (userId) {
    session.user = userId;
  }

  if (socketDelta !== 0) {
    session.activeSocketCount = Math.max(0, (session.activeSocketCount || 0) + socketDelta);
  }
  if (typeof isOnline === 'boolean') {
    session.isOnline = isOnline || (session.activeSocketCount || 0) > 0;
  } else if (socketDelta !== 0) {
    session.isOnline = (session.activeSocketCount || 0) > 0;
  }

  session.lastSeenAt = now;
  await session.save();
  return session;
}

async function recordAppDownload(req, payload = {}) {
  const appKey = ['customer', 'seller', 'delivery'].includes(payload.appKey)
    ? payload.appKey
    : inferAppKey(req, 'customer');
  const ipAddress = getClientIp(req);
  const deviceId = String(payload.deviceId || getDeviceIdFromReq(req)).trim();
  const userAgent = String(req?.headers?.['user-agent'] || '');
  const { deviceName, platform } = parseDeviceSummary(
    userAgent,
    payload.platform,
    payload.deviceName
  );
  const userId = payload.userId || extractUserIdFromAuthHeader(req);
  const versionCode = Number(payload.versionCode || 0) || 0;
  const versionName = String(payload.versionName || '');

  const event = await AppDownloadEvent.create({
    appKey,
    ipAddress,
    deviceId,
    platform,
    deviceName,
    userAgent: userAgent.slice(0, 300),
    versionCode,
    versionName,
    source: String(payload.source || 'popup_download').slice(0, 40),
    user: userId || null,
  });

  await upsertDeviceSession({
    appKey,
    deviceId,
    ipAddress,
    userAgent,
    platformHint: platform,
    deviceNameHint: deviceName,
    isAppInstalled: true,
    installedVersionCode: versionCode,
    installedVersionName: versionName,
    userId,
    isOnline: true,
  });

  return event;
}

async function recordAuthAttempt({
  req,
  appKey: explicitAppKey,
  eventType,
  user = null,
  identifier = '',
  reason = '',
}) {
  try {
    const appKey = explicitAppKey || inferAppKey(req, 'customer');
    const ipAddress = getClientIp(req);
    const deviceId = getDeviceIdFromReq(req);
    const userAgent = String(req?.headers?.['user-agent'] || '');
    const { deviceName, platform } = parseDeviceSummary(
      userAgent,
      req?.body?.platform || req?.headers?.['x-bb-platform'],
      req?.body?.deviceName
    );
    const userId = user?._id || user?.id || null;

    await AppAuthLog.create({
      appKey,
      eventType,
      user: userId,
      identifier: String(identifier || user?.email || user?.phone || '').slice(0, 120),
      ipAddress,
      deviceId,
      deviceName,
      userAgent: userAgent.slice(0, 300),
      reason: String(reason || '').slice(0, 180),
    });

    const session = await upsertDeviceSession({
      appKey,
      deviceId,
      ipAddress,
      userAgent,
      platformHint: platform,
      deviceNameHint: deviceName,
      installedVersionCode: Number(req?.body?.versionCode || req?.headers?.['x-bb-version-code'] || 0) || 0,
      installedVersionName: String(req?.body?.versionName || req?.headers?.['x-bb-version-name'] || ''),
      appliedReleaseNumber: Number(req?.body?.releaseNumber || 0) || 0,
      userId,
      isOnline: true,
    });

    if (session) {
      if (eventType === 'login_success' || eventType === 'otp_success' || eventType === 'register') {
        session.lastLoginAt = new Date();
        session.loginCount = (session.loginCount || 0) + 1;
        if (userId) session.user = userId;
      } else if (eventType === 'login_failed' || eventType === 'otp_failed') {
        session.lastFailedLoginAt = new Date();
        session.failedLoginCount = (session.failedLoginCount || 0) + 1;
      }
      await session.save();
    }
  } catch (err) {
    console.warn('[Telemetry] Auth log warning:', err.message);
  }
}

module.exports = {
  normalizeIp,
  getClientIp,
  getSocketIp,
  parseDeviceSummary,
  inferAppKey,
  getDeviceIdFromReq,
  extractUserIdFromAuthHeader,
  upsertDeviceSession,
  recordAppDownload,
  recordAuthAttempt,
};
