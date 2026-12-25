const crypto = require('crypto');
const User = require('../models/User');
const Shop = require('../models/Shop');
const CustomerAppConfig = require('../models/CustomerAppConfig');
const OtpVerification = require('../models/OtpVerification');
const generateToken = require('../utils/generateToken');
const { sendOtpEmail, encryptSecret, decryptSecret } = require('../utils/sendOtpEmail');
const {
  cleanReferralInput,
  ensureUserReferralCode,
  linkReferralForCustomer,
} = require('../utils/referralHelper');
const { recordAuthAttempt } = require('../utils/telemetryHelper');

const OTP_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_blinkit_production_2026_secure';

function normalizePhoneLast10(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

function buildPhoneRegex(last10) {
  return new RegExp(`${last10.split('').join('\\D*')}$`);
}

function maskEmail(email) {
  const parts = String(email || '').trim().split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] || '*'}*@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, local.length - 2))}${local.slice(-1)}@${domain}`;
}

function maskPhone(last10) {
  return `+91 ${last10.slice(0, 2)}******${last10.slice(-2)}`;
}

function hashOtp(scopeKey, otp) {
  return crypto
    .createHash('sha256')
    .update(`${String(scopeKey)}:${String(otp)}:${OTP_SECRET}`)
    .digest('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

// @desc    Register a new user (Customer or Seller)
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, shopName, shopAddress, shopPhone, referralCode } = req.body;

    // Validate email uniqueness
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Restrict direct admin creation via public register endpoint
    const userRole = (role === 'admin') ? 'customer' : (role || 'customer');

    // Enforce Single Seller vs Multiple Seller toggle configured by Admin
    if (userRole === 'seller') {
      const appConfig = await CustomerAppConfig.findOne({ configKey: 'main' }).lean();
      const sellerMode = appConfig?.sellerMode || 'single';
      if (sellerMode === 'single') {
        return res.status(403).json({
          success: false,
          message: 'Single Seller mode is active. New seller registration is currently disabled by Admin.',
        });
      }
    }

    const cleanPhone = normalizePhoneLast10(phone) || String(phone || '').trim();

    const user = await User.create({
      name,
      email,
      password,
      phone: cleanPhone,
      role: userRole,
    });

    if (userRole === 'customer') {
      await ensureUserReferralCode(user);
      if (referralCode) {
        try {
          await linkReferralForCustomer(user, referralCode);
        } catch (refErr) {
          console.warn('[Referral] Signup link warning:', refErr.message);
        }
      }
    }

    // If registering as a seller, create initial pending shop profile
    let shop = null;
    if (userRole === 'seller' && shopName) {
      shop = await Shop.create({
        name: shopName,
        owner: user._id,
        phone: shopPhone || phone || '0000000000',
        address: shopAddress || {
          street: 'Market Complex, Main Road',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110001',
        },
        isApproved: false, // Must be approved by Super Admin
      });
    }

    const token = generateToken(user._id, user.role);

    recordAuthAttempt({
      req,
      eventType: 'register',
      user,
      identifier: user.email || user.phone,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      shop: shop ? { id: shop._id, name: shop.name, isApproved: shop.isApproved } : null,
      message: userRole === 'seller'
        ? 'Seller account created! Your shop profile is submitted for Admin approval.'
        : 'Account created successfully!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password, requestedRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check user exists with password included
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      await recordAuthAttempt({
        req,
        eventType: 'login_failed',
        identifier: email,
        reason: 'Account not found',
      });
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      await recordAuthAttempt({
        req,
        eventType: 'login_failed',
        user,
        identifier: email,
        reason: 'Wrong password',
      });
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.isActive === false) {
      await recordAuthAttempt({
        req,
        eventType: 'login_failed',
        user,
        identifier: email,
        reason: 'Account blocked by Admin',
      });
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked by Admin. Please contact support.',
      });
    }

    // Role verification (if user logs into Admin portal, verify role is admin)
    if (requestedRole && user.role !== requestedRole) {
      await recordAuthAttempt({
        req,
        eventType: 'login_failed',
        user,
        identifier: email,
        reason: `Role mismatch (${user.role} vs ${requestedRole})`,
      });
      return res.status(403).json({
        success: false,
        message: `Unauthorized portal access. You are registered as '${user.role}', not '${requestedRole}'.`,
      });
    }

    await recordAuthAttempt({
      req,
      eventType: 'login_success',
      user,
      identifier: email,
    });

    let shop = null;
    if (user.role === 'seller') {
      shop = await Shop.findOne({ owner: user._id });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        addresses: user.addresses,
      },
      shop: shop ? {
        id: shop._id,
        name: shop.name,
        isApproved: shop.isApproved,
        isOpen: shop.isOpen,
      } : null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (user && user.role === 'customer' && !user.referralCode) {
      await ensureUserReferralCode(user);
    }
    let shop = null;
    if (user.role === 'seller') {
      shop = await Shop.findOne({ owner: user._id });
    }

    res.json({
      success: true,
      user,
      shop,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user addresses
// @route   POST /api/auth/addresses
// @access  Private
exports.addAddress = async (req, res, next) => {
  try {
    const {
      label,
      fullAddress,
      city,
      pincode,
      contactPhone,
      deliveryInstructions,
      coordinates,
      isDefault,
      isGps,
    } = req.body;
    const user = await User.findById(req.user.id);

    if (!String(fullAddress || '').trim()) {
      return res.status(400).json({ success: false, message: 'Full delivery address is required' });
    }

    if (isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    user.addresses.push({
      label: label || 'Home',
      fullAddress: String(fullAddress).trim(),
      city: String(city || '').trim(),
      pincode: String(pincode || '').trim(),
      contactPhone: String(contactPhone || user.phone || '').trim(),
      deliveryInstructions: String(deliveryInstructions || '').trim().slice(0, 300),
      isGps: Boolean(isGps),
      coordinates: coordinates || [77.2090, 28.6139],
      isDefault: isDefault || user.addresses.length === 0,
    });

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
      message: 'Address added successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update logged-in user's profile (name, phone)
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    await user.save();

    res.json({
      success: true,
      user,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a saved address
// @route   DELETE /api/auth/addresses/:addressId
// @access  Private
exports.deleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.addresses = (user.addresses || []).filter(
      (addr) => String(addr._id) !== String(addressId)
    );
    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    res.json({
      success: true,
      addresses: user.addresses,
      message: 'Address removed successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 1: Look up Customer by mobile number & send 6-digit OTP to their registered email
// @route   POST /api/auth/customer-otp/request
// @access  Public
exports.requestCustomerEmailOtp = async (req, res, next) => {
  try {
    const last10 = normalizePhoneLast10(req.body?.phone);
    if (!last10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    const user = await User.findOne({
      role: 'customer',
      phone: { $regex: buildPhoneRegex(last10) },
    }).select('+loginOtpHash +loginOtpExpires +loginOtpAttempts');

    if (!user) {
      return res.json({
        success: true,
        needsRegistration: true,
        phone: last10,
        maskedPhone: maskPhone(last10),
        message: 'New mobile number. Please enter your name and email to receive OTP.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked by Admin. Please contact support.',
      });
    }

    if (!user.email) {
      return res.status(400).json({
        success: false,
        message: 'No email address linked to this mobile number.',
      });
    }

    const otp = generateSixDigitOtp();
    user.loginOtpHash = hashOtp(last10, otp);
    user.loginOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.loginOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });

    const maskedPhone = maskPhone(last10);
    let mailResult;
    try {
      mailResult = await sendOtpEmail({
        to: user.email,
        name: user.name,
        otp,
        maskedPhone,
      });
    } catch (mailErr) {
      return res.status(mailErr.statusCode || 502).json({
        success: false,
        message: mailErr.message || 'Could not send OTP email. Please try again.',
      });
    }

    if (!mailResult.sent) {
      return res.status(503).json({
        success: false,
        needsEmailConfig: true,
        message:
          'Email OTP service is not configured yet. Please configure Sender Email in Admin Panel -> Email OTP Setup.',
      });
    }

    res.json({
      success: true,
      needsRegistration: false,
      phone: last10,
      maskedPhone,
      maskedEmail: maskEmail(user.email),
      message: `6-digit OTP sent to ${maskEmail(user.email)}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 1B (New Customer): Save Name + Email with mobile number & send 6-digit OTP to Email
// @route   POST /api/auth/customer-otp/register-request
// @access  Public
exports.requestCustomerSignupEmailOtp = async (req, res, next) => {
  try {
    const last10 = normalizePhoneLast10(req.body?.phone);
    const cleanName = String(req.body?.name || '').trim();
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const rawPassword = String(req.body?.password || '').trim();
    const cleanRefCode = cleanReferralInput(req.body?.referralCode);

    if (!last10) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile number is required.' });
    }
    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your full name.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (rawPassword && rawPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const existingByEmail = await User.findOne({ email: cleanEmail });
    if (existingByEmail) {
      if (existingByEmail.role !== 'customer') {
        return res.status(400).json({
          success: false,
          message: `This email is already registered as a ${existingByEmail.role}.`,
        });
      }
      if (existingByEmail.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'This account has been blocked by Admin.',
        });
      }
      const existingLast10 = normalizePhoneLast10(existingByEmail.phone);
      if (existingLast10 && existingLast10 !== last10) {
        return res.status(400).json({
          success: false,
          message: `This email is already linked to mobile ${maskPhone(existingLast10)}. Please login with that number.`,
        });
      }

      // Same customer without saved phone or matching phone -> link & send OTP
      const otp = generateSixDigitOtp();
      existingByEmail.name = cleanName || existingByEmail.name;
      existingByEmail.phone = last10;
      if (rawPassword) {
        existingByEmail.password = rawPassword;
      }
      existingByEmail.loginOtpHash = hashOtp(last10, otp);
      existingByEmail.loginOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
      existingByEmail.loginOtpAttempts = 0;
      await existingByEmail.save({ validateBeforeSave: !rawPassword ? false : true });

      let mailResult;
      try {
        mailResult = await sendOtpEmail({
          to: existingByEmail.email,
          name: existingByEmail.name,
          otp,
          maskedPhone: maskPhone(last10),
        });
      } catch (mailErr) {
        return res.status(mailErr.statusCode || 502).json({
          success: false,
          message: mailErr.message || 'Could not send OTP email. Please try again.',
        });
      }
      if (!mailResult.sent) {
        return res.status(503).json({
          success: false,
          needsEmailConfig: true,
          message:
            'Email OTP service is not configured yet. Please configure Sender Email in Admin Panel -> Email OTP Setup.',
        });
      }

      return res.json({
        success: true,
        phone: last10,
        maskedPhone: maskPhone(last10),
        maskedEmail: maskEmail(existingByEmail.email),
        message: `6-digit OTP sent to ${maskEmail(existingByEmail.email)}`,
      });
    }

    const otp = generateSixDigitOtp();
    await OtpVerification.findOneAndUpdate(
      { phone: last10 },
      {
        phone: last10,
        name: cleanName,
        email: cleanEmail,
        encryptedPassword: rawPassword ? encryptSecret(rawPassword) : '',
        referralCode: cleanRefCode,
        otpHash: hashOtp(last10, otp),
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { upsert: true, new: true }
    );

    let mailResult;
    try {
      mailResult = await sendOtpEmail({
        to: cleanEmail,
        name: cleanName,
        otp,
        maskedPhone: maskPhone(last10),
      });
    } catch (mailErr) {
      return res.status(mailErr.statusCode || 502).json({
        success: false,
        message: mailErr.message || 'Could not send OTP email. Please try again.',
      });
    }

    if (!mailResult.sent) {
      return res.status(503).json({
        success: false,
        needsEmailConfig: true,
        message:
          'Email OTP service is not configured yet. Please configure Sender Email in Admin Panel -> Email OTP Setup.',
      });
    }

    res.json({
      success: true,
      phone: last10,
      maskedPhone: maskPhone(last10),
      maskedEmail: maskEmail(cleanEmail),
      message: `6-digit OTP sent to ${maskEmail(cleanEmail)}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Step 2: Verify 6-digit Email OTP and log in Customer
// @route   POST /api/auth/customer-otp/verify
// @access  Public
exports.verifyCustomerEmailOtp = async (req, res, next) => {
  try {
    const last10 = normalizePhoneLast10(req.body?.phone);
    const otp = String(req.body?.otp || '').replace(/\D/g, '');

    if (!last10 || otp.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the 6-digit OTP sent to your email.',
      });
    }

    const expectedHash = hashOtp(last10, otp);
    let user = await User.findOne({
      role: 'customer',
      phone: { $regex: buildPhoneRegex(last10) },
    }).select('+loginOtpHash +loginOtpExpires +loginOtpAttempts');

    if (user) {
      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'Your account has been blocked by Admin. Please contact support.',
        });
      }
      if (!user.loginOtpHash || !user.loginOtpExpires || user.loginOtpExpires.getTime() < Date.now()) {
        return res.status(400).json({
          success: false,
          message: 'OTP expired or not requested. Please tap Resend OTP.',
        });
      }
      if ((user.loginOtpAttempts || 0) >= 5) {
        user.loginOtpHash = undefined;
        user.loginOtpExpires = undefined;
        await user.save({ validateBeforeSave: false });
        return res.status(429).json({
          success: false,
          message: 'Too many invalid attempts. Please request a new OTP.',
        });
      }
      if (user.loginOtpHash !== expectedHash) {
        user.loginOtpAttempts = (user.loginOtpAttempts || 0) + 1;
        await user.save({ validateBeforeSave: false });
        await recordAuthAttempt({
          req,
          appKey: 'customer',
          eventType: 'otp_failed',
          user,
          identifier: last10,
          reason: 'Invalid 6-digit OTP',
        });
        return res.status(400).json({
          success: false,
          message: 'Invalid OTP code. Please check your email and try again.',
        });
      }

      user.loginOtpHash = undefined;
      user.loginOtpExpires = undefined;
      user.loginOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
    } else {
      const pending = await OtpVerification.findOne({ phone: last10 });
      if (!pending || pending.expiresAt.getTime() < Date.now()) {
        return res.status(400).json({
          success: false,
          message: 'OTP expired or not found. Please request a new OTP.',
        });
      }
      if ((pending.attempts || 0) >= 5) {
        await OtpVerification.deleteOne({ _id: pending._id });
        return res.status(429).json({
          success: false,
          message: 'Too many invalid attempts. Please request a new OTP.',
        });
      }
      if (pending.otpHash !== expectedHash) {
        pending.attempts = (pending.attempts || 0) + 1;
        await pending.save();
        await recordAuthAttempt({
          req,
          appKey: 'customer',
          eventType: 'otp_failed',
          identifier: `${last10} (${pending.email})`,
          reason: 'Invalid signup OTP',
        });
        return res.status(400).json({
          success: false,
          message: 'Invalid OTP code. Please check your email and try again.',
        });
      }

      const plainPassword =
        (pending.encryptedPassword && decryptSecret(pending.encryptedPassword)) ||
        crypto.randomBytes(16).toString('hex');

      user = await User.create({
        name: pending.name,
        email: pending.email,
        password: plainPassword,
        phone: last10,
        role: 'customer',
      });
      await ensureUserReferralCode(user);
      if (pending.referralCode) {
        try {
          await linkReferralForCustomer(user, pending.referralCode);
        } catch (refErr) {
          console.warn('[Referral] OTP verify link warning:', refErr.message);
        }
      }
      await OtpVerification.deleteOne({ _id: pending._id });
    }

    await ensureUserReferralCode(user);
    await recordAuthAttempt({
      req,
      appKey: 'customer',
      eventType: 'otp_success',
      user,
      identifier: user.email || last10,
    });
    const token = generateToken(user._id, user.role);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        addresses: user.addresses || [],
        referralCode: user.referralCode || '',
        referredBy: user.referredBy || null,
        referralCount: user.referralCount || 0,
        walletBalance: user.walletBalance || 0,
        referralEarnings: user.referralEarnings || 0,
        freeDeliveryCredits: user.freeDeliveryCredits || 0,
        referralRewardGranted: Boolean(user.referralRewardGranted),
      },
      message: 'Verified & logged in successfully!',
    });
  } catch (error) {
    next(error);
  }
};
