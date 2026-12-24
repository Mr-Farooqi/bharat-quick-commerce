const crypto = require('crypto');
const User = require('../models/User');
const { getOrCreateCustomerConfig } = require('../controllers/customerConfigController');

function cleanReferralInput(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
}

function buildPrefixFromName(name) {
  const letters = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (letters.length >= 2) return letters.slice(0, 2);
  return 'BB';
}

async function generateUniqueReferralCode(name) {
  const prefix = buildPrefixFromName(name);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
    const candidate = `${prefix}${suffix}`;
    // eslint-disable-next-line no-await-in-loop
    const exists = await User.exists({ referralCode: candidate });
    if (!exists) return candidate;
  }
  return `BB${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

/**
 * Ensure any customer document has a persistent unique referralCode.
 */
async function ensureUserReferralCode(user) {
  if (!user || user.role !== 'customer') return user?.referralCode || '';
  if (user.referralCode) return user.referralCode;
  user.referralCode = await generateUniqueReferralCode(user.name);
  await user.save({ validateBeforeSave: false });
  return user.referralCode;
}

/**
 * Apply reward amounts configured by Admin to referrer and referee.
 */
async function grantReferralRewardsNow(referrer, referee, config) {
  if (!referrer || !referee || referee.referralRewardGranted) {
    return { granted: false, referrerReward: 0, refereeReward: 0 };
  }

  const rewardType = config?.referralRewardType || 'wallet_cash';
  const referrerAmt = Math.max(0, Number(config?.referrerRewardAmount ?? 50) || 0);
  const refereeAmt = Math.max(0, Number(config?.refereeRewardAmount ?? 25) || 0);

  if (rewardType === 'free_delivery') {
    const refPasses = Math.max(1, Math.round(referrerAmt || 1));
    const friendPasses = Math.max(1, Math.round(refereeAmt || 1));
    referrer.freeDeliveryCredits = (referrer.freeDeliveryCredits || 0) + refPasses;
    referee.freeDeliveryCredits = (referee.freeDeliveryCredits || 0) + friendPasses;
    referee.referralRewardGranted = true;
    await referrer.save({ validateBeforeSave: false });
    await referee.save({ validateBeforeSave: false });
    return {
      granted: true,
      rewardType,
      referrerReward: refPasses,
      refereeReward: friendPasses,
    };
  }

  if (referrerAmt > 0) {
    referrer.walletBalance = (referrer.walletBalance || 0) + referrerAmt;
    referrer.referralEarnings = (referrer.referralEarnings || 0) + referrerAmt;
  }
  if (refereeAmt > 0) {
    referee.walletBalance = (referee.walletBalance || 0) + refereeAmt;
    referee.referralEarnings = (referee.referralEarnings || 0) + refereeAmt;
  }
  referee.referralRewardGranted = true;

  await referrer.save({ validateBeforeSave: false });
  await referee.save({ validateBeforeSave: false });

  return {
    granted: true,
    rewardType,
    referrerReward: referrerAmt,
    refereeReward: refereeAmt,
  };
}

/**
 * Link a customer account with a referrer's referral code.
 * Grants reward immediately if Admin trigger is 'signup'; otherwise marks referredBy
 * so first qualifying order unlocks the reward.
 */
async function linkReferralForCustomer(customer, rawCode, { throwOnInvalid = false } = {}) {
  const code = cleanReferralInput(rawCode);
  if (!code || !customer || customer.role !== 'customer') {
    if (throwOnInvalid) {
      const err = new Error('Please enter a valid referral code.');
      err.statusCode = 400;
      throw err;
    }
    return { linked: false };
  }

  const config = await getOrCreateCustomerConfig();
  if (config.referralEnabled === false) {
    if (throwOnInvalid) {
      const err = new Error('Refer & Earn is currently paused by Admin.');
      err.statusCode = 400;
      throw err;
    }
    return { linked: false };
  }

  if (customer.referredBy || customer.referralRewardGranted) {
    if (throwOnInvalid) {
      const err = new Error('A referral code has already been applied to your account.');
      err.statusCode = 400;
      throw err;
    }
    return { linked: false };
  }

  await ensureUserReferralCode(customer);
  if (customer.referralCode === code) {
    if (throwOnInvalid) {
      const err = new Error('You cannot use your own referral code.');
      err.statusCode = 400;
      throw err;
    }
    return { linked: false };
  }

  const referrer = await User.findOne({
    referralCode: code,
    role: 'customer',
    isActive: { $ne: false },
  });

  if (!referrer || String(referrer._id) === String(customer._id)) {
    if (throwOnInvalid) {
      const err = new Error('Referral code not found. Please check and try again.');
      err.statusCode = 404;
      throw err;
    }
    return { linked: false };
  }

  customer.referredBy = referrer._id;
  referrer.referralCount = (referrer.referralCount || 0) + 1;

  if (config.referralTrigger !== 'first_order') {
    const result = await grantReferralRewardsNow(referrer, customer, config);
    return {
      linked: true,
      referrerName: referrer.name,
      rewardGranted: result.granted,
      rewardType: result.rewardType,
      refereeReward: result.refereeReward,
    };
  }

  await referrer.save({ validateBeforeSave: false });
  await customer.save({ validateBeforeSave: false });

  return {
    linked: true,
    referrerName: referrer.name,
    rewardGranted: false,
    trigger: 'first_order',
    minOrderAmount: Number(config.referralMinOrderAmount ?? 199) || 0,
  };
}

/**
 * Grant pending first-order referral reward when customer places a qualifying order.
 */
async function processFirstOrderReferralReward(customer, orderSubtotal, config) {
  if (!customer || !customer.referredBy || customer.referralRewardGranted) {
    return null;
  }
  if (config?.referralEnabled === false || config?.referralTrigger !== 'first_order') {
    return null;
  }
  const minAmt = Math.max(0, Number(config?.referralMinOrderAmount ?? 199) || 0);
  if (Number(orderSubtotal || 0) < minAmt) {
    return null;
  }

  const referrer = await User.findById(customer.referredBy);
  if (!referrer) return null;

  return grantReferralRewardsNow(referrer, customer, config);
}

module.exports = {
  cleanReferralInput,
  generateUniqueReferralCode,
  ensureUserReferralCode,
  linkReferralForCustomer,
  processFirstOrderReferralReward,
};
