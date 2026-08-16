import api from './api';

export const getAdminOverview = async () => {
  const response = await api.get('/admin/overview');
  return response.data.data;
};

export const getAdminUsers = async (params = {}) => {
  const response = await api.get('/admin/users', { params });
  return response.data.data;
};

export const getAdminTrips = async (params = {}) => {
  const response = await api.get('/admin/trips', { params });
  return response.data.data;
};

export const getAdminAlerts = async (params = {}) => {
  const response = await api.get('/admin/alerts', { params });
  return response.data.data;
};

export const getAdminDestinationsMonitoring = async (params = {}) => {
  const response = await api.get('/admin/destinations', { params });
  return response.data.data;
};

export const getAdminReports = async (params = {}) => {
  const response = await api.get('/admin/reports', { params });
  return response.data.data;
};

export const createAdminAlert = async (alertData) => {
  const response = await api.post('/admin/alerts', alertData);
  return response.data.data.alert;
};

export const updateAdminAlert = async (alertId, alertData) => {
  const response = await api.put(`/admin/alerts/${alertId}`, alertData);
  return response.data.data.alert;
};

export const deleteAdminAlert = async (alertId) => {
  const response = await api.delete(`/admin/alerts/${alertId}`);
  return response.data.data.alert;
};
