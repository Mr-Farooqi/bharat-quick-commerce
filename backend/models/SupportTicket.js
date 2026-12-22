const mongoose = require('mongoose');

const SupportMessageSchema = new mongoose.Schema(
  {
    senderRole: {
      type: String,
      enum: ['customer', 'seller', 'admin'],
      required: true,
    },
    senderName: {
      type: String,
      default: '',
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const SupportTicketSchema = new mongoose.Schema(
  {
    userRole: {
      type: String,
      enum: ['customer', 'seller'],
      default: 'customer',
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      default: null,
      index: true,
    },
    guestSessionId: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    customerSnapshot: {
      name: { type: String, default: 'Guest Customer' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      pincode: { type: String, default: '' },
      activeShopName: { type: String, default: '' },
      shopName: { type: String, default: '' },
      userRole: { type: String, default: 'customer' },
      platform: { type: String, default: '' },
      isLoggedIn: { type: Boolean, default: false },
    },
    topic: {
      type: String,
      default: 'General Support',
      trim: true,
    },
    status: {
      type: String,
      enum: ['open', 'answered', 'resolved'],
      default: 'open',
      index: true,
    },
    messages: [SupportMessageSchema],
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastMessageBy: {
      type: String,
      enum: ['customer', 'seller', 'admin'],
      default: 'customer',
    },
    unreadForAdmin: {
      type: Number,
      default: 0,
    },
    unreadForCustomer: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportTicket', SupportTicketSchema);
