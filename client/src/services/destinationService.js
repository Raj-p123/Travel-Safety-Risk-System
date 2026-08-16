import api from './api';

export const searchDestinations = async (search = '') => {
  const response = await api.get('/destinations', {
    params: {
      search
    }
  });

  return response.data.data.destinations;
};

export const getDestination = async (destinationId) => {
  const response = await api.get(`/destinations/${destinationId}`);
  return response.data.data.destination;
};

export const getRiskDashboard = async (destinationId) => {
  const response = await api.get(`/risks/${destinationId}`);
  return response.data.data;
};

export const getDynamicRiskDashboard = async ({ city, country }) => {
  const response = await api.get('/risk', {
    params: {
      city,
      country
    }
  });

  return response.data.data;
};

export const getRiskHistory = async ({ destination, city, country, range = '7d' }) => {
  const response = await api.get('/risk/history', {
    params: {
      destination: destination || city,
      city: city || destination,
      country,
      range
    }
  });

  return response.data.data;
};
