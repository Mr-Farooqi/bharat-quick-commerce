const Shop = require('../models/Shop');
const ShopProduct = require('../models/ShopProduct');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const {
  ensureOrderDeliveryOtp,
  verifyDeliveryOtpInput,
  sanitizeOrderForStaff,
} = require('../utils/deliveryOtpHelper');

// Helper to get or verify seller's shop
const getSellerShop = async (userId) => {
  const shop = await Shop.findOne({ owner: userId });
  return shop;
};

// @desc    Get Seller's Shop Details
// @route   GET /api/seller/shop
// @access  Private (Seller only)
exports.getMyShop = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'No shop associated with this seller account.' });
    }
    res.json({ success: true, shop });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Seller's Shop Details
// @route   PUT /api/seller/shop
// @access  Private (Seller only)
exports.updateMyShop = async (req, res, next) => {
  try {
    let shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { name, phone, description, isOpen, deliveryRadiusKm, bannerImage, address, coordinates, deliveryMode } = req.body;

    if (name) shop.name = name;
    if (phone) shop.phone = phone;
    if (description) shop.description = description;
    if (typeof isOpen !== 'undefined') shop.isOpen = isOpen;
    if (deliveryMode && ['self', 'delivery_partner'].includes(deliveryMode)) shop.deliveryMode = deliveryMode;
    if (deliveryRadiusKm) shop.deliveryRadiusKm = deliveryRadiusKm;
    if (bannerImage) shop.bannerImage = bannerImage;
    if (address) shop.address = address;
    if (coordinates && Array.isArray(coordinates)) {
      shop.location = {
        type: 'Point',
        coordinates: coordinates,
      };
    }

    await shop.save();

    res.json({ success: true, shop, message: 'Shop details updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Shop Inventory
// @route   GET /api/seller/inventory
// @access  Private (Seller only)
exports.getInventory = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const inventory = await ShopProduct.find({ shop: shop._id })
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name slug' },
      })
      .sort({ updatedAt: -1 });

    // Also get all approved master products not yet in this shop
    const stockedProductIds = inventory.map(item => item.product ? item.product._id : null).filter(Boolean);
    const availableMasterProducts = await Product.find({
      _id: { $nin: stockedProductIds },
      approvalStatus: { $nin: ['pending', 'rejected'] },
    }).populate('category', 'name slug approvalStatus');

    const [approvedCategories, sellerCategories] = await Promise.all([
      Category.find({
        isActive: true,
        approvalStatus: { $nin: ['pending', 'rejected'] },
      })
        .select('name slug image icon approvalStatus')
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      Category.find({ submittedByShop: shop._id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({
      success: true,
      count: inventory.length,
      inventory,
      availableMasterProducts,
      categories: approvedCategories,
      sellerCategories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to shop inventory
// @route   POST /api/seller/inventory
// @access  Private (Seller only)
exports.addToInventory = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { productId, price, discountPrice, stock, isAvailable } = req.body;

    const masterProduct = await Product.findById(productId);
    if (!masterProduct || ['pending', 'rejected'].includes(masterProduct.approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Selected product is not approved by Admin yet.',
      });
    }

    const existing = await ShopProduct.findOne({ shop: shop._id, product: productId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Product already in your inventory' });
    }

    const shopProduct = await ShopProduct.create({
      shop: shop._id,
      product: productId,
      price: Number(price),
      discountPrice: discountPrice ? Number(discountPrice) : null,
      stock: Number(stock) || 10,
      isAvailable: typeof isAvailable !== 'undefined' ? isAvailable : true,
    });

    const populated = await ShopProduct.findById(shopProduct._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name slug' },
      });

    res.status(201).json({ success: true, item: populated, message: 'Product added to your inventory' });
  } catch (error) {
    next(error);
  }
};

// @desc    Update inventory item (price, stock, availability toggle)
// @route   PUT /api/seller/inventory/:id
// @access  Private (Seller only)
exports.updateInventoryItem = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const item = await ShopProduct.findOne({ _id: req.params.id, shop: shop._id });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Inventory item not found' });
    }

    const { price, discountPrice, stock, isAvailable } = req.body;

    if (['pending', 'rejected'].includes(item.approvalStatus) && isAvailable === true) {
      return res.status(403).json({
        success: false,
        message: 'Admin approval pending hai. Approve hone ke baad hi store par live kar sakte hain.',
      });
    }

    if (typeof price !== 'undefined') item.price = Number(price);
    if (typeof discountPrice !== 'undefined') item.discountPrice = discountPrice ? Number(discountPrice) : null;
    if (typeof stock !== 'undefined') item.stock = Number(stock);
    if (typeof isAvailable !== 'undefined' && !['pending', 'rejected'].includes(item.approvalStatus)) {
      item.isAvailable = isAvailable;
    }

    await item.save();

    const populated = await ShopProduct.findById(item._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name slug' },
      });

    res.json({ success: true, item: populated, message: 'Inventory updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller submits a new Category request (stays pending until Admin approves)
// @route   POST /api/seller/categories
// @access  Private (Seller only)
exports.createSellerCategoryRequest = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const cleanName = String(req.body?.name || '').trim();
    if (cleanName.length < 2) {
      return res.status(400).json({ success: false, message: 'Category name kam se kam 2 characters ka hona chahiye.' });
    }

    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const duplicate = await Category.findOne({ $or: [{ slug }, { name: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }] });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: duplicate.approvalStatus === 'pending'
          ? `Category "${duplicate.name}" already submitted for Admin approval.`
          : `Category "${duplicate.name}" already exists in catalog.`,
      });
    }

    const category = await Category.create({
      name: cleanName,
      slug,
      image: String(req.body?.image || '').trim() || undefined,
      icon: String(req.body?.icon || 'ShoppingBag').trim() || 'ShoppingBag',
      isActive: false,
      approvalStatus: 'pending',
      submittedByShop: shop._id,
      submittedByUser: req.user.id,
    });

    res.status(201).json({
      success: true,
      category,
      message: 'Category request Admin approval ke liye bhej di gayi hai! Approve hone par live hogi.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller submits a brand-new Product + Stock request (stays pending until Admin approves)
// @route   POST /api/seller/products/request
// @access  Private (Seller only)
exports.createSellerProductRequest = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const {
      name,
      categoryId,
      newCategoryName,
      brand,
      unit,
      image,
      description,
      price,
      discountPrice,
      stock,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const numericPrice = Number(price);
    const numericStock = Math.max(0, Number(stock || 0));

    if (cleanName.length < 2) {
      return res.status(400).json({ success: false, message: 'Product name is required.' });
    }
    if (!numericPrice || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Valid selling price is required.' });
    }

    let resolvedCategoryId = categoryId;
    if (String(newCategoryName || '').trim()) {
      const catName = String(newCategoryName).trim();
      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      let catDoc = await Category.findOne({ slug: catSlug });
      if (!catDoc) {
        catDoc = await Category.create({
          name: catName,
          slug: catSlug,
          isActive: false,
          approvalStatus: 'pending',
          submittedByShop: shop._id,
          submittedByUser: req.user.id,
        });
      }
      resolvedCategoryId = catDoc._id;
    }

    if (!resolvedCategoryId) {
      return res.status(400).json({ success: false, message: 'Please select a category or enter a new category name.' });
    }

    const product = await Product.create({
      name: cleanName,
      category: resolvedCategoryId,
      description: String(description || '').trim(),
      unit: String(unit || '1 pc').trim() || '1 pc',
      brand: String(brand || 'Local Brand').trim() || 'Local Brand',
      image: String(image || '').trim() || undefined,
      defaultPrice: numericPrice,
      isMaster: false,
      approvalStatus: 'pending',
      submittedByShop: shop._id,
      createdBy: req.user.id,
    });

    const shopProduct = await ShopProduct.create({
      shop: shop._id,
      product: product._id,
      price: numericPrice,
      discountPrice: discountPrice ? Number(discountPrice) : null,
      stock: numericStock || 10,
      isAvailable: false,
      approvalStatus: 'pending',
    });

    const populated = await ShopProduct.findById(shopProduct._id).populate({
      path: 'product',
      populate: { path: 'category', select: 'name slug approvalStatus' },
    });

    res.status(201).json({
      success: true,
      item: populated,
      message: 'New stock request Admin approval ke liye bhej di gayi hai! Approve hone par customers ko dikhegi.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Seller's Orders
// @route   GET /api/seller/orders
// @access  Private (Seller only)
exports.getSellerOrders = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { status } = req.query;
    let query = { shop: shop._id };
    if (status && status !== 'all') {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate('customer', 'name email phone')
      .populate('deliveryPartner', 'name phone vehicleType vehicleNumber')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = orders.map((o) => ({
      ...o,
      createdAtMs: o.createdAt ? new Date(o.createdAt).getTime() : 0,
      itemsCount: Array.isArray(o.items) ? o.items.length : 0,
    }));

    res.json({ success: true, count: enriched.length, orders: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/seller/orders/:id/status
// @access  Private (Seller only)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { status, note, otp } = req.body;
    const order = await Order.findOne({ _id: req.params.id, shop: shop._id })
      .select('+deliveryOtp')
      .populate('customer', 'name email phone');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (status === 'delivered' && order.deliveryMode !== 'self') {
      return res.status(403).json({
        success: false,
        message: 'Partner fleet orders can only be marked delivered by the assigned rider.',
      });
    }

    if (status === 'delivered') {
      await ensureOrderDeliveryOtp(order);
      const otpCheck = verifyDeliveryOtpInput(order, otp);
      if (!otpCheck.ok) {
        return res.status(otpCheck.statusCode).json({
          success: false,
          message: otpCheck.message,
        });
      }
      order.deliveredAt = new Date();
    }

    if (status === 'out_for_delivery') {
      await ensureOrderDeliveryOtp(order);
    }

    order.status = status;
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      note: note || `Order marked as ${status} by shop`,
    });

    if (status === 'delivered') {
      order.paymentStatus = 'paid';
    }

    await order.save();

    // Broadcast realtime update to customer room via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(`order_${order._id}`).emit('orderStatusUpdated', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: order.status,
        deliveryOtp: order.status === 'out_for_delivery' ? order.deliveryOtp : undefined,
        updatedAt: order.updatedAt,
      });
      io.to(`customer_${order.customer._id}`).emit('customerOrderNotification', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: order.status,
        deliveryOtp: order.status === 'out_for_delivery' ? order.deliveryOtp : undefined,
      });

      // If delivery is by partner and not yet claimed, notify delivery partners
      if (order.deliveryMode === 'delivery_partner' && !order.deliveryPartner && ['confirmed', 'packing', 'ready_for_pickup'].includes(order.status)) {
        io.to('delivery_partners').emit('newDeliveryAvailable', {
          orderId: order._id,
          orderNumber: order.orderNumber,
          shopName: shop.name,
          shopAddress: shop.address,
          customerName: order.customer.name,
          deliveryAddress: order.deliveryAddress,
          totalAmount: order.totalAmount,
          payout: order.deliveryPartnerPayout || 45,
          itemsCount: order.items.length,
          status: order.status,
          createdAt: order.createdAt,
        });
      }
    }

    res.json({
      success: true,
      order: sanitizeOrderForStaff(order),
      message: `Order status updated to '${status}'`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Seller Dashboard Analytics
// @route   GET /api/seller/stats
// @access  Private (Seller only)
exports.getSellerStats = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const totalOrders = await Order.countDocuments({ shop: shop._id });
    const pendingOrders = await Order.countDocuments({ shop: shop._id, status: { $in: ['placed', 'confirmed', 'packing'] } });
    
    // Revenue aggregate
    const revenueAgg = await Order.aggregate([
      { $match: { shop: shop._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$subtotal' } } },
    ]);
    const grossRevenue = revenueAgg.length > 0 ? revenueAgg[0].totalRevenue : 0;
    const commissionDeduction = Math.round(grossRevenue * ((shop.commissionPercent || 10) / 100));
    const netPayout = grossRevenue - commissionDeduction;

    const totalProducts = await ShopProduct.countDocuments({ shop: shop._id });
    const outOfStock = await ShopProduct.countDocuments({ shop: shop._id, $or: [{ stock: 0 }, { isAvailable: false }] });

    res.json({
      success: true,
      stats: {
        totalOrders,
        pendingOrders,
        grossRevenue,
        commissionDeduction,
        netPayout,
        totalProducts,
        outOfStock,
        isOpen: shop.isOpen,
        isApproved: shop.isApproved,
      }
    });
  } catch (error) {
    next(error);
  }
};
