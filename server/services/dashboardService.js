const Destination = require('../models/Destination');
const RecentSearch = require('../models/RecentSearch');
const RiskAlert = require('../models/RiskAlert');
const SavedPlace = require('../models/SavedPlace');
const TravelTip = require('../models/TravelTip');
const Trip = require('../models/Trip');
const User = require('../models/User');
const AppError = require('../utils/appError');
const ensureSampleData = require('./sampleDataService');

const getDashboardStatistics = async () => {
  await ensureSampleData();

  const [safeDestinations, moderateRisk, highRisk, countries] =
    await Promise.all([
      Destination.countDocuments({ riskLevel: 'Low' }),
      Destination.countDocuments({ riskLevel: 'Moderate' }),
      Destination.countDocuments({ riskLevel: 'High' }),
      Destination.distinct('country')
    ]);

  return [
    {
      key: 'safeDestinations',
      label: 'Safe Destinations',
      value: safeDestinations,
      className: 'stat-safe'
    },
    {
      key: 'moderateRisk',
      label: 'Moderate Risk',
      value: moderateRisk,
      className: 'stat-moderate'
    },
    {
      key: 'highRisk',
      label: 'High Risk',
      value: highRisk,
      className: 'stat-high'
    },
    {
      key: 'countriesMonitored',
      label: 'Countries Monitored',
      value: countries.length,
      className: 'stat-countries'
    }
  ];
};

const getRecentSearches = async (userId) => {
  await ensureSampleData();

  return RecentSearch.find({ user: userId })
    .sort({ searchedAt: -1 })
    .limit(6)
    .lean();
};

const createRecentSearch = async (userId, destination) => {
  if (!userId || !destination) {
    return null;
  }

  return RecentSearch.create({
    user: userId,
    userId,
    destination: destination._id,
    destinationName: destination.name,
    city: destination.name,
    country: destination.country,
    riskLevel: destination.riskLevel,
    searchedAt: new Date()
  });
};

const getPopularDestinations = async () => {
  await ensureSampleData();

  return Destination.find({})
    .sort({ popularityScore: -1, overallRiskScore: 1 })
    .limit(4)
    .select('name country riskLevel overallRiskScore imageUrl weatherSummary')
    .lean();
};

const getActiveTravelTip = async () => {
  await ensureSampleData();

  return TravelTip.findOne({ isActive: true }).sort({ updatedAt: -1 }).lean();
};

const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select('name email role country phone emergencyContact createdAt');

  if (!user) {
    throw new AppError('User profile not found', 404);
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    country: user.country || 'India',
    phone: user.phone || '',
    emergencyContact: user.emergencyContact || {},
    createdAt: user.createdAt
  };
};

const deduplicateDestinations = (destinations, limit = 4) => {
  const seen = new Set();
  const unique = [];
  for (const d of destinations) {
    const key = (d.name || '').trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(d);
      if (unique.length >= limit) break;
    }
  }
  return unique;
};

const getDashboardOverview = async (userId) => {
  await ensureSampleData();

  const [
    statistics,
    recentSearches,
    popularDestinationsRaw,
    safeDestinationsRaw,
    moderateDestinationsRaw,
    highDestinationsRaw,
    activeAlerts,
    userTrips,
    userSavedPlaces,
    travelTip,
    profile
  ] = await Promise.all([
    getDashboardStatistics(),
    getRecentSearches(userId),
    getPopularDestinations(),
    Destination.find({ riskLevel: 'Low' }).sort({ overallRiskScore: 1 }).limit(10).select('name country riskLevel overallRiskScore weatherSummary imageUrl').lean(),
    Destination.find({ riskLevel: 'Moderate' }).sort({ overallRiskScore: 1 }).limit(10).select('name country riskLevel overallRiskScore weatherSummary imageUrl').lean(),
    Destination.find({ riskLevel: 'High' }).sort({ overallRiskScore: -1 }).limit(10).select('name country riskLevel overallRiskScore weatherSummary imageUrl').lean(),
    RiskAlert.find({ status: 'Active', isActive: { $ne: false } }).sort({ issuedAt: -1 }).limit(4).lean(),
    Trip.find({ user: userId }).sort({ createdAt: -1 }).limit(3).lean(),
    SavedPlace.find({ user: userId }).sort({ createdAt: -1 }).limit(4).lean(),
    getActiveTravelTip(),
    getUserProfile(userId)
  ]);

  return {
    statistics,
    recentSearches,
    popularDestinations: deduplicateDestinations(popularDestinationsRaw, 4),
    safeDestinations: deduplicateDestinations(safeDestinationsRaw, 4),
    moderateDestinations: deduplicateDestinations(moderateDestinationsRaw, 4),
    highDestinations: deduplicateDestinations(highDestinationsRaw, 4),
    activeAlerts,
    userTrips,
    userSavedPlaces,
    travelTip,
    profile
  };
};

module.exports = {
  createRecentSearch,
  getActiveTravelTip,
  getDashboardOverview,
  getDashboardStatistics,
  getPopularDestinations,
  getRecentSearches,
  getUserProfile
};
