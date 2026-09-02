import axios from 'axios';

export const getApiBaseUrl = () => {
  const isBrowser = typeof window !== 'undefined';
  const isLocalhost =
    isBrowser &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '::1');

  // In browser on any remote host (e.g. Render production https://travel-safety-risk-system.onrender.com):
  // ALWAYS use relative '/api' unless an explicit non-localhost remote URL is provided.
  // Never allow localhost in production browser sessions.
  if (isBrowser && !isLocalhost) {
    const configuredUrl =
      import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
    if (
      configuredUrl &&
      !configuredUrl.includes('localhost') &&
      !configuredUrl.includes('127.0.0.1')
    ) {
      return configuredUrl;
    }
    return '/api';
  }

  // In production build (e.g. during Vite build or SSR):
  if (import.meta.env.PROD) {
    const configuredUrl =
      import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
    if (
      configuredUrl &&
      !configuredUrl.includes('localhost') &&
      !configuredUrl.includes('127.0.0.1')
    ) {
      return configuredUrl;
    }
    return '/api';
  }

  // In local development (Vite dev server at localhost:5173):
  const localConfigured =
    import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
  return localConfigured || 'http://localhost:5000/api';
};

const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach Authorization Bearer token if present in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('saferoute_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to clean up stale token on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/me') {
      localStorage.removeItem('saferoute_token');
    }
    return Promise.reject(error);
  }
);

export default api;
