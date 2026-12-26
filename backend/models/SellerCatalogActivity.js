const mongoose = require('mongoose');

const SellerCatalogActivitySchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
      index: true,
    },
    shopName: { type: String, required: true, trim: true },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerName: { type: String, default: '', trim: true },
    sellerEmail: { type: String, default: '', trim: true },
    action: {
      type: String,
      enum: [
        'category_added',
        'category_edited',
        'product_added',
        'product_edited',
        'product_deleted',
        'inventory_added',
        'inventory_edited',
        'inventory_deleted',
      ],
      required: true,
    },
    targetType: {
      type: String,
      enum: ['category', 'product', 'inventory'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    targetName: { type: String, required: true, trim: true },
    approvalMode: {
      type: String,
      enum: ['pending_approval', 'direct_no_approval'],
      default: 'pending_approval',
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    summary: { type: String, default: '' },
    changes: [
      {
        field: { type: String, required: true },
        before: { type: mongoose.Schema.Types.Mixed, default: null },
        after: { type: mongoose.Schema.Types.Mixed, default: null },
      },
    ],
  },
  { timestamps: true }
);

SellerCatalogActivitySchema.index({ createdAt: -1 });
SellerCatalogActivitySchema.index({ shop: 1, createdAt: -1 });

module.exports = mongoose.model('SellerCatalogActivity', SellerCatalogActivitySchema);
