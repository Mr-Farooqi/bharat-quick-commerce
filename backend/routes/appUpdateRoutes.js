const express = require('express');
const router = express.Router();
const { getLatestAppRelease } = require('../controllers/appUpdateController');

router.get('/:appKey', getLatestAppRelease);

module.exports = router;
