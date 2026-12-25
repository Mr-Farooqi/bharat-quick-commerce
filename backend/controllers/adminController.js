const Shop = require('../models/Shop');
const User = require('../models/User');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Product = require('../models/Product');
const ShopProduct = require('../models/ShopProduct');
const SellerCatalogActivity = require('../models/SellerCatalogActivity');

// @desc    Get Admin Dashboard Stats
// @route   GET /api/admin/stats
// @access  Private (Admin only)
exports.getDashboardStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'customer' });
    const totalSellers = await User.countDocuments({ role: 'seller' });
    const totalApprovedShops = await Shop.countDocuments({ isApproved: true });
    const totalPendingShops = await Shop.countDocuments({ isApproved: false });
    const totalOrders = await Order.countDocuments();

    // Total GMV (Gross Merchandise Value)
    const salesAggregation = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalSales: { $sum: '$totalAmount' } } },
    ]);
    const totalSales = salesAggregation.length > 0 ? salesAggregation[0].totalSales : 0;

    // Platform estimated commission (10% average)
    const platformRevenue = Math.round(totalSales * 0.1);

    // Recent orders
    const recentOrders = await Order.find()
      .populate('customer', 'name email phone')
      .populate('shop', 'name phone')
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalSellers,
        totalApprovedShops,
        totalPendingShops,
        totalOrders,
        totalSales,
        platformRevenue,
      },
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all shops (filter by status)
// @route   GET /api/admin/shops
// @access  Private (Admin only)
exports.getAllShops = async (req, res, next) => {
  try {
    const { status } = req.query;
    let filter = {};
    if (status === 'pending') filter.isApproved = false;
    if (status === 'approved') filter.isApproved = true;

    const shops = await Shop.find(filter)
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: shops.length,
      shops,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or update shop status, commission & catalog approval toggle
// @route   PUT /api/admin/shops/:id
// @access  Private (Admin only)
exports.updateShopStatus = async (req, res, next) => {
  try {
    const { isApproved, isOpen, commissionPercent, requireCatalogApproval } = req.body;
    const shop = await Shop.findById(req.params.id);

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    if (typeof isApproved !== 'undefined') shop.isApproved = isApproved;
    if (typeof isOpen !== 'undefined') shop.isOpen = isOpen;
    if (typeof commissionPercent !== 'undefined') shop.commissionPercent = commissionPercent;
    if (typeof requireCatalogApproval === 'boolean') {
      shop.requireCatalogApproval = requireCatalogApproval;
    }

    await shop.save();

    res.json({
      success: true,
      shop,
      message:
        typeof requireCatalogApproval === 'boolean'
          ? `${shop.name}: ${requireCatalogApproval ? 'Admin Approval Needed ON' : 'Approval Not Needed (Direct Add/Edit) ON'}`
          : `Shop '${shop.name}' updated successfully. Approved: ${shop.isApproved}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Seller Catalog Add/Edit Activity Log (who added/edited what and when)
// @route   GET /api/admin/seller-activities
// @access  Private (Admin only)
exports.getSellerCatalogActivities = async (req, res, next) => {
  try {
    const { shopId, sellerId, action, targetType, search, limit } = req.query;
    const filter = {};
    if (shopId) filter.shop = shopId;
    if (sellerId) filter.seller = sellerId;
    if (action) filter.action = action;
    if (targetType) filter.targetType = targetType;
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ targetName: rx }, { shopName: rx }, { sellerName: rx }, { sellerEmail: rx }, { summary: rx }];
    }

    const maxRows = Math.min(250, Math.max(10, Number(limit) || 100));
    const activities = await SellerCatalogActivity.find(filter)
      .sort({ createdAt: -1 })
      .limit(maxRows)
      .lean();

    res.json({ success: true, count: activities.length, activities });
  } catch (error) {
    next(error);
  }
};

// @desc    Category Management
// @route   GET /api/admin/categories
// @access  Private (Admin only)
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find()
      .populate('submittedByShop', 'name phone')
      .populate('submittedByUser', 'name email phone')
      .sort({ displayOrder: 1, createdAt: -1, name: 1 });
    res.json({ success: true, count: categories.length, categories });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or Reject Seller Category request
// @route   PUT /api/admin/categories/:id/review
// @access  Private (Admin only)
exports.reviewCategoryRequest = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body || {};
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (action === 'approve') {
      category.approvalStatus = 'approved';
      category.isActive = true;
      category.rejectionReason = '';
      category.reviewedAt = new Date();
    } else if (action === 'reject') {
      category.approvalStatus = 'rejected';
      category.isActive = false;
      category.rejectionReason = String(rejectionReason || 'Rejected by Admin').trim();
      category.reviewedAt = new Date();
    } else {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject' });
    }

    await category.save();
    await SellerCatalogActivity.updateMany(
      { targetType: 'category', targetId: category._id, approvalStatus: 'pending' },
      { $set: { approvalStatus: category.approvalStatus } }
    );
    res.json({
      success: true,
      category,
      message: action === 'approve'
        ? `Category "${category.name}" approved and is now live!`
        : `Category "${category.name}" rejected.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Category
// @route   POST /api/admin/categories
// @access  Private (Admin only)
exports.createCategory = async (req, res, next) => {
  try {
    const { name, image, icon, displayOrder } = req.body;
    const category = await Category.create({ name, image, icon, displayOrder });
    res.status(201).json({ success: true, category, message: 'Category created' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Category
// @route   DELETE /api/admin/categories/:id
// @access  Private (Admin only)
exports.deleteCategory = async (req, res, next) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get master products
// @route   GET /api/admin/products
// @access  Private (Admin only)
exports.getMasterProducts = async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate('category', 'name slug approvalStatus')
      .populate('submittedByShop', 'name phone')
      .populate('createdBy', 'name email phone')
      .sort({ createdAt: -1 })
      .lean();

    const sellerProductIds = products.filter((p) => p.submittedByShop).map((p) => p._id);
    const shopProductRows = sellerProductIds.length
      ? await ShopProduct.find({ product: { $in: sellerProductIds } }).lean()
      : [];
    const spByProduct = new Map(shopProductRows.map((sp) => [String(sp.product), sp]));

    const enriched = products.map((p) => ({
      ...p,
      sellerSubmission: spByProduct.get(String(p._id)) || null,
    }));

    res.json({ success: true, count: enriched.length, products: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or Reject Seller Product / Stock request
// @route   PUT /api/admin/products/:id/review
// @access  Private (Admin only)
exports.reviewProductRequest = async (req, res, next) => {
  try {
    const { action, rejectionReason, makeMaster = true } = req.body || {};
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (action === 'approve') {
      product.approvalStatus = 'approved';
      product.isMaster = Boolean(makeMaster);
      product.rejectionReason = '';
      product.reviewedAt = new Date();
      await product.save();

      // If this product used a pending Seller category, activate that category too
      if (product.category) {
        await Category.updateOne(
          { _id: product.category, approvalStatus: 'pending' },
          { approvalStatus: 'approved', isActive: true, rejectionReason: '', reviewedAt: new Date() }
        );
      }

      const pendingShopItems = await ShopProduct.find({ product: product._id });
      for (const sp of pendingShopItems) {
        sp.approvalStatus = 'approved';
        if (sp.stock > 0) sp.isAvailable = true;
        sp.rejectionReason = '';
        // eslint-disable-next-line no-await-in-loop
        await sp.save();
      }
    } else if (action === 'reject') {
      const reason = String(rejectionReason || 'Rejected by Admin').trim();
      product.approvalStatus = 'rejected';
      product.rejectionReason = reason;
      product.reviewedAt = new Date();
      await product.save();

      await ShopProduct.updateMany(
        { product: product._id },
        { approvalStatus: 'rejected', isAvailable: false, rejectionReason: reason }
      );
    } else {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject' });
    }

    await SellerCatalogActivity.updateMany(
      { targetType: 'product', targetId: product._id, approvalStatus: 'pending' },
      { $set: { approvalStatus: product.approvalStatus } }
    );

    res.json({
      success: true,
      product,
      message: action === 'approve'
        ? `Product "${product.name}" approved and live in store inventory!`
        : `Product "${product.name}" rejected.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create master product
// @route   POST /api/admin/products
// @access  Private (Admin only)
exports.createMasterProduct = async (req, res, next) => {
  try {
    const { name, category, description, unit, brand, image, defaultPrice } = req.body;
    const product = await Product.create({
      name,
      category,
      description,
      unit,
      brand,
      image,
      defaultPrice,
      createdBy: req.user.id,
    });
    res.status(201).json({ success: true, product, message: 'Master product created successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders across platform
// @route   GET /api/admin/orders
// @access  Private (Admin only)
exports.getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('customer', 'name email phone')
      .populate('shop', 'name phone address')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};
