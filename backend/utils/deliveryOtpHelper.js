const crypto = require('crypto');

function generateFourDigitDeliveryOtp() {
  return String(crypto.randomInt(1000, 10000));
}

async function ensureOrderDeliveryOtp(order) {
  if (!order) return '';
  if (!order.deliveryOtp || !/^\d{4}$/.test(String(order.deliveryOtp))) {
    order.deliveryOtp = generateFourDigitDeliveryOtp();
    await order.save({ validateBeforeSave: false });
  }
  return order.deliveryOtp;
}

function verifyDeliveryOtpInput(order, rawOtp) {
  const cleanOtp = String(rawOtp || '').replace(/\D/g, '').trim();
  if (cleanOtp.length !== 4) {
    return {
      ok: false,
      statusCode: 400,
      message: 'Please enter the 4-digit Delivery OTP provided by the customer.',
    };
  }
  if (!order?.deliveryOtp || cleanOtp !== String(order.deliveryOtp)) {
    return {
      ok: false,
      statusCode: 400,
      message: 'Invalid 4-digit Delivery OTP. Please verify the code with the customer.',
    };
  }
  return { ok: true };
}

function sanitizeOrderForStaff(orderDoc) {
  if (!orderDoc) return orderDoc;
  const obj = typeof orderDoc.toObject === 'function' ? orderDoc.toObject() : { ...orderDoc };
  delete obj.deliveryOtp;
  return obj;
}

module.exports = {
  generateFourDigitDeliveryOtp,
  ensureOrderDeliveryOtp,
  verifyDeliveryOtpInput,
  sanitizeOrderForStaff,
};
