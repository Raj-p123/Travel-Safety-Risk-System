import { io } from 'socket.io-client';

export const getSocketUrl = () => {
  const isBrowser = typeof window !== 'undefined';
  const isLocalhost =
    isBrowser &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '::1');

  // In browser on any remote host (e.g. Render https://travel-safety-risk-system.onrender.com):
  // ALWAYS connect to current origin unless an explicit non-localhost remote URL is provided.
  if (isBrowser && !isLocalhost) {
    const configuredUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.VITE_API_BASE_URL
        ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
        : null);
    if (
      configuredUrl &&
      !configuredUrl.includes('localhost') &&
      !configuredUrl.includes('127.0.0.1')
    ) {
      return configuredUrl;
    }
    return window.location.origin;
  }

  // In production build:
  if (import.meta.env.PROD && isBrowser) {
    return window.location.origin;
  }

  // In local development:
  return (
    import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.VITE_API_BASE_URL
      ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
      : null) ||
    'http://localhost:5000'
  );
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
