const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const AlertSubscription = require('./models/AlertSubscription');
const User = require('./models/User');

let io = null;

const initSocket = (httpServer) => {
  const allowedOrigins = process.env.CLIENT_URL
    ? (process.env.CLIENT_URL.includes(',')
        ? process.env.CLIENT_URL.split(',').map((s) => s.trim())
        : process.env.CLIENT_URL)
    : 'http://localhost:5173';

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 60000
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      // Extract token from auth payload, authorization header, or cookies
      let token = socket.handshake.auth?.token;

      if (!token && socket.handshake.headers.authorization) {
        const authHeader = socket.handshake.headers.authorization;
        if (authHeader.startsWith('Bearer ')) {
          token = authHeader.split(' ')[1];
        }
      }

      if (!token && socket.handshake.headers.cookie) {
        const cookieHeader = socket.handshake.headers.cookie;
        const match = cookieHeader.match(/token=([^;]+)/);
        if (match) {
          token = match[1];
        }
      }

      if (!token) {
        return next(new Error('Authentication required for real-time alerts'));
      }

      const secret = process.env.JWT_SECRET;
      if (!secret) {
        return next(new Error('JWT_SECRET is not configured on server'));
      }
      const decoded = jwt.verify(token, secret);

      const user = await User.findById(decoded.id).select('name email role notifications');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = {
        id: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        notifications: user.notifications
      };

      return next();
    } catch (err) {
      console.warn(`[SafeRoute Socket Auth Failed] ${err.message}`);
      return next(new Error('Invalid socket authentication token'));
    }
  });

  // Connection Handler
  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    console.log(`[SafeRoute Socket Connected] User: ${socket.user.email} (${userId}), Socket ID: ${socket.id}`);

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Join admin room if role is admin
    if (socket.user.role === 'admin') {
      socket.join('admin:alerts');
    }

    // Auto-join destination rooms for all active subscriptions
    try {
      const subscriptions = await AlertSubscription.find({
        user: userId,
        isActive: true
      }).lean();

      subscriptions.forEach((sub) => {
        if (sub.destinationKey) {
          const room = `destination:${sub.destinationKey.toLowerCase()}`;
          socket.join(room);
          console.log(`[SafeRoute Socket] User ${socket.user.email} auto-joined ${room}`);
        }
      });
    } catch (err) {
      console.warn(`[SafeRoute Socket] Error fetching subscriptions for user ${userId}:`, err.message);
    }

    // Dynamic subscription room join
    socket.on('subscribe_destination', (data) => {
      const city = data?.city?.trim().toLowerCase();
      if (city) {
        const room = `destination:${city}`;
        socket.join(room);
        console.log(`[SafeRoute Socket] User ${socket.user.email} joined real-time room ${room}`);
      }
    });

    // Dynamic subscription room leave
    socket.on('unsubscribe_destination', (data) => {
      const city = data?.city?.trim().toLowerCase();
      if (city) {
        const room = `destination:${city}`;
        socket.leave(room);
        console.log(`[SafeRoute Socket] User ${socket.user.email} left real-time room ${room}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[SafeRoute Socket Disconnected] User: ${socket.user?.email}, Socket ID: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO is not initialized. Call initSocket first.');
  }
  return io;
};

// Emit new safety alert to subscribers in real time
const emitNewAlert = async (alert, destinationName) => {
  if (!io) {
    console.warn('[SafeRoute Socket] Socket.IO instance not initialized yet. Skipping real-time push.');
    return;
  }

  try {
    const destName = (
      destinationName ||
      alert.destinationName ||
      alert.destination?.name ||
      alert.destination?.city ||
      'Global'
    ).trim();

    const destKey = destName.toLowerCase();
    const alertId = String(alert._id || alert.id || `${alert.title}-${Date.now()}`);

    const payload = {
      id: alertId,
      _id: alertId,
      title: alert.title,
      description: alert.description,
      advice: alert.advice || '',
      category: alert.category || 'Security',
      categoryLabel: alert.category || 'Security',
      severity: (alert.severity || 'Moderate').toUpperCase(),
      severityLabel: alert.severity || 'Moderate',
      destination: {
        city: destName,
        country: alert.destination?.country || ''
      },
      destinationName: destName,
      source: alert.source || 'Official Safety Intelligence',
      time: alert.issuedAt ? new Date(alert.issuedAt).toISOString() : new Date().toISOString(),
      issuedAt: alert.issuedAt || new Date()
    };

    console.log(
      `[SafeRoute Socket Push] Emitting real-time alert "${alert.title}" [${payload.severity}] for ${destName}`
    );

    // Collect all target rooms into a unique Set to ensure Socket.IO delivers exactly ONE message per socket
    const targetRooms = new Set();

    targetRooms.add(`destination:${destKey}`);
    if (destKey !== 'global') {
      targetRooms.add('destination:global');
    }

    // Query active subscribers for user rooms
    const matchingSubscriptions = await AlertSubscription.find({
      isActive: true,
      $or: [
        { destinationKey: destKey },
        { destinationKey: 'global' },
        { 'destination.city': new RegExp(`^${destName}$`, 'i') }
      ]
    }).select('user categories minSeverity');

    matchingSubscriptions.forEach((sub) => {
      const subCategories = sub.categories || [];
      const hasCategoryMatch =
        subCategories.length === 0 ||
        subCategories.some(
          (c) =>
            c.toLowerCase() === (alert.category || '').toLowerCase() ||
            (c.toLowerCase() === 'security' &&
              (alert.category || '').toLowerCase() === 'political')
        );

      if (hasCategoryMatch && sub.user) {
        targetRooms.add(`user:${String(sub.user)}`);
      }
    });

    // Add admin room
    targetRooms.add('admin:alerts');

    // Single unified broadcast across all unique rooms
    io.to(Array.from(targetRooms)).emit('new_alert', payload);
  } catch (err) {
    console.error(`[SafeRoute Socket Push Error] ${err.message}`);
  }
};

module.exports = {
  emitNewAlert,
  getIO,
  initSocket
};
