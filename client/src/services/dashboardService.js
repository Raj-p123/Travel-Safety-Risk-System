import api from './api';

export const getDashboardOverview = async () => {
  const response = await api.get('/dashboard/overview');
  return response.data.data;
};

export const getDashboardStatistics = async () => {
  const response = await api.get('/dashboard/statistics');
  return response.data.data.statistics;
};

export const getRecentSearches = async () => {
  const response = await api.get('/dashboard/recent-searches');
  return response.data.data.recentSearches;
};

export const getPopularDestinations = async () => {
  const response = await api.get('/dashboard/popular-destinations');
  return response.data.data.popularDestinations;
};

export const getTravelTip = async () => {
  const response = await api.get('/dashboard/travel-tip');
  return response.data.data.travelTip;
};

export const getUserProfile = async () => {
  const response = await api.get('/dashboard/profile');
  return response.data.data.profile;
};
