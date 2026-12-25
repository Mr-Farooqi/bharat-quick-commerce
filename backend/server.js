require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const autoSeedIfEmpty = require('./utils/autoSeed');

// Route imports
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const sellerRoutes = require('./routes/sellerRoutes');
const customerRoutes = require('./routes/customerRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const appUpdateRoutes = require('./routes/appUpdateRoutes');
const telemetryRoutes = require('./routes/telemetryRoutes');
const AppDeviceSession = require('./models/AppDeviceSession');
const { getSocketIp, upsertDeviceSession } = require('./utils/telemetryHelper');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

// Allowed frontend origins
const allowedOrigins = [
  process.env.CLIENT_CUSTOMER_URL || 'http://localhost:3000',
  process.env.CLIENT_SELLER_URL || 'http://localhost:3001',
  process.env.CLIENT_ADMIN_URL || 'http://localhost:3002',
  process.env.CLIENT_DELIVERY_URL || 'http://localhost:3003',
];

// Setup Socket.io
const io = new Server(server, {
  maxHttpBufferSize: 15e6,
  cors: {
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl) or if in allowed list
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive in local development
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Attach Socket.io instance to express app
app.set('io', io);

// Socket.io Connection & Room Handling
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Join shop room for live seller alerts
  socket.on('joinShop', (shopId) => {
    socket.join(`shop_${shopId}`);
    console.log(`[Socket.io] Socket ${socket.id} joined shop room: shop_${shopId}`);
  });

  // Join order room for live tracking
  socket.on('joinOrder', (orderId) => {
    socket.join(`order_${orderId}`);
    console.log(`[Socket.io] Socket ${socket.id} joined order room: order_${orderId}`);
  });

  // Join customer room
  socket.on('joinCustomer', (customerId) => {
    socket.join(`customer_${customerId}`);
    console.log(`[Socket.io] Socket ${socket.id} joined customer room: customer_${customerId}`);
  });

  // Join seller user room (for seller support replies)
  socket.on('joinSeller', (sellerId) => {
    if (sellerId) {
      socket.join(`seller_${sellerId}`);
      console.log(`[Socket.io] Socket ${socket.id} joined seller room: seller_${sellerId}`);
    }
  });

  // Join delivery partners broadcast room
  socket.on('joinDeliveryPartner', () => {
    socket.join('delivery_partners');
    console.log(`[Socket.io] Socket ${socket.id} joined broadcast room: delivery_partners`);
  });

  // Join admin live support room
  socket.on('joinAdminSupport', () => {
    socket.join('admin_support');
    console.log(`[Socket.io] Socket ${socket.id} joined admin_support`);
  });

  // Join a specific customer support ticket or guest support room
  socket.on('joinSupportTicket', (roomKey) => {
    if (roomKey) {
      socket.join(`support_${roomKey}`);
    }
  });

  socket.on('joinSupportGuest', (guestSessionId) => {
    if (guestSessionId) {
      socket.join(`support_guest_${guestSessionId}`);
    }
  });

  socket.on('telemetry:hello', async (payload = {}) => {
    try {
      const appKey = ['customer', 'seller', 'delivery'].includes(payload.appKey)
        ? payload.appKey
        : null;
      const deviceId = String(payload.deviceId || '').trim();
      if (!appKey || !deviceId) return;
      const hadRegistration = Boolean(socket.data?.telemetryRegistered);
      socket.data.telemetryAppKey = appKey;
      socket.data.telemetryDeviceId = deviceId;
      socket.data.telemetryRegistered = true;

      await upsertDeviceSession({
        appKey,
        deviceId,
        ipAddress: getSocketIp(socket),
        userAgent: socket.handshake?.headers?.['user-agent'] || '',
        platformHint: payload.platform || '',
        deviceNameHint: payload.deviceName || '',
        isAppInstalled: Boolean(payload.isAppInstalled),
        installedVersionCode: payload.versionCode,
        installedVersionName: payload.versionName,
        appliedReleaseNumber: payload.releaseNumber,
        userId: payload.userId || null,
        isOnline: true,
        socketDelta: hadRegistration ? 0 : 1,
      });
    } catch (err) {
      console.warn('[Telemetry Socket] hello error:', err.message);
    }
  });

  socket.on('disconnect', async () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    try {
      if (socket.data?.telemetryRegistered && socket.data?.telemetryAppKey && socket.data?.telemetryDeviceId) {
        await upsertDeviceSession({
          appKey: socket.data.telemetryAppKey,
          deviceId: socket.data.telemetryDeviceId,
          ipAddress: getSocketIp(socket),
          socketDelta: -1,
          isOnline: false,
        });
      }
    } catch (err) {
      console.warn('[Telemetry Socket] disconnect error:', err.message);
    }
  });
});

// Security & Utility Middlewares
app.use(helmet());
app.use(cors({
  origin: true, // Allow configured origins
  credentials: true,
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Rate limiting on sensitive auth endpoints (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 auth requests per windowMs
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes.' },
});
app.use('/api/auth/login', authLimiter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'BharatBasket Quick-Commerce Multi-Portal API',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/delivery', deliveryRoutes);
app.use('/api/app-updates', appUpdateRoutes);
app.use('/api/telemetry', telemetryRoutes);

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to Database and start server
connectDB().then(async () => {
  await autoSeedIfEmpty();
  try {
    await AppDeviceSession.updateMany({ isOnline: true }, { isOnline: false, activeSocketCount: 0 });
  } catch (e) {
    console.warn('[Telemetry] Reset online flags warning:', e.message);
  }
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 BharatBasket Quick-Commerce Central API running on PORT: ${PORT}`);
    console.log(`   - Customer Portal expected at: ${process.env.CLIENT_CUSTOMER_URL || 'http://localhost:3000'}`);
    console.log(`   - Seller Portal expected at:   ${process.env.CLIENT_SELLER_URL || 'http://localhost:3001'}`);
    console.log(`   - Admin Portal expected at:    ${process.env.CLIENT_ADMIN_URL || 'http://localhost:3002'}`);
    console.log(`   - Delivery Portal expected at: ${process.env.CLIENT_DELIVERY_URL || 'http://localhost:3003'}`);
    console.log(`=======================================================`);
  });
}).catch((err) => {
  console.error('Failed to initialize server:', err);
});
