import api from './api';

export const getSubscriptions = async () => {
  const response = await api.get('/subscriptions');
  return response.data.data;
};

export const subscribeDestination = async (data) => {
  const response = await api.post('/subscriptions', data);
  return response.data;
};

export const updateSubscription = async (id, data) => {
  const response = await api.patch(`/subscriptions/${id}`, data);
  return response.data;
};

export const unsubscribeDestination = async (id) => {
  const response = await api.delete(`/subscriptions/${id}`);
  return response.data;
};

export const checkDestinationSubscription = async ({ city, country }) => {
  const response = await api.get('/subscriptions/check', {
    params: { city, country }
  });
  return response.data.data;
};
