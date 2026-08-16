const dashboardService = require('../services/dashboardService');
const asyncHandler = require('../utils/asyncHandler');

const getOverview = asyncHandler(async (req, res) => {
  const dashboard = await dashboardService.getDashboardOverview(req.user.id);

  res.status(200).json({
    success: true,
    data: dashboard
  });
});

const getStatistics = asyncHandler(async (req, res) => {
  const statistics = await dashboardService.getDashboardStatistics();

  res.status(200).json({
    success: true,
    data: {
      statistics
    }
  });
});

const getRecentSearches = asyncHandler(async (req, res) => {
  const recentSearches = await dashboardService.getRecentSearches(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      recentSearches
    }
  });
});

const getPopularDestinations = asyncHandler(async (req, res) => {
  const popularDestinations = await dashboardService.getPopularDestinations();

  res.status(200).json({
    success: true,
    data: {
      popularDestinations
    }
  });
});

const getTravelTip = asyncHandler(async (req, res) => {
  const travelTip = await dashboardService.getActiveTravelTip();

  res.status(200).json({
    success: true,
    data: {
      travelTip
    }
  });
});

const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await dashboardService.getUserProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      profile
    }
  });
});

module.exports = {
  getOverview,
  getPopularDestinations,
  getRecentSearches,
  getStatistics,
  getTravelTip,
  getUserProfile
};
