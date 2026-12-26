const express = require('express');
const router = express.Router();
const {
  getMyShop,
  updateMyShop,
  getInventory,
  addToInventory,
  updateInventoryItem,
  deleteInventoryItem,
  createSellerCategoryRequest,
  updateSellerCategory,
  createSellerProductRequest,
  getSellerOrders,
  updateOrderStatus,
  getSellerStats,
} = require('../controllers/sellerController');
const {
  getSellerSupportThread,
  sendSellerSupportMessage,
  markSellerSupportRead,
} = require('../controllers/supportController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Strictly require Seller Role for all routes in this file
router.use(protect);
router.use(authorize('seller'));

router.get('/shop', getMyShop);
router.put('/shop', updateMyShop);

router.get('/stats', getSellerStats);

router.get('/inventory', getInventory);
router.post('/inventory', addToInventory);
router.put('/inventory/:id', updateInventoryItem);
router.delete('/inventory/:id', deleteInventoryItem);
router.post('/categories', createSellerCategoryRequest);
router.put('/categories/:id', updateSellerCategory);
router.post('/products/request', createSellerProductRequest);

router.get('/orders', getSellerOrders);
router.put('/orders/:id/status', updateOrderStatus);

router.get('/support', getSellerSupportThread);
router.post('/support/message', sendSellerSupportMessage);
router.post('/support/read', markSellerSupportRead);

module.exports = router;
