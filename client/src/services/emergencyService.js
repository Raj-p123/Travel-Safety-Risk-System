import api from './api';

export const getEmergencyContacts = async ({ city, country } = {}) => {
  const response = await api.get('/emergency-contacts', {
    params: {
      city,
      country
    }
  });

  return response.data.data;
};
