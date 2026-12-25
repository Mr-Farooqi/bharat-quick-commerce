const mongoose = require('mongoose');
const User = require('../models/User');
const Shop = require('../models/Shop');
const ShopProduct = require('../models/ShopProduct');
const Product = require('../models/Product');
const Order = require('../models/Order');
const SupportTicket = require('../models/SupportTicket');
const generateToken = require('../utils/generateToken');

const MANAGEABLE_ROLES = ['customer', 'seller', 'delivery_partner'];

// @desc    Get all Customer, Seller & Rider users with quick summaries
// @route   GET /api/admin/users
// @access  Private (Admin only)
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, status, search } = req.query;

    const baseQuery = { role: { $in: MANAGEABLE_ROLES } };
    if (role && MANAGEABLE_ROLES.includes(role)) {
      baseQuery.role = role;
    }
    if (status === 'blocked') {
      baseQuery.isActive = false;
    } else if (status === 'active') {
      baseQuery.isActive = { $ne: false };
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(q, 'i');
      baseQuery.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { vehicleNumber: regex },
      ];
    }

    const [users, countsAgg] = await Promise.all([
      User.find(baseQuery).select('-password').sort({ createdAt: -1 }).lean(),
      User.aggregate([
        { $match: { role: { $in: MANAGEABLE_ROLES } } },
        {
          $group: {
            _id: '$role',
            total: { $sum: 1 },
            blocked: {
              $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const summary = {
      total: 0,
      customer: 0,
      seller: 0,
      delivery_partner: 0,
      blocked: 0,
    };
    for (const row of countsAgg) {
      if (row._id && Object.prototype.hasOwnProperty.call(summary, row._id)) {
        summary[row._id] = row.total;
        summary.total += row.total;
        summary.blocked += row.blocked;
      }
    }

    const customerIds = [];
    const sellerIds = [];
    const riderIds = [];
    for (const u of users) {
      if (u.role === 'customer') customerIds.push(u._id);
      else if (u.role === 'seller') sellerIds.push(u._id);
      else if (u.role === 'delivery_partner') riderIds.push(u._id);
    }

    const [customerOrderAgg, sellerShops, riderOrderAgg] = await Promise.all([
      customerIds.length > 0
        ? Order.aggregate([
            { $match: { customer: { $in: customerIds } } },
            {
              $group: {
                _id: '$customer',
                orderCount: { $sum: 1 },
                totalSpent: {
                  $sum: {
                    $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalAmount', 0],
                  },
                },
              },
            },
          ])
        : [],
      sellerIds.length > 0
        ? Shop.find({ owner: { $in: sellerIds } })
            .select('name owner isApproved isOpen phone address requireCatalogApproval')
            .lean()
        : [],
      riderIds.length > 0
        ? Order.aggregate([
            { $match: { deliveryPartner: { $in: riderIds } } },
            {
              $group: {
                _id: '$deliveryPartner',
                totalAssigned: { $sum: 1 },
                deliveredCount: {
                  $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
                },
              },
            },
          ])
        : [],
    ]);

    const customerMap = new Map(customerOrderAgg.map((r) => [String(r._id), r]));
    const riderMap = new Map(riderOrderAgg.map((r) => [String(r._id), r]));
    const shopMap = new Map();
    for (const s of sellerShops) {
      const key = String(s.owner);
      if (!shopMap.has(key)) shopMap.set(key, []);
      shopMap.get(key).push(s);
    }

    const enriched = users.map((u) => {
      const idStr = String(u._id);
      const custMeta = customerMap.get(idStr);
      const riderMeta = riderMap.get(idStr);
      const ownedShops = shopMap.get(idStr) || [];
      return {
        ...u,
        isActive: u.isActive !== false,
        stats: {
          orderCount: custMeta?.orderCount || 0,
          totalSpent: custMeta?.totalSpent || 0,
          shopCount: ownedShops.length,
          primaryShop: ownedShops[0] || null,
          deliveredCount: riderMeta?.deliveredCount || 0,
          totalAssigned: riderMeta?.totalAssigned || 0,
        },
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      summary,
      users: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get complete details for a single user (customer / seller / rider)
// @route   GET /api/admin/users/:id
// @access  Private (Admin only)
exports.getUserDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(id).select('-password').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const details = {
      user: { ...user, isActive: user.isActive !== false },
      orders: [],
      shops: [],
      supportTickets: [],
      metrics: {},
    };

    if (user.role === 'customer') {
      const [orders, tickets] = await Promise.all([
        Order.find({ customer: user._id })
          .populate('shop', 'name phone address')
          .populate('deliveryPartner', 'name phone')
          .sort({ createdAt: -1 })
          .limit(30)
          .lean(),
        SupportTicket.find({ customer: user._id }).sort({ lastMessageAt: -1 }).limit(10).lean(),
      ]);

      const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
      const cancelledCount = orders.filter((o) => o.status === 'cancelled').length;
      const totalSpent = orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

      details.orders = orders;
      details.supportTickets = tickets;
      details.metrics = {
        totalOrders: orders.length,
        deliveredCount,
        cancelledCount,
        totalSpent,
        addressCount: Array.isArray(user.addresses) ? user.addresses.length : 0,
      };
    } else if (user.role === 'seller') {
      const shops = await Shop.find({ owner: user._id }).sort({ createdAt: -1 }).lean();
      const shopIds = shops.map((s) => s._id);
      const [orders, inventoryCounts] = await Promise.all([
        shopIds.length > 0
          ? Order.find({ shop: { $in: shopIds } })
              .populate('customer', 'name phone email')
              .sort({ createdAt: -1 })
              .limit(30)
              .lean()
          : [],
        shopIds.length > 0
          ? ShopProduct.aggregate([
              { $match: { shop: { $in: shopIds } } },
              { $group: { _id: '$shop', count: { $sum: 1 } } },
            ])
          : [],
      ]);

      const invMap = new Map(inventoryCounts.map((i) => [String(i._id), i.count]));
      details.shops = shops.map((s) => ({
        ...s,
        inventoryCount: invMap.get(String(s._id)) || 0,
      }));
      details.orders = orders;
      details.metrics = {
        totalShops: shops.length,
        totalProducts: inventoryCounts.reduce((acc, i) => acc + i.count, 0),
        totalOrders: orders.length,
        grossRevenue: orders
          .filter((o) => o.status !== 'cancelled')
          .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
      };
    } else if (user.role === 'delivery_partner') {
      const orders = await Order.find({ deliveryPartner: user._id })
        .populate('shop', 'name phone address')
        .populate('customer', 'name phone')
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();

      const delivered = orders.filter((o) => o.status === 'delivered');
      const active = orders.filter((o) =>
        ['confirmed', 'packing', 'ready_for_pickup', 'out_for_delivery'].includes(o.status)
      );
      const totalFees = delivered.reduce((sum, o) => sum + Number(o.deliveryFee || 0), 0);

      details.orders = orders;
      details.metrics = {
        totalAssigned: orders.length,
        deliveredCount: delivered.length,
        activeDeliveries: active.length,
        totalDeliveryFees: totalFees,
      };
    }

    res.json({ success: true, ...details });
  } catch (error) {
    next(error);
  }
};

// @desc    Block or Unblock a user (Customer, Seller, or Rider)
// @route   PUT /api/admin/users/:id/block
// @access  Private (Admin only)
exports.toggleUserBlock = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot block an Admin account' });
    }

    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : user.isActive === false;
    user.isActive = nextActive;
    await user.save();

    if (!nextActive && user.role === 'seller') {
      await Shop.updateMany({ owner: user._id }, { isOpen: false });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('userAccountStatusChanged', {
        userId: String(user._id),
        isActive: nextActive,
      });
    }

    res.json({
      success: true,
      user,
      message: nextActive
        ? `${user.name} (${user.role}) has been unblocked.`
        : `${user.name} (${user.role}) has been blocked.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Permanently delete a user account & all related records across database
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    if (String(req.user?._id || req.user?.id) === String(id)) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own admin account' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot delete an Admin account' });
    }

    const deletedStats = {
      orders: 0,
      shops: 0,
      shopProducts: 0,
      products: 0,
      supportTickets: 0,
    };

    const ownedShops = await Shop.find({ owner: user._id }).select('_id').lean();
    const shopIds = ownedShops.map((s) => s._id);

    if (user.role === 'seller' || shopIds.length > 0) {
      const orderFilter =
        shopIds.length > 0
          ? { $or: [{ shop: { $in: shopIds } }, { customer: user._id }] }
          : { customer: user._id };

      const [orderRes, invRes, shopRes, prodDelRes, ticketRes] = await Promise.all([
        Order.deleteMany(orderFilter),
        shopIds.length > 0 ? ShopProduct.deleteMany({ shop: { $in: shopIds } }) : { deletedCount: 0 },
        shopIds.length > 0 ? Shop.deleteMany({ _id: { $in: shopIds } }) : { deletedCount: 0 },
        Product.deleteMany({ createdBy: user._id, isMaster: false }),
        SupportTicket.deleteMany(
          shopIds.length > 0
            ? { $or: [{ customer: user._id }, { shop: { $in: shopIds } }] }
            : { customer: user._id }
        ),
      ]);
      await Product.updateMany({ createdBy: user._id }, { $unset: { createdBy: '' } });

      deletedStats.orders = orderRes?.deletedCount || 0;
      deletedStats.shopProducts = invRes?.deletedCount || 0;
      deletedStats.shops = shopRes?.deletedCount || 0;
      deletedStats.products = prodDelRes?.deletedCount || 0;
      deletedStats.supportTickets = ticketRes?.deletedCount || 0;
    } else if (user.role === 'customer') {
      const [orderRes, ticketRes] = await Promise.all([
        Order.deleteMany({ customer: user._id }),
        SupportTicket.deleteMany({ customer: user._id }),
      ]);
      deletedStats.orders = orderRes?.deletedCount || 0;
      deletedStats.supportTickets = ticketRes?.deletedCount || 0;
    } else if (user.role === 'delivery_partner') {
      await Order.updateMany({ deliveryPartner: user._id }, { $set: { deliveryPartner: null } });
      const ticketRes = await SupportTicket.deleteMany({ customer: user._id });
      deletedStats.supportTickets = ticketRes?.deletedCount || 0;
    } else {
      await Promise.all([
        Order.deleteMany({ customer: user._id }),
        SupportTicket.deleteMany({ customer: user._id }),
      ]);
    }

    await User.findByIdAndDelete(user._id);

    const io = req.app.get('io');
    if (io) {
      io.emit('userAccountDeleted', {
        userId: String(user._id),
        role: user.role,
        deletedShopIds: shopIds.map(String),
      });
      io.emit('userAccountStatusChanged', {
        userId: String(user._id),
        isActive: false,
        deleted: true,
      });
      io.to('admin_support').emit('supportTicketsPurged', {
        userId: String(user._id),
        shopIds: shopIds.map(String),
      });
    }

    res.json({
      success: true,
      deletedStats,
      message: `${user.name} (${user.role}) and all linked database records have been permanently deleted.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate signed login token so Admin can log into any Customer, Seller or Rider account
// @route   POST /api/admin/users/:id/impersonate
// @access  Private (Admin only)
exports.impersonateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot impersonate an Admin account' });
    }
    if (user.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'This user is blocked. Unblock the account first to log into their ID.',
      });
    }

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
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        addresses: user.addresses,
        vehicleType: user.vehicleType,
        vehicleNumber: user.vehicleNumber,
        isOnline: user.isOnline,
      },
      shop: shop
        ? {
            id: shop._id,
            _id: shop._id,
            name: shop.name,
            isApproved: shop.isApproved,
            isOpen: shop.isOpen,
          }
        : null,
      message: `Login session ready for ${user.name} (${user.role})`,
    });
  } catch (error) {
    next(error);
  }
};
