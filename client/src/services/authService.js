import api from './api';

export const registerUser = async (payload) => {
  const response = await api.post('/auth/register', payload);
  if (response.data?.data?.token) {
    localStorage.setItem('saferoute_token', response.data.data.token);
  }
  return response.data.data.user;
};

export const loginUser = async (payload) => {
  const response = await api.post('/auth/login', payload);
  if (response.data?.data?.token) {
    localStorage.setItem('saferoute_token', response.data.data.token);
  }
  return response.data.data.user;
};

export const logoutUser = async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    localStorage.removeItem('saferoute_token');
  }
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data.data.user;
};

export const getUserProfile = async () => {
  const response = await api.get('/auth/profile');
  return response.data.data.user;
};

export const updateUserProfile = async (payload) => {
  const response = await api.put('/auth/profile', payload);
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
