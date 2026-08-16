import api from './api';

export const getAirQualityByCity = async (city) => {
  const response = await api.get('/air-quality', {
    params: {
      city
    }
  });

  return response.data.data;
};
