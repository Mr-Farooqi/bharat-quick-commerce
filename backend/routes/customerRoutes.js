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
} = require('../controllers/customerController');
const { getPublicCustomerConfig } = require('../controllers/customerConfigController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public endpoints
router.get('/config', getPublicCustomerConfig);
router.get('/shops', getNearbyShops);
router.get('/products', getAllNearbyProducts);
router.get('/shops/:shopId/products', getShopProducts);
router.get('/categories', getCategories);

// Protected customer endpoints
router.post('/orders', protect, authorize('customer'), placeOrder);
router.get('/orders', protect, authorize('customer'), getCustomerOrders);
router.get('/orders/:id', protect, getOrderDetails);

module.exports = router;
