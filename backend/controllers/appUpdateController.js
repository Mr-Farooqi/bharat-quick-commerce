const AppRelease = require('../models/AppRelease');
const BroadcastNotification = require('../models/BroadcastNotification');

const DEFAULT_RELEASES = [
  {
    appKey: 'customer',
    appName: 'BharatBasket Customer App',
    versionCode: 42,
    versionName: '1.0.41',
    releaseNumber: 1,
    updateMode: 'instant_sync',
    apkUrl: 'https://bharat-customer.vercel.app/BharatBasket-Customer.apk',
    releaseNotes: 'Admin OTA update center & cleaner storefront.',
    forceUpdate: true,
  },
  {
    appKey: 'seller',
    appName: 'BharatBasket Shop App',
    versionCode: 8,
    versionName: '1.0.7',
    releaseNumber: 1,
    updateMode: 'instant_sync',
    apkUrl: 'https://bharat-seller.vercel.app/BharatBasket-Seller.apk',
    releaseNotes: 'Real-time store terminal & inventory sync.',
    forceUpdate: true,
  },
  {
    appKey: 'delivery',
    appName: 'BharatBasket Rider App',
    versionCode: 1,
    versionName: '1.0.0',
    releaseNumber: 1,
    updateMode: 'instant_sync',
    apkUrl: '',
    releaseNotes: 'Live trip alerts & delivery fleet sync.',
    forceUpdate: true,
  },
];

async function ensureDefaultReleases() {
  for (const def of DEFAULT_RELEASES) {
    await AppRelease.updateOne(
      { appKey: def.appKey },
      { $setOnInsert: def },
      { upsert: true }
    );
  }
}

// @desc    Public endpoint for Customer / Shop / Rider apps to check latest update trigger
// @route   GET /api/app-updates/:appKey
// @access  Public
exports.getLatestAppRelease = async (req, res, next) => {
  try {
    const { appKey } = req.params;
    if (!['customer', 'seller', 'delivery'].includes(appKey)) {
      return res.status(400).json({ success: false, message: 'Invalid appKey' });
    }

    await ensureDefaultReleases();
    const release = await AppRelease.findOne({ appKey }).lean();

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ success: true, release, serverTime: Date.now() });
  } catch (error) {
    next(error);
  }
};

// @desc    Get release state for all 3 apps (Admin Panel)
// @route   GET /api/admin/app-releases
// @access  Private (Admin only)
exports.getAllAppReleases = async (req, res, next) => {
  try {
    await ensureDefaultReleases();
    const releases = await AppRelease.find({}).sort({ appKey: 1 }).lean();
    // Order strictly: customer, seller, delivery
    const order = { customer: 0, seller: 1, delivery: 2 };
    releases.sort((a, b) => (order[a.appKey] ?? 9) - (order[b.appKey] ?? 9));

    res.json({ success: true, releases });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger an app update popup across all installed devices for an app
// @route   POST /api/admin/app-releases/:appKey/trigger
// @access  Private (Admin only)
exports.triggerAppUpdate = async (req, res, next) => {
  try {
    const { appKey } = req.params;
    if (!['customer', 'seller', 'delivery'].includes(appKey)) {
      return res.status(400).json({ success: false, message: 'Invalid appKey' });
    }

    await ensureDefaultReleases();
    const existing = await AppRelease.findOne({ appKey });

    const {
      updateMode = existing.updateMode,
      versionCode,
      versionName,
      apkUrl,
      releaseNotes,
      forceUpdate,
    } = req.body || {};

    existing.releaseNumber = (existing.releaseNumber || 1) + 1;
    existing.updateMode = updateMode === 'apk' ? 'apk' : 'instant_sync';

    if (versionCode !== undefined && versionCode !== null && !Number.isNaN(Number(versionCode))) {
      existing.versionCode = Number(versionCode);
    } else if (existing.updateMode === 'apk') {
      existing.versionCode = (existing.versionCode || 1) + 1;
    }

    if (versionName && String(versionName).trim()) {
      existing.versionName = String(versionName).trim();
    }

    if (apkUrl !== undefined) {
      existing.apkUrl = String(apkUrl).trim();
    }

    if (releaseNotes && String(releaseNotes).trim()) {
      existing.releaseNotes = String(releaseNotes).trim();
    }

    if (typeof forceUpdate === 'boolean') {
      existing.forceUpdate = forceUpdate;
    } else {
      existing.forceUpdate = true;
    }

    existing.triggeredAt = new Date();
    existing.triggeredBy = req.user?.name || req.user?.email || 'Super Admin';

    await existing.save();

    // Real-time Socket.io push to all connected devices
    const io = req.app.get('io');
    const releasePayload = { ...existing.toObject(), serverTime: Date.now() };
    if (io) {
      io.emit('appUpdateTriggered', releasePayload);
    }

    // Also broadcast a phone system notification when Customer App update is triggered
    if (appKey === 'customer') {
      try {
        const updateNotif = await BroadcastNotification.create({
          title: `New BharatBasket Update (v${existing.versionName})`,
          body: existing.releaseNotes || 'A new update is ready. Open BharatBasket to apply in seconds!',
          tag: 'App Update',
          sentBy: existing.triggeredBy || 'Super Admin',
        });
        if (io) {
          io.emit('adminNotification', updateNotif);
        }
      } catch (notifErr) {
        console.error('Failed to broadcast update notification:', notifErr.message);
      }
    }

    res.json({
      success: true,
      release: existing,
      serverTime: Date.now(),
      message: `Update popup triggered for ${existing.appName} (Release #${existing.releaseNumber})!`,
    });
  } catch (error) {
    next(error);
  }
};
