import api from './api';

export const getSavedPlaces = async () => {
  const response = await api.get('/saved-places');
  return response.data.data.places;
};

export const savePlace = async (placeData) => {
  const response = await api.post('/saved-places', placeData);
  return response.data.data.place;
};

export const removeSavedPlace = async (savedPlaceId) => {
  const response = await api.delete(`/saved-places/${savedPlaceId}`);
  return response.data.data.place;
};

export const removeSavedPlaceByName = async ({ name, city }) => {
  const response = await api.delete('/saved-places/by-name', {
    params: { name, city }
  });
  return response.data.data.place;
};

export const getSavedPlaceKeys = async (city) => {
  const response = await api.get('/saved-places/keys', {
    params: { city }
  });
  return response.data.data.keys;
};
