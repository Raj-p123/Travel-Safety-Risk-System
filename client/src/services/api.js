import axios from 'axios';

// In production (Render single-service deployment):
// The API is ALWAYS served from the same origin under '/api'.
// In development (Vite dev server on :5173):
// Requests go to 'http://localhost:5000/api'.
const API_BASE_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api')
  : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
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
