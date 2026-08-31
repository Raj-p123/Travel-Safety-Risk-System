import { io } from 'socket.io-client';

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '');
  }
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  }
  if (import.meta.env.PROD && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:5000';
};

const SOCKET_URL = getSocketUrl();

let socket = null;

export const initSocketClient = (token) => {
  const authToken = token || localStorage.getItem('saferoute_token');

  if (!authToken) {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    return null;
  }

  if (socket) {
    if (socket.connected) {
      return socket;
    }
    socket.auth = { token: authToken };
    socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    withCredentials: true,
    autoConnect: true,
    transports: ['polling', 'websocket'],
    auth: {
      token: authToken
    },
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2500
  });

  socket.on('connect', () => {
    console.log('[SafeRoute Real-Time] Connected to Socket.IO server (ID:', socket.id, ')');
  });

  socket.on('connect_error', (err) => {
    console.warn('[SafeRoute Real-Time] Socket connection status:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('[SafeRoute Real-Time] Disconnected from Socket.IO:', reason);
  });

  return socket;
};

export const getSocketClient = () => socket;

export const disconnectSocketClient = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};

export const subscribeDestinationRoom = (city) => {
  if (socket && city) {
    socket.emit('subscribe_destination', { city });
  }
};

export const unsubscribeDestinationRoom = (city) => {
  if (socket && city) {
    socket.emit('unsubscribe_destination', { city });
  }
};
