import api from './api';

export const getTrips = async () => {
  const response = await api.get('/trips');
  return response.data.data.trips;
};

export const getTripReminders = async () => {
  try {
    const response = await api.get('/trips/reminders');
    return response.data.data?.reminders || [];
  } catch {
    return [];
  }
};

export const createTrip = async (trip) => {
  const response = await api.post('/trips', trip);
  return response.data.data.trip;
};

export const updateTrip = async (tripId, trip) => {
  const response = await api.patch(`/trips/${tripId}`, trip);
  return response.data.data.trip;
};

export const deleteTrip = async (tripId) => {
  const response = await api.delete(`/trips/${tripId}`);
  return response.data;
};

export const saveTripOption = async (tripId, category, option) => {
  const response = await api.post(`/trips/${tripId}/options/${category}`, option);
  return response.data.data.trip;
};

export const removeTripOption = async (tripId, category, optionId) => {
  const response = await api.delete(
    `/trips/${tripId}/options/${category}/${optionId}`
  );

  return response.data.data.trip;
};
