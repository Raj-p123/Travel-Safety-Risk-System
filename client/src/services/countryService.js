import api from './api';

export const getCountryInfo = async (country) => {
  const response = await api.get('/country', {
    params: {
      country
    }
  });

  return response.data.data.country;
};
