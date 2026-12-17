import { Server } from 'socket.io';
import { config } from '../config/config.js';
import { store } from '../data/store.js';
import { verifyTokenAndLoadUser } from '../middleware/authMiddleware.js';

let io = null;

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (!config.isProduction && config.corsOrigins.length === 0) return true;
  return config.corsOrigins.includes(origin);
}

function canJoinRoom(user, room) {
  if (!user || typeof room !== 'string') return false;

  if (room === 'admin_room') {
    return user.role === 'admin';
  }

  if (room === 'driver_pool') {
    if (user.role === 'admin') return true;
    if (user.role !== 'driver') return false;
    const drv = store.getDriverById(user.id);
    return Boolean(drv && drv.is_approved);
  }

  if (room.startsWith('customer_')) {
    const customerId = room.slice('customer_'.length);
    return user.role === 'admin' || (user.role === 'customer' && user.id === customerId);
  }

  if (room.startsWith('restaurant_')) {
    const restId = room.slice('restaurant_'.length);
    if (user.role === 'admin') return true;
    if (user.role !== 'restaurant') return false;
    return store.isRestaurantOwnedBy(restId, user);
  }

  if (room.startsWith('order_')) {
    const orderId = room.slice('order_'.length);
    return store.canUserAccessOrder(orderId, user);
  }

  return false;
}

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by Socket.IO CORS policy'));
        }
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  // Authenticate every Socket.IO handshake using JWT
  io.use((socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const rawToken =
        authToken ||
        (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
          ? headerAuth.slice(7)
          : null);

      if (!rawToken) {
        return next(new Error('Authentication required for real-time connection.'));
      }

      const user = verifyTokenAndLoadUser(rawToken);
      if (!user) {
        return next(new Error('Invalid authentication token for real-time connection.'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired real-time authentication token.'));
    }
  });

  io.on('connection', (socket) => {
    // Validate room authorization before joining
    socket.on('join', (room) => {
      if (!canJoinRoom(socket.user, room)) {
        socket.emit('room_error', {
          room,
          message: 'Forbidden: Not authorized to join this room.'
        });
        return;
      }

      socket.join(room);
      socket.emit('joined', { room, message: `Successfully joined room ${room}` });
    });

    socket.on('leave', (room) => {
      if (typeof room === 'string') {
        socket.leave(room);
      }
    });

    // Authenticated & authorized driver live location ping
    socket.on('driver:location_ping', (payload = {}) => {
      const { orderId, lat, lng } = payload;
      const user = socket.user;
      if (!user || (user.role !== 'driver' && user.role !== 'admin')) {
        socket.emit('location_error', { message: 'Only authorized delivery partners can send location updates.' });
        return;
      }

      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (
        !orderId ||
        !Number.isFinite(latNum) ||
        !Number.isFinite(lngNum) ||
        latNum < -90 ||
        latNum > 90 ||
        lngNum < -180 ||
        lngNum > 180
      ) {
        socket.emit('location_error', { message: 'Invalid orderId or GPS coordinates.' });
        return;
      }

      const order = store.getOrderById(orderId);
      if (!order) {
        socket.emit('location_error', { message: 'Order not found.' });
        return;
      }

      if (user.role !== 'admin' && order.driver_id !== user.id) {
        socket.emit('location_error', { message: 'Forbidden: You are not assigned to this delivery.' });
        return;
      }

      if (order.status === 'delivered' || order.status === 'cancelled') {
        return;
      }

      store.updateDeliveryLocation(orderId, latNum, lngNum);
      io.to(`order_${orderId}`).emit('delivery:location_update', {
        orderId,
        lat: latNum,
        lng: lngNum,
        updatedAt: new Date().toISOString()
      });
    });

    socket.on('disconnect', () => {});
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialized yet.');
  }
  return io;
};

export const emitToRoom = (room, event, data) => {
  if (io) {
    io.to(room).emit(event, data);
  }
};

export const emitGlobal = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};
