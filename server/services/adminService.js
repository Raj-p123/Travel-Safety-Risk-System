const mongoose = require('mongoose');

const Destination = require('../models/Destination');
const RecentSearch = require('../models/RecentSearch');
const RiskAlert = require('../models/RiskAlert');
const RiskSnapshot = require('../models/RiskSnapshot');
const SavedPlace = require('../models/SavedPlace');
const Trip = require('../models/Trip');
const User = require('../models/User');
const AppError = require('../utils/appError');
const emailService = require('./emailService');
const { emitNewAlert } = require('../socket');

const getAdminOverviewStats = async () => {
  const [
    totalUsers,
    totalTrips,
    activeTrips,
    upcomingTrips,
    completedTrips,
    destinationsSearched,
    totalSavedPlaces,
    activeAlerts,
    totalAlerts,
    avgRiskResult,
    destRiskLevels,
    alertsByCategory,
    alertsBySeverity,
    userGrowth,
    tripsByStatus,
    topSearchedDestinations,
    monitoredDestinations,
    recentUsers,
    recentTrips,
    recentSearches,
    recentAlerts
  ] = await Promise.all([
    User.countDocuments(),
    Trip.countDocuments(),
    Trip.countDocuments({ status: 'Active' }),
    Trip.countDocuments({ status: 'Upcoming' }),
    Trip.countDocuments({ status: 'Completed' }),
    RecentSearch.countDocuments(),
    SavedPlace.countDocuments(),
    RiskAlert.countDocuments({ status: { $ne: 'Resolved' } }),
    RiskAlert.countDocuments(),
    Destination.aggregate([
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$overallRiskScore' },
          count: { $sum: 1 }
        }
      }
    ]),
    Promise.all([
      Destination.countDocuments({ riskLevel: 'Low' }),
      Destination.countDocuments({ riskLevel: 'Moderate' }),
      Destination.countDocuments({ riskLevel: 'High' })
    ]),
    RiskAlert.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]),
    RiskAlert.aggregate([
      {
        $group: {
          _id: '$severity',
          count: { $sum: 1 }
        }
      }
    ]),
    User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]),
    Trip.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]),
    RecentSearch.aggregate([
      {
        $group: {
          _id: '$destinationName',
          count: { $sum: 1 },
          country: { $first: '$country' },
          riskLevel: { $first: '$riskLevel' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]),
    Destination.find()
      .sort({ overallRiskScore: -1 })
      .limit(15)
      .select('name country riskLevel overallRiskScore weatherSummary popularityScore updatedAt')
      .lean(),
    User.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('name email role country createdAt')
      .lean(),
    Trip.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('user', 'name email')
      .select('destination startDate endDate status places hotel restaurants transport createdAt')
      .lean(),
    RecentSearch.find()
      .sort({ searchedAt: -1 })
      .limit(8)
      .select('destinationName city country riskLevel searchedAt')
      .lean(),
    RiskAlert.find()
      .sort({ issuedAt: -1 })
      .limit(8)
      .populate('destination', 'name country')
      .lean()
  ]);

  const avgRiskScore = avgRiskResult.length > 0
    ? Math.round(avgRiskResult[0].avgScore)
    : 45;

  const systemStatus = {
    database: mongoose.connection.readyState === 1 ? 'Operational' : 'Degraded',
    openWeatherApi: process.env.OPENWEATHER_API_KEY ? 'Connected' : 'Missing Key',
    osmService: 'Connected',
    riskEngine: 'Operational',
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  };

  return {
    metrics: {
      totalUsers,
      totalTrips,
      activeTrips,
      upcomingTrips,
      completedTrips,
      destinationsSearched,
      totalSavedPlaces,
      activeAlerts,
      totalAlerts,
      avgRiskScore
    },
    systemStatus,
    charts: {
      userGrowth: userGrowth.map((u) => ({ date: u._id, count: u.count })),
      tripsByStatus: tripsByStatus.reduce((acc, curr) => {
        if (curr._id) acc[curr._id] = curr.count;
        return acc;
      }, { Active: activeTrips, Upcoming: upcomingTrips, Completed: completedTrips }),
      riskDistribution: {
        Low: destRiskLevels[0] || 0,
        Moderate: destRiskLevels[1] || 0,
        High: destRiskLevels[2] || 0
      },
      alertsByCategory: alertsByCategory.reduce((acc, curr) => {
        if (curr._id) acc[curr._id] = curr.count;
        return acc;
      }, {}),
      alertsBySeverity: alertsBySeverity.reduce((acc, curr) => {
        if (curr._id) acc[curr._id] = curr.count;
        return acc;
      }, {})
    },
    topSearchedDestinations: topSearchedDestinations.map((d) => ({
      destination: d._id || 'Unknown',
      country: d.country || '',
      riskLevel: d.riskLevel || 'Moderate',
      searchCount: d.count
    })),
    monitoredDestinations,
    recentActivity: {
      users: recentUsers,
      trips: recentTrips.map((t) => ({
        id: t._id,
        destination: t.destination,
        userName: t.user?.name || 'Traveler',
        userEmail: t.user?.email || '',
        startDate: t.startDate,
        endDate: t.endDate,
        status: t.status,
        placesCount: t.places?.length || 0,
        createdAt: t.createdAt
      })),
      searches: recentSearches,
      alerts: recentAlerts.map((a) => ({
        id: a._id,
        title: a.title,
        destination: a.destinationName || a.destination?.name || 'General',
        category: a.category,
        severity: a.severity,
        status: a.status || 'Active',
        issuedAt: a.issuedAt
      }))
    }
  };
};

const getAdminUsers = async ({ search = '', limit = 50, page = 1 } = {}) => {
  const query = {};
  if (search.trim()) {
    const reg = new RegExp(search.trim(), 'i');
    query.$or = [{ name: reg }, { email: reg }, { country: reg }];
  }

  const skip = (Math.max(1, page) - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .select('name email role country createdAt')
      .lean(),
    User.countDocuments(query)
  ]);

  const userIds = users.map((u) => u._id);
  const tripCounts = await Trip.aggregate([
    { $match: { user: { $in: userIds } } },
    { $group: { _id: '$user', count: { $sum: 1 } } }
  ]);

  const tripCountMap = tripCounts.reduce((acc, curr) => {
    acc[curr._id.toString()] = curr.count;
    return acc;
  }, {});

  return {
    users: users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      country: u.country || 'India',
      createdAt: u.createdAt,
      tripsCount: tripCountMap[u._id.toString()] || 0
    })),
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit)
    }
  };
};

const getAdminTrips = async ({ search = '', status = '', limit = 50, page = 1 } = {}) => {
  const query = {};
  if (status && status !== 'ALL') {
    query.status = status;
  }
  if (search.trim()) {
    query.destination = new RegExp(search.trim(), 'i');
  }

  const skip = (Math.max(1, page) - 1) * limit;

  const [trips, total] = await Promise.all([
    Trip.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('user', 'name email')
      .lean(),
    Trip.countDocuments(query)
  ]);

  return {
    trips: trips.map((t) => ({
      id: t._id,
      destination: t.destination,
      startDate: t.startDate,
      endDate: t.endDate,
      status: t.status,
      user: {
        id: t.user?._id,
        name: t.user?.name || 'Traveler',
        email: t.user?.email || 'N/A'
      },
      placesCount: t.places?.length || 0,
      hotelName: t.hotel?.name || null,
      restaurantsCount: t.restaurants?.length || 0,
      transportName: t.transport?.name || null,
      createdAt: t.createdAt
    })),
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit)
    }
  };
};

const getAdminAlerts = async ({ search = '', category = '', severity = '', status = '', limit = 50, page = 1 } = {}) => {
  const query = {};
  if (category && category !== 'ALL') {
    query.category = category;
  }
  if (severity && severity !== 'ALL') {
    query.severity = severity;
  }
  if (status && status !== 'ALL') {
    query.status = status;
  }
  if (search.trim()) {
    const reg = new RegExp(search.trim(), 'i');
    query.$or = [{ title: reg }, { description: reg }, { destinationName: reg }];
  }

  const skip = (Math.max(1, page) - 1) * limit;

  const [alerts, total] = await Promise.all([
    RiskAlert.find(query)
      .sort({ issuedAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('destination', 'name country')
      .populate('createdBy', 'name email')
      .lean(),
    RiskAlert.countDocuments(query)
  ]);

  return {
    alerts: alerts.map((a) => ({
      id: a._id,
      title: a.title,
      description: a.description,
      advice: a.advice || '',
      category: a.category,
      severity: a.severity,
      status: a.status || 'Active',
      destination: a.destinationName || a.destination?.name || 'General Advisory',
      source: a.source || 'Admin Safety Center',
      issuedAt: a.issuedAt,
      createdByName: a.createdBy?.name || 'System Admin'
    })),
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit)
    }
  };
};

const createAdminAlert = async (adminUserId, alertData) => {
  const {
    title,
    description,
    advice,
    category,
    severity,
    destination,
    destinationName,
    source,
    issuedAt,
    date,
    status,
    isActive
  } = alertData;

  if (!title?.trim()) {
    throw new AppError('Alert title is required.', 400);
  }
  if (!description?.trim()) {
    throw new AppError('Alert description is required.', 400);
  }

  const determinedStatus = status || (isActive === false ? 'Inactive' : 'Active');
  const alertDate = issuedAt || date ? new Date(issuedAt || date) : new Date();

  const newAlert = await RiskAlert.create({
    title: title.trim(),
    description: description.trim(),
    advice: advice?.trim() || '',
    category: category || 'Security',
    severity: severity || 'Moderate',
    destinationName: (destination || destinationName || 'Global').trim(),
    source: (source || 'Official Safety Intelligence').trim(),
    status: determinedStatus,
    isActive: determinedStatus === 'Active',
    createdBy: adminUserId,
    issuedAt: alertDate
  });

  // Push real-time Socket.IO alert to active subscribers and destination rooms
  if (newAlert.isActive) {
    setImmediate(() => {
      emitNewAlert(newAlert, newAlert.destinationName).catch((err) => {
        console.error('[SafeRoute Socket Push Error]:', err.message);
      });
    });
  }

  // Asynchronously notify subscribers via email if alert is High or Critical and Active
  if (newAlert.isActive && (newAlert.severity === 'High' || newAlert.severity === 'Critical')) {
    setImmediate(() => {
      emailService.notifySubscribersForAlert(newAlert).catch((err) => {
        console.error('[SafeRoute Alert Dispatch] Notification dispatch failed:', err.message);
      });
    });
  }

  return newAlert;
};

const updateAdminAlert = async (adminUserId, alertId, alertData) => {
  const existingAlert = await RiskAlert.findById(alertId);
  if (!existingAlert) {
    throw new AppError('Safety alert not found.', 404);
  }

  if (alertData.title !== undefined) existingAlert.title = alertData.title.trim();
  if (alertData.description !== undefined) existingAlert.description = alertData.description.trim();
  if (alertData.advice !== undefined) existingAlert.advice = alertData.advice.trim();
  if (alertData.category !== undefined) existingAlert.category = alertData.category;
  if (alertData.severity !== undefined) existingAlert.severity = alertData.severity;
  if (alertData.destination !== undefined || alertData.destinationName !== undefined) {
    existingAlert.destinationName = (alertData.destination || alertData.destinationName || 'Global').trim();
  }
  if (alertData.source !== undefined) existingAlert.source = alertData.source.trim();
  if (alertData.issuedAt !== undefined || alertData.date !== undefined) {
    existingAlert.issuedAt = new Date(alertData.issuedAt || alertData.date);
  }
  if (alertData.status !== undefined) {
    existingAlert.status = alertData.status;
    existingAlert.isActive = alertData.status === 'Active';
  } else if (alertData.isActive !== undefined) {
    existingAlert.isActive = alertData.isActive;
    existingAlert.status = alertData.isActive ? 'Active' : 'Inactive';
  }

  await existingAlert.save();

  // Push real-time Socket.IO alert if active
  if (existingAlert.isActive) {
    setImmediate(() => {
      emitNewAlert(existingAlert, existingAlert.destinationName).catch((err) => {
        console.error('[SafeRoute Socket Push Error]:', err.message);
      });
    });
  }

  // If updated to active + High/Critical, notify eligible subscribers via email
  if (existingAlert.isActive && (existingAlert.severity === 'High' || existingAlert.severity === 'Critical')) {
    setImmediate(() => {
      emailService.notifySubscribersForAlert(existingAlert).catch((err) => {
        console.error('[SafeRoute Alert Dispatch] Update notification dispatch failed:', err.message);
      });
    });
  }

  return existingAlert;
};

const deleteAdminAlert = async (adminUserId, alertId) => {
  const deletedAlert = await RiskAlert.findByIdAndDelete(alertId);
  if (!deletedAlert) {
    throw new AppError('Safety alert not found.', 404);
  }
  return deletedAlert;
};

const getAdminDestinationsMonitoring = async ({ search = '', riskLevel = '', limit = 50, page = 1 } = {}) => {
  const [recentSearches, snapshots, destinations, activeAlerts] = await Promise.all([
    RecentSearch.find().sort({ searchedAt: -1 }).lean(),
    RiskSnapshot.find().sort({ createdAt: -1 }).lean(),
    Destination.find().lean(),
    RiskAlert.find({ status: 'Active', isActive: { $ne: false } }).lean()
  ]);

  const destMap = new Map();

  // 1. Process snapshots (rich risk factor breakdowns)
  for (const s of snapshots) {
    const key = (s.destination?.city || '').toLowerCase().trim();
    if (!key) continue;
    if (!destMap.has(key)) {
      destMap.set(key, {
        id: s._id,
        name: s.destination.city,
        country: s.destination.country || '',
        overallScore: s.overallScore ?? 45,
        riskLevel: (s.riskLevel || 'Moderate').toUpperCase() === 'HIGH' ? 'High' : (s.riskLevel || 'Moderate').toUpperCase() === 'LOW' ? 'Low' : 'Moderate',
        weatherScore: s.weatherScore ?? null,
        airQualityScore: s.airQualityScore ?? null,
        healthScore: s.healthScore ?? null,
        politicalScore: s.politicalScore ?? null,
        disasterScore: s.disasterScore ?? null,
        lastUpdated: s.createdAt || new Date(),
        sources: s.sources || []
      });
    }
  }

  // 2. Merge/overlay with Destination records
  for (const d of destinations) {
    const key = (d.name || '').toLowerCase().trim();
    if (!key) continue;
    if (!destMap.has(key)) {
      destMap.set(key, {
        id: d._id,
        name: d.name,
        country: d.country || '',
        overallScore: d.overallRiskScore ?? 45,
        riskLevel: d.riskLevel || 'Low',
        weatherScore: null,
        airQualityScore: null,
        healthScore: null,
        politicalScore: null,
        disasterScore: null,
        lastUpdated: d.updatedAt || d.createdAt || new Date(),
        sources: ['SafeRoute Monitored Database']
      });
    }
  }

  // 3. Merge with RecentSearch records to capture all searched destinations
  for (const r of recentSearches) {
    const cityName = r.city || r.destinationName || '';
    const key = cityName.toLowerCase().trim();
    if (!key) continue;
    if (!destMap.has(key)) {
      destMap.set(key, {
        id: r._id,
        name: cityName,
        country: r.country || '',
        overallScore: 40,
        riskLevel: r.riskLevel || 'Low',
        weatherScore: null,
        airQualityScore: null,
        healthScore: null,
        politicalScore: null,
        disasterScore: null,
        lastUpdated: r.searchedAt || new Date(),
        sources: ['Traveler Search Telemetry']
      });
    }
  }

  // Active alerts count per destination
  const activeAlertsCountMap = {};
  for (const a of activeAlerts) {
    const alertDest = (a.destinationName || '').toLowerCase().trim();
    if (alertDest) {
      activeAlertsCountMap[alertDest] = (activeAlertsCountMap[alertDest] || 0) + 1;
    }
  }

  let results = Array.from(destMap.values()).map((dest) => {
    const key = dest.name.toLowerCase().trim();
    const alertsCount = (activeAlertsCountMap[key] || 0) + (activeAlertsCountMap['global'] || 0);
    return {
      ...dest,
      activeAlertsCount: alertsCount
    };
  });

  // Apply filters
  if (search.trim()) {
    const reg = new RegExp(search.trim(), 'i');
    results = results.filter((d) => reg.test(d.name) || reg.test(d.country));
  }

  if (riskLevel && riskLevel !== 'ALL') {
    results = results.filter((d) => d.riskLevel.toLowerCase() === riskLevel.toLowerCase());
  }

  // Sort by newest updated
  results.sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated));

  const total = results.length;
  const skip = (Math.max(1, page) - 1) * limit;
  const paginated = results.slice(skip, skip + Number(limit));

  return {
    destinations: paginated,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit)
    }
  };
};

const getAdminAnalyticsReports = async ({ timeframe = 'ALL' } = {}) => {
  let dateFilter = {};

  if (timeframe === '7D') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    dateFilter = { createdAt: { $gte: d } };
  } else if (timeframe === '30D') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    dateFilter = { createdAt: { $gte: d } };
  }

  const recentSearchDateFilter = dateFilter.createdAt ? { searchedAt: dateFilter.createdAt } : {};
  const alertDateFilter = dateFilter.createdAt ? { issuedAt: dateFilter.createdAt } : {};

  const [
    totalUsers,
    totalTrips,
    destinationsSearched,
    totalSavedPlaces,
    activeAlerts,
    totalAlerts,
    userGrowth,
    tripGrowth,
    riskDistributionCounts,
    alertsByCategory,
    mostSearchedDestinations
  ] = await Promise.all([
    User.countDocuments(dateFilter),
    Trip.countDocuments(dateFilter),
    RecentSearch.countDocuments(recentSearchDateFilter),
    SavedPlace.countDocuments(dateFilter),
    RiskAlert.countDocuments({ status: 'Active', isActive: { $ne: false } }),
    RiskAlert.countDocuments(alertDateFilter),
    User.aggregate([
      ...(dateFilter.createdAt ? [{ $match: dateFilter }] : []),
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]),
    Trip.aggregate([
      ...(dateFilter.createdAt ? [{ $match: dateFilter }] : []),
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]),
    Promise.all([
      Destination.countDocuments({ riskLevel: 'Low' }),
      Destination.countDocuments({ riskLevel: 'Moderate' }),
      Destination.countDocuments({ riskLevel: 'High' })
    ]),
    RiskAlert.aggregate([
      ...(alertDateFilter.issuedAt ? [{ $match: alertDateFilter }] : []),
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]),
    RecentSearch.aggregate([
      ...(recentSearchDateFilter.searchedAt ? [{ $match: recentSearchDateFilter }] : []),
      {
        $group: {
          _id: '$destinationName',
          count: { $sum: 1 },
          country: { $first: '$country' },
          riskLevel: { $first: '$riskLevel' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ])
  ]);

  const riskTotal = (riskDistributionCounts[0] + riskDistributionCounts[1] + riskDistributionCounts[2]) || 1;

  return {
    timeframe,
    metrics: {
      totalUsers,
      totalTrips,
      destinationsSearched,
      totalSavedPlaces,
      activeAlerts,
      totalAlerts
    },
    charts: {
      userGrowth: userGrowth.map((u) => ({ date: u._id, count: u.count })),
      tripGrowth: tripGrowth.map((t) => ({ date: t._id, count: t.count })),
      riskDistribution: {
        Low: riskDistributionCounts[0] || 0,
        Moderate: riskDistributionCounts[1] || 0,
        High: riskDistributionCounts[2] || 0,
        percentages: {
          low: Math.round((riskDistributionCounts[0] / riskTotal) * 100),
          moderate: Math.round((riskDistributionCounts[1] / riskTotal) * 100),
          high: Math.round((riskDistributionCounts[2] / riskTotal) * 100)
        }
      },
      alertCategories: alertsByCategory.reduce((acc, curr) => {
        if (curr._id) acc[curr._id] = curr.count;
        return acc;
      }, {}),
      mostSearchedDestinations: mostSearchedDestinations.map((d) => ({
        destination: d._id || 'Unknown',
        country: d.country || '',
        riskLevel: d.riskLevel || 'Moderate',
        count: d.count
      }))
    }
  };
};

module.exports = {
  getAdminOverviewStats,
  getAdminUsers,
  getAdminTrips,
  getAdminAlerts,
  getAdminDestinationsMonitoring,
  getAdminAnalyticsReports,
  createAdminAlert,
  updateAdminAlert,
  deleteAdminAlert
};
