const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllShops,
  updateShopStatus,
  getCategories,
  createCategory,
  deleteCategory,
  reviewCategoryRequest,
  getMasterProducts,
  createMasterProduct,
  reviewProductRequest,
  getSellerCatalogActivities,
  getAllOrders,
} = require('../controllers/adminController');
const {
  getAllAppReleases,
  triggerAppUpdate,
} = require('../controllers/appUpdateController');
const {
  getAdminCustomerConfig,
  updateCustomerConfig,
  resetCustomerConfig,
} = require('../controllers/customerConfigController');
const {
  getAllSupportTickets,
  replyToSupportTicket,
  updateSupportTicketStatus,
} = require('../controllers/supportController');
const {
  getAdminNotifications,
  sendBroadcastNotification,
  deleteBroadcastNotification,
} = require('../controllers/notificationController');
const {
  getAllUsers,
  getUserDetails,
  toggleUserBlock,
  deleteUser,
  impersonateUser,
} = require('../controllers/userManagementController');
const {
  getEmailSettings,
  saveEmailSettings,
  testEmailSettings,
} = require('../controllers/emailSettingsController');
const { getAdminAppTelemetry } = require('../controllers/telemetryController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Strictly require Admin Role for all routes in this file
router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/shops', getAllShops);
router.put('/shops/:id', updateShopStatus);
router.get('/seller-activities', getSellerCatalogActivities);

router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id/review', reviewCategoryRequest);
router.delete('/categories/:id', deleteCategory);

router.get('/products', getMasterProducts);
router.post('/products', createMasterProduct);
router.put('/products/:id/review', reviewProductRequest);

router.get('/orders', getAllOrders);

router.get('/app-releases', getAllAppReleases);
router.post('/app-releases/:appKey/trigger', triggerAppUpdate);

router.get('/customer-config', getAdminCustomerConfig);
router.put('/customer-config', updateCustomerConfig);
router.post('/customer-config/reset', resetCustomerConfig);

router.get('/support', getAllSupportTickets);
router.post('/support/:ticketId/reply', replyToSupportTicket);
router.put('/support/:ticketId/status', updateSupportTicketStatus);

router.get('/notifications', getAdminNotifications);
router.post('/notifications', sendBroadcastNotification);
router.delete('/notifications/:id', deleteBroadcastNotification);

router.get('/users', getAllUsers);
router.get('/users/:id', getUserDetails);
router.put('/users/:id/block', toggleUserBlock);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/impersonate', impersonateUser);

router.get('/email-settings', getEmailSettings);
router.put('/email-settings', saveEmailSettings);
router.post('/email-settings/test', testEmailSettings);

router.get('/telemetry', getAdminAppTelemetry);

module.exports = router;
