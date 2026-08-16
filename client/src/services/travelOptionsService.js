import api from './api';

export const getTravelOptionsByCity = async (city) => {
  const response = await api.get('/travel-options', {
    params: {
      city
    }
  });

  return response.data.data.options;
};

export const getDestinationPlaces = async (city) => {
  const response = await api.get('/travel-options/places', {
    params: {
      city
    }
  });

  return response.data.data.destination;
};

export const getTravelOptionsNearPlaces = async ({ city, places }) => {
  const response = await api.post('/travel-options/nearby', {
    city,
    places
  });

  return response.data.data.options;
};
