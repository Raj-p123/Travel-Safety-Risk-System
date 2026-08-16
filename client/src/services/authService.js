import api from './api';

export const registerUser = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data.data.user;
};

export const loginUser = async (payload) => {
  const response = await api.post('/auth/login', payload);
  return response.data.data.user;
};

export const logoutUser = async () => {
  await api.post('/auth/logout');
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data.data.user;
};

export const updateUserSettings = async (payload) => {
  const response = await api.put('/auth/settings', payload);
  return response.data.data.user;
};

export const changeUserPassword = async (payload) => {
  const response = await api.put('/auth/change-password', payload);
  return response.data;
};
