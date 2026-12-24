const express = require('express');
const router = express.Router();
const {
  getNearbyShops,
  getShopProducts,
  getAllNearbyProducts,
  getCategories,
  placeOrder,
  getCustomerOrders,
  getOrderDetails,
  getCustomerReferralInfo,
  applyReferralCode,
} = require('../controllers/customerController');
const {
  getPublicCustomerConfig,
  getPublicAppLogo,
  getDynamicWebManifest,
} = require('../controllers/customerConfigController');
const {
  getCustomerSupportThread,
  sendCustomerSupportMessage,
  markCustomerSupportRead,
} = require('../controllers/supportController');
const { getCustomerNotifications } = require('../controllers/notificationController');
const { protect, optionalProtect, authorize } = require('../middleware/authMiddleware');

// Public endpoints
router.get('/config', getPublicCustomerConfig);
router.get('/logo/:appKey', getPublicAppLogo);
router.get('/manifest/:appKey', getDynamicWebManifest);
router.get('/shops', getNearbyShops);
router.get('/products', getAllNearbyProducts);
router.get('/shops/:shopId/products', getShopProducts);
router.get('/categories', getCategories);
router.get('/notifications', getCustomerNotifications);

// Customer Support Live Chat endpoints (works for both logged-in customers & guests)
router.get('/support', optionalProtect, getCustomerSupportThread);
router.post('/support/message', optionalProtect, sendCustomerSupportMessage);
router.post('/support/read', optionalProtect, markCustomerSupportRead);

// Protected customer endpoints
router.post('/orders', protect, authorize('customer'), placeOrder);
router.get('/orders', protect, authorize('customer'), getCustomerOrders);
router.get('/orders/:id', protect, getOrderDetails);
router.get('/referral-info', protect, authorize('customer'), getCustomerReferralInfo);
router.post('/apply-referral', protect, authorize('customer'), applyReferralCode);

module.exports = router;
