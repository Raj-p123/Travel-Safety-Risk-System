import api from './api';

export const getDisasterRiskByCity = async (city) => {
  const response = await api.get('/disasters', {
    params: {
      city
    }
  });

  return response.data.data;
};
