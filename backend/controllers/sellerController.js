const Shop = require('../models/Shop');
const ShopProduct = require('../models/ShopProduct');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const User = require('../models/User');
const SellerCatalogActivity = require('../models/SellerCatalogActivity');

// Helper to record Seller add/edit activity for Admin audit trail
const logSellerCatalogActivity = async ({
  shop,
  userId,
  action,
  targetType,
  targetId,
  targetName,
  approvalMode,
  approvalStatus,
  summary,
  changes = [],
}) => {
  try {
    const sellerUser = await User.findById(userId).select('name email').lean();
    await SellerCatalogActivity.create({
      shop: shop._id,
      shopName: shop.name,
      seller: userId,
      sellerName: sellerUser?.name || '',
      sellerEmail: sellerUser?.email || '',
      action,
      targetType,
      targetId,
      targetName: String(targetName || 'Catalog Item').trim(),
      approvalMode,
      approvalStatus,
      summary: String(summary || '').trim(),
      changes,
    });
  } catch (err) {
    console.warn('[SellerCatalogActivity] Audit log failed:', err.message);
  }
};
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
      requireCatalogApproval: shop.requireCatalogApproval !== false,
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

    await logSellerCatalogActivity({
      shop,
      userId: req.user.id,
      action: 'inventory_added',
      targetType: 'inventory',
      targetId: shopProduct._id,
      targetName: masterProduct.name,
      approvalMode: shop.requireCatalogApproval !== false ? 'pending_approval' : 'direct_no_approval',
      approvalStatus: 'approved',
      summary: `Added catalog item "${masterProduct.name}" (Price: ₹${shopProduct.price}, Stock: ${shopProduct.stock})`,
      changes: [
        { field: 'price', before: null, after: shopProduct.price },
        { field: 'stock', before: null, after: shopProduct.stock },
      ],
    });

    res.status(201).json({ success: true, item: populated, message: 'Product added to your inventory' });
  } catch (error) {
    next(error);
  }
};

// @desc    Update inventory item (price, stock, availability toggle, plus direct product edits when Approval Not Needed)
// @route   PUT /api/seller/inventory/:id
// @access  Private (Seller only)
exports.updateInventoryItem = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const item = await ShopProduct.findOne({ _id: req.params.id, shop: shop._id }).populate('product');
    if (!item) {
      return res.status(404).json({ success: false, message: 'Inventory item not found' });
    }

    const needsApproval = shop.requireCatalogApproval !== false;
    const {
      price,
      discountPrice,
      stock,
      isAvailable,
      name,
      brand,
      unit,
      image,
      description,
      categoryId,
    } = req.body;

    if (['pending', 'rejected'].includes(item.approvalStatus) && isAvailable === true) {
      return res.status(403).json({
        success: false,
        message: 'Admin approval pending hai. Approve hone ke baad hi store par live kar sakte hain.',
      });
    }

    const changes = [];
    if (typeof price !== 'undefined' && Number(price) !== item.price) {
      changes.push({ field: 'price', before: item.price, after: Number(price) });
      item.price = Number(price);
    }
    if (typeof discountPrice !== 'undefined') {
      const nextDisc = discountPrice ? Number(discountPrice) : null;
      if (nextDisc !== item.discountPrice) {
        changes.push({ field: 'discountPrice', before: item.discountPrice, after: nextDisc });
        item.discountPrice = nextDisc;
      }
    }
    if (typeof stock !== 'undefined' && Number(stock) !== item.stock) {
      changes.push({ field: 'stock', before: item.stock, after: Number(stock) });
      item.stock = Number(stock);
    }
    if (typeof isAvailable !== 'undefined' && !['pending', 'rejected'].includes(item.approvalStatus)) {
      if (Boolean(isAvailable) !== item.isAvailable) {
        changes.push({ field: 'isAvailable', before: item.isAvailable, after: Boolean(isAvailable) });
        item.isAvailable = Boolean(isAvailable);
      }
    }

    await item.save();

    // Direct Product metadata edit when "Approval Not Needed" is enabled for this seller
    let productEdited = false;
    const wantsProductEdit = [name, brand, unit, image, description, categoryId].some(
      (v) => typeof v !== 'undefined'
    );
    if (wantsProductEdit && item.product) {
      if (needsApproval && item.product.approvalStatus !== 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Approval Needed mode active: aap seedhe product details edit nahi kar sakte.',
        });
      }
      const prodDoc = await Product.findById(item.product._id);
      if (prodDoc) {
        if (typeof name === 'string' && name.trim().length >= 2 && name.trim() !== prodDoc.name) {
          changes.push({ field: 'product.name', before: prodDoc.name, after: name.trim() });
          prodDoc.name = name.trim();
          productEdited = true;
        }
        if (typeof brand === 'string' && brand.trim() !== prodDoc.brand) {
          changes.push({ field: 'product.brand', before: prodDoc.brand, after: brand.trim() || 'Local Brand' });
          prodDoc.brand = brand.trim() || 'Local Brand';
          productEdited = true;
        }
        if (typeof unit === 'string' && unit.trim() && unit.trim() !== prodDoc.unit) {
          changes.push({ field: 'product.unit', before: prodDoc.unit, after: unit.trim() });
          prodDoc.unit = unit.trim();
          productEdited = true;
        }
        if (typeof image === 'string' && image.trim() !== prodDoc.image) {
          changes.push({ field: 'product.image', before: prodDoc.image ? 'updated' : '', after: 'updated' });
          prodDoc.image = image.trim() || prodDoc.image;
          productEdited = true;
        }
        if (typeof description === 'string' && description.trim() !== prodDoc.description) {
          changes.push({ field: 'product.description', before: prodDoc.description, after: description.trim() });
          prodDoc.description = description.trim();
          productEdited = true;
        }
        if (categoryId && String(categoryId) !== String(prodDoc.category)) {
          changes.push({ field: 'product.category', before: String(prodDoc.category), after: String(categoryId) });
          prodDoc.category = categoryId;
          productEdited = true;
        }
        if (productEdited) {
          await prodDoc.save();
        }
      }
    }

    const populated = await ShopProduct.findById(item._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name slug' },
      });

    if (changes.length > 0) {
      await logSellerCatalogActivity({
        shop,
        userId: req.user.id,
        action: productEdited ? 'product_edited' : 'inventory_edited',
        targetType: productEdited ? 'product' : 'inventory',
        targetId: productEdited ? populated.product._id : item._id,
        targetName: populated.product?.name || 'Product',
        approvalMode: needsApproval ? 'pending_approval' : 'direct_no_approval',
        approvalStatus: item.approvalStatus || 'approved',
        summary: `${productEdited ? 'Edited product' : 'Updated stock/price for'} "${populated.product?.name}" (${changes.map((c) => `${c.field}: ${c.before ?? '—'} → ${c.after ?? '—'}`).join(', ')})`,
        changes,
      });
    }

    res.json({ success: true, item: populated, message: 'Inventory updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product item from Seller's shop inventory
// @route   DELETE /api/seller/inventory/:id
// @access  Private (Seller only)
exports.deleteInventoryItem = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const item = await ShopProduct.findOne({ _id: req.params.id, shop: shop._id }).populate('product');
    if (!item) {
      return res.status(404).json({ success: false, message: 'Inventory item not found' });
    }

    const prodDoc = item.product;
    const targetName = prodDoc?.name || 'Product Item';
    const prevPrice = item.price;
    const prevStock = item.stock;
    const itemId = item._id;

    await ShopProduct.findByIdAndDelete(item._id);

    let removedProductDoc = false;
    if (prodDoc && String(prodDoc.submittedByShop) === String(shop._id)) {
      const [otherShopCount, orderRefCount] = await Promise.all([
        ShopProduct.countDocuments({ product: prodDoc._id }),
        Order.countDocuments({ 'items.product': prodDoc._id }),
      ]);
      if (otherShopCount === 0 && orderRefCount === 0) {
        await Product.findByIdAndDelete(prodDoc._id);
        removedProductDoc = true;
      }
    }

    await logSellerCatalogActivity({
      shop,
      userId: req.user.id,
      action: removedProductDoc ? 'product_deleted' : 'inventory_deleted',
      targetType: removedProductDoc ? 'product' : 'inventory',
      targetId: removedProductDoc ? prodDoc._id : itemId,
      targetName,
      approvalMode: shop.requireCatalogApproval !== false ? 'pending_approval' : 'direct_no_approval',
      approvalStatus: item.approvalStatus || 'approved',
      summary: `Deleted "${targetName}" from shop inventory (was ₹${prevPrice}, Stock: ${prevStock})`,
      changes: [
        { field: 'price', before: prevPrice, after: null },
        { field: 'stock', before: prevStock, after: null },
      ],
    });

    res.json({
      success: true,
      deletedId: String(itemId),
      removedProductDoc,
      message: `"${targetName}" inventory se delete kar diya gaya hai.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller adds a Category (direct live if Approval Not Needed, else pending Admin approval)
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

    const needsApproval = shop.requireCatalogApproval !== false;
    const category = await Category.create({
      name: cleanName,
      slug,
      image: String(req.body?.image || '').trim() || undefined,
      icon: String(req.body?.icon || 'ShoppingBag').trim() || 'ShoppingBag',
      isActive: !needsApproval,
      approvalStatus: needsApproval ? 'pending' : 'approved',
      submittedByShop: shop._id,
      submittedByUser: req.user.id,
      reviewedAt: needsApproval ? undefined : new Date(),
    });

    await logSellerCatalogActivity({
      shop,
      userId: req.user.id,
      action: 'category_added',
      targetType: 'category',
      targetId: category._id,
      targetName: category.name,
      approvalMode: needsApproval ? 'pending_approval' : 'direct_no_approval',
      approvalStatus: category.approvalStatus,
      summary: needsApproval
        ? `Submitted category "${category.name}" for Admin approval`
        : `Directly created & published category "${category.name}" (No Approval Needed)`,
      changes: [{ field: 'name', before: null, after: category.name }],
    });

    res.status(201).json({
      success: true,
      category,
      message: needsApproval
        ? 'Category request Admin approval ke liye bhej di gayi hai! Approve hone par live hogi.'
        : `Category "${category.name}" directly add aur live ho gayi hai!`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller edits Category directly when Approval Not Needed (or pending category before approval)
// @route   PUT /api/seller/categories/:id
// @access  Private (Seller only)
exports.updateSellerCategory = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const needsApproval = shop.requireCatalogApproval !== false;
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (needsApproval && category.approvalStatus !== 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Approval Needed mode active: live categories ko bina Admin approval edit nahi kar sakte.',
      });
    }

    if (needsApproval && String(category.submittedByShop) !== String(shop._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own pending categories.',
      });
    }

    const changes = [];
    const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (nextName && nextName.length >= 2 && nextName !== category.name) {
      const nextSlug = nextName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const conflict = await Category.findOne({ _id: { $ne: category._id }, slug: nextSlug });
      if (conflict) {
        return res.status(400).json({ success: false, message: `Category "${nextName}" already exists.` });
      }
      changes.push({ field: 'name', before: category.name, after: nextName });
      category.name = nextName;
      category.slug = nextSlug;
    }

    if (typeof req.body?.image === 'string' && req.body.image.trim() !== (category.image || '')) {
      changes.push({ field: 'image', before: category.image ? 'existing' : '', after: 'updated' });
      category.image = req.body.image.trim() || category.image;
    }

    await category.save();

    if (changes.length > 0) {
      await logSellerCatalogActivity({
        shop,
        userId: req.user.id,
        action: 'category_edited',
        targetType: 'category',
        targetId: category._id,
        targetName: category.name,
        approvalMode: needsApproval ? 'pending_approval' : 'direct_no_approval',
        approvalStatus: category.approvalStatus || 'approved',
        summary: `Edited category "${category.name}" (${changes.map((c) => `${c.field}: ${c.before ?? '—'} → ${c.after ?? '—'}`).join(', ')})`,
        changes,
      });
    }

    res.json({
      success: true,
      category,
      message: `Category "${category.name}" updated successfully!`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seller creates a new Product + Stock (direct live if Approval Not Needed, else pending Admin approval)
// @route   POST /api/seller/products/request
// @access  Private (Seller only)
exports.createSellerProductRequest = async (req, res, next) => {
  try {
    const shop = await getSellerShop(req.user.id);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const needsApproval = shop.requireCatalogApproval !== false;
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
          isActive: !needsApproval,
          approvalStatus: needsApproval ? 'pending' : 'approved',
          submittedByShop: shop._id,
          submittedByUser: req.user.id,
          reviewedAt: needsApproval ? undefined : new Date(),
        });
        await logSellerCatalogActivity({
          shop,
          userId: req.user.id,
          action: 'category_added',
          targetType: 'category',
          targetId: catDoc._id,
          targetName: catDoc.name,
          approvalMode: needsApproval ? 'pending_approval' : 'direct_no_approval',
          approvalStatus: catDoc.approvalStatus,
          summary: needsApproval
            ? `Created category "${catDoc.name}" (pending) with new product`
            : `Directly created & published category "${catDoc.name}" with new product`,
          changes: [{ field: 'name', before: null, after: catDoc.name }],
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
      isMaster: !needsApproval,
      approvalStatus: needsApproval ? 'pending' : 'approved',
      submittedByShop: shop._id,
      createdBy: req.user.id,
      reviewedAt: needsApproval ? undefined : new Date(),
    });

    const effectiveStock = typeof stock === 'undefined' ? 10 : numericStock;
    const shopProduct = await ShopProduct.create({
      shop: shop._id,
      product: product._id,
      price: numericPrice,
      discountPrice: discountPrice ? Number(discountPrice) : null,
      stock: effectiveStock,
      isAvailable: !needsApproval && effectiveStock > 0,
      approvalStatus: needsApproval ? 'pending' : 'approved',
    });

    await logSellerCatalogActivity({
      shop,
      userId: req.user.id,
      action: 'product_added',
      targetType: 'product',
      targetId: product._id,
      targetName: product.name,
      approvalMode: needsApproval ? 'pending_approval' : 'direct_no_approval',
      approvalStatus: product.approvalStatus,
      summary: needsApproval
        ? `Submitted new product "${product.name}" (₹${numericPrice}, Stock: ${effectiveStock}) for Admin approval`
        : `Directly published new product "${product.name}" (₹${numericPrice}, Stock: ${effectiveStock}) without Admin approval`,
      changes: [
        { field: 'price', before: null, after: numericPrice },
        { field: 'stock', before: null, after: effectiveStock },
        { field: 'unit', before: null, after: product.unit },
      ],
    });

    const populated = await ShopProduct.findById(shopProduct._id).populate({
      path: 'product',
      populate: { path: 'category', select: 'name slug approvalStatus' },
    });

    res.status(201).json({
      success: true,
      item: populated,
      message: needsApproval
        ? 'New stock request Admin approval ke liye bhej di gayi hai! Approve hone par customers ko dikhegi.'
        : `Product "${product.name}" directly add aur live ho gaya hai!`,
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
