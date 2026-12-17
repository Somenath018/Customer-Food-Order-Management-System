import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { sound } from '../utils/audio';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, driver, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const [incomingAlert, setIncomingAlert] = useState(null);
  const registeredRooms = useRef(new Set());

  const clearAlert = useCallback(() => {
    setIncomingAlert(null);
  }, []);

  useEffect(() => {
    if (!token || !user) {
      setIsConnected(false);
      setSocket(null);
      registeredRooms.current.clear();
      return;
    }

    const socketOrigin = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socketInstance = io(socketOrigin, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      registeredRooms.current.forEach((room) => {
        socketInstance.emit('join', room);
      });
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('order:status_changed', (data) => {
      setLastEvent({ type: 'order:status_changed', data, timestamp: Date.now() });
      sound.playSuccessChime();
    });

    socketInstance.on('order:created', (data) => {
      setLastEvent({ type: 'order:created', data, timestamp: Date.now() });
      sound.playKitchenAlert();
    });

    socketInstance.on('delivery:assigned', (data) => {
      setLastEvent({ type: 'delivery:assigned', data, timestamp: Date.now() });
    });

    socketInstance.on('delivery:location_update', (data) => {
      setLastEvent({ type: 'delivery:location_update', data, timestamp: Date.now() });
    });

    socketInstance.on('delivery:task_ready', (data) => {
      setLastEvent({ type: 'delivery:task_ready', data, timestamp: Date.now() });
      setIncomingAlert(data);
      sound.playKitchenAlert();
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
      registeredRooms.current.clear();
    };
  }, [token, user?.id]);

  // Join user's authorized role room
  useEffect(() => {
    if (!socket || !user) return;

    let room = null;
    if (user.role === 'customer') {
      room = `customer_${user.id}`;
    } else if (user.role === 'restaurant' && user.restaurant_id) {
      room = `restaurant_${user.restaurant_id}`;
    } else if (user.role === 'admin') {
      room = 'admin_room';
    } else if (user.role === 'driver' && driver?.is_approved) {
      room = 'driver_pool';
    }

    if (room && !registeredRooms.current.has(room)) {
      socket.emit('join', room);
      registeredRooms.current.add(room);
    }
  }, [socket, user, driver?.is_approved]);

  const joinRoom = useCallback((roomName) => {
    if (socket && roomName) {
      socket.emit('join', roomName);
      registeredRooms.current.add(roomName);
    }
  }, [socket]);

  const leaveRoom = useCallback((roomName) => {
    if (socket && roomName) {
      socket.emit('leave', roomName);
      registeredRooms.current.delete(roomName);
    }
  }, [socket]);

  const subscribeToOrder = useCallback((orderId) => {
    if (!orderId) return;
    joinRoom(`order_${orderId}`);
  }, [joinRoom]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        lastEvent,
        incomingAlert,
        clearAlert,
        joinRoom,
        leaveRoom,
        subscribeToOrder
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
