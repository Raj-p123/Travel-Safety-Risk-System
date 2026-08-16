import api from './api';

export const getWeatherByCity = async (city) => {
  const response = await api.get('/weather', {
    params: {
      city
    }
  });

  return response.data.data.weather;
};
