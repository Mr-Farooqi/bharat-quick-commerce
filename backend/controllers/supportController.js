const SupportTicket = require('../models/SupportTicket');
const Order = require('../models/Order');

function getSessionIdFromReq(req) {
  return String(
    req.headers['x-support-session'] ||
      req.body?.guestSessionId ||
      req.query?.guestSessionId ||
      ''
  ).trim();
}

async function findCustomerTicket(user, guestSessionId) {
  if (user?._id) {
    let ticket = await SupportTicket.findOne({ customer: user._id }).sort({ updatedAt: -1 });
    if (!ticket && guestSessionId) {
      ticket = await SupportTicket.findOne({ guestSessionId }).sort({ updatedAt: -1 });
      if (ticket) {
        ticket.customer = user._id;
        ticket.customerSnapshot = {
          ...(ticket.customerSnapshot || {}),
          name: user.name || ticket.customerSnapshot?.name || 'Customer',
          email: user.email || ticket.customerSnapshot?.email || '',
          phone: user.phone || ticket.customerSnapshot?.phone || '',
          isLoggedIn: true,
        };
        await ticket.save();
      }
    }
    return ticket;
  }

  if (guestSessionId) {
    return SupportTicket.findOne({ guestSessionId }).sort({ updatedAt: -1 });
  }
  return null;
}

async function enrichTicketForAdmin(ticketDoc) {
  if (!ticketDoc) return null;
  const ticket = typeof ticketDoc.toObject === 'function' ? ticketDoc.toObject() : { ...ticketDoc };

  const custId = ticket.customer?._id || ticket.customer;
  if (custId) {
    const [recentOrders, allCustomerOrders] = await Promise.all([
      Order.find({ customer: custId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('shop', 'name')
        .select('orderNumber totalAmount status paymentMethod createdAt shop items')
        .lean(),
      Order.find({ customer: custId }).select('totalAmount').lean(),
    ]);

    ticket.recentOrders = recentOrders;
    ticket.orderStats = {
      totalOrders: allCustomerOrders.length,
      totalSpent: allCustomerOrders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0),
    };
  } else {
    ticket.recentOrders = [];
    ticket.orderStats = { totalOrders: 0, totalSpent: 0 };
  }

  return ticket;
}

// @desc    Get logged-in or guest customer's support chat thread
// @route   GET /api/customer/support
// @access  Public (optional JWT + guest session)
exports.getCustomerSupportThread = async (req, res, next) => {
  try {
    const guestSessionId = getSessionIdFromReq(req);
    const ticket = await findCustomerTicket(req.user, guestSessionId);
    res.json({
      success: true,
      ticket: ticket || null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a customer support problem message
// @route   POST /api/customer/support/message
// @access  Public (optional JWT + guest session)
exports.sendCustomerSupportMessage = async (req, res, next) => {
  try {
    const {
      text,
      topic,
      customerName,
      customerPhone,
      customerEmail,
      address,
      city,
      pincode,
      activeShopName,
      platform,
    } = req.body || {};

    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Please describe your problem before sending.' });
    }

    const guestSessionId = getSessionIdFromReq(req);
    if (!req.user?._id && !guestSessionId) {
      return res.status(400).json({ success: false, message: 'Support session ID is required.' });
    }

    let ticket = await findCustomerTicket(req.user, guestSessionId);
    const defaultAddress = req.user?.addresses?.find((a) => a.isDefault) || req.user?.addresses?.[0];

    const snapshot = {
      name:
        String(req.user?.name || customerName || ticket?.customerSnapshot?.name || '').trim() ||
        'Guest Customer',
      email: String(req.user?.email || customerEmail || ticket?.customerSnapshot?.email || '').trim(),
      phone: String(req.user?.phone || customerPhone || ticket?.customerSnapshot?.phone || '').trim(),
      address: String(
        address || defaultAddress?.fullAddress || ticket?.customerSnapshot?.address || ''
      ).trim(),
      city: String(city || defaultAddress?.city || ticket?.customerSnapshot?.city || '').trim(),
      pincode: String(
        pincode || defaultAddress?.pincode || ticket?.customerSnapshot?.pincode || ''
      ).trim(),
      activeShopName: String(
        activeShopName || ticket?.customerSnapshot?.activeShopName || ''
      ).trim(),
      platform: String(platform || ticket?.customerSnapshot?.platform || '').trim(),
      isLoggedIn: Boolean(req.user?._id),
    };

    const newMsg = {
      senderRole: 'customer',
      senderName: snapshot.name,
      text: cleanText,
      createdAt: new Date(),
    };

    if (!ticket) {
      ticket = await SupportTicket.create({
        customer: req.user?._id || null,
        guestSessionId: guestSessionId || '',
        customerSnapshot: snapshot,
        topic: String(topic || 'General Support').trim() || 'General Support',
        status: 'open',
        messages: [newMsg],
        lastMessageAt: new Date(),
        lastMessageBy: 'customer',
        unreadForAdmin: 1,
        unreadForCustomer: 0,
      });
    } else {
      if (req.user?._id && !ticket.customer) {
        ticket.customer = req.user._id;
      }
      if (guestSessionId && !ticket.guestSessionId) {
        ticket.guestSessionId = guestSessionId;
      }
      ticket.customerSnapshot = snapshot;
      if (topic && String(topic).trim()) {
        ticket.topic = String(topic).trim();
      }
      ticket.status = 'open';
      ticket.messages.push(newMsg);
      ticket.lastMessageAt = new Date();
      ticket.lastMessageBy = 'customer';
      ticket.unreadForAdmin = (ticket.unreadForAdmin || 0) + 1;
      ticket.unreadForCustomer = 0;
      await ticket.save();
    }

    const populated = await SupportTicket.findById(ticket._id)
      .populate('customer', 'name email phone addresses createdAt isActive');
    const enriched = await enrichTicketForAdmin(populated);
    const savedMsg = populated.messages[populated.messages.length - 1];

    const io = req.app.get('io');
    if (io) {
      io.to('admin_support').emit('supportMessageFromCustomer', {
        ticketId: populated._id,
        message: savedMsg,
        ticket: enriched,
      });
      io.to(`support_${populated._id}`).emit('supportNewMessage', {
        ticketId: populated._id,
        message: savedMsg,
        ticket: populated,
      });
    }

    res.status(201).json({
      success: true,
      ticket: populated,
      message: savedMsg,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark customer's unread solutions as read
// @route   POST /api/customer/support/read
// @access  Public (optional JWT + guest session)
exports.markCustomerSupportRead = async (req, res, next) => {
  try {
    const guestSessionId = getSessionIdFromReq(req);
    const ticket = await findCustomerTicket(req.user, guestSessionId);
    if (ticket && ticket.unreadForCustomer > 0) {
      ticket.unreadForCustomer = 0;
      await ticket.save();
    }
    res.json({ success: true, ticket: ticket || null });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all customer support tickets with full customer details (Admin)
// @route   GET /api/admin/support
// @access  Private (Admin only)
exports.getAllSupportTickets = async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({})
      .populate('customer', 'name email phone addresses createdAt isActive')
      .sort({ lastMessageAt: -1 });

    const enriched = await Promise.all(tickets.map((t) => enrichTicketForAdmin(t)));

    res.json({
      success: true,
      count: enriched.length,
      tickets: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send admin solution/reply to a customer support ticket
// @route   POST /api/admin/support/:ticketId/reply
// @access  Private (Admin only)
exports.replyToSupportTicket = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { text, status } = req.body || {};

    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Please write a solution message before sending.' });
    }

    const ticket = await SupportTicket.findById(ticketId)
      .populate('customer', 'name email phone addresses createdAt isActive');
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found.' });
    }

    const replyMsg = {
      senderRole: 'admin',
      senderName: req.user?.name || 'BharatBasket Support',
      text: cleanText,
      createdAt: new Date(),
    };

    ticket.messages.push(replyMsg);
    ticket.status = ['open', 'answered', 'resolved'].includes(status) ? status : 'answered';
    ticket.lastMessageAt = new Date();
    ticket.lastMessageBy = 'admin';
    ticket.unreadForAdmin = 0;
    ticket.unreadForCustomer = (ticket.unreadForCustomer || 0) + 1;
    await ticket.save();

    const enriched = await enrichTicketForAdmin(ticket);
    const savedMsg = ticket.messages[ticket.messages.length - 1];

    const io = req.app.get('io');
    if (io) {
      io.to(`support_${ticket._id}`).emit('supportNewMessage', {
        ticketId: ticket._id,
        message: savedMsg,
        ticket: enriched,
      });
      if (ticket.customer?._id || ticket.customer) {
        const cid = ticket.customer._id || ticket.customer;
        io.to(`customer_${cid}`).emit('supportReplyReceived', {
          ticketId: ticket._id,
          message: savedMsg,
          ticket: enriched,
        });
      }
      if (ticket.guestSessionId) {
        io.to(`support_guest_${ticket.guestSessionId}`).emit('supportReplyReceived', {
          ticketId: ticket._id,
          message: savedMsg,
          ticket: enriched,
        });
      }
      io.to('admin_support').emit('supportTicketUpdated', { ticket: enriched });
    }

    res.json({
      success: true,
      ticket: enriched,
      message: savedMsg,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a ticket resolved / reopened & clear admin unread count
// @route   PUT /api/admin/support/:ticketId/status
// @access  Private (Admin only)
exports.updateSupportTicketStatus = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { status, markReadOnly } = req.body || {};

    const ticket = await SupportTicket.findById(ticketId)
      .populate('customer', 'name email phone addresses createdAt isActive');
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found.' });
    }

    ticket.unreadForAdmin = 0;
    if (!markReadOnly && ['open', 'answered', 'resolved'].includes(status)) {
      ticket.status = status;
    }
    await ticket.save();

    const enriched = await enrichTicketForAdmin(ticket);
    const io = req.app.get('io');
    if (io) {
      io.to(`support_${ticket._id}`).emit('supportTicketUpdated', { ticket: enriched });
      io.to('admin_support').emit('supportTicketUpdated', { ticket: enriched });
    }

    res.json({ success: true, ticket: enriched });
  } catch (error) {
    next(error);
  }
};
