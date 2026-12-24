const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  addAddress,
  deleteAddress,
  requestCustomerEmailOtp,
  requestCustomerSignupEmailOtp,
  verifyCustomerEmailOtp,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/customer-otp/request', requestCustomerEmailOtp);
router.post('/customer-otp/register-request', requestCustomerSignupEmailOtp);
router.post('/customer-otp/verify', verifyCustomerEmailOtp);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/addresses', protect, addAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);

module.exports = router;
