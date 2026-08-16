import api from './api';

export const getTravelSafetyNews = async ({ city, country }) => {
  const response = await api.get('/news', {
    params: {
      city,
      country
    }
  });

  return response.data.data.articles;
};
