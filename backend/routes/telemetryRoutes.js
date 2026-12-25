const express = require('express');
const router = express.Router();
const {
  trackAppDownload,
  trackDeviceHeartbeat,
} = require('../controllers/telemetryController');

router.post('/download', trackAppDownload);
router.post('/heartbeat', trackDeviceHeartbeat);

module.exports = router;
