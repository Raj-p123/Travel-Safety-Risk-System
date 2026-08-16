const adminService = require('../services/adminService');
const asyncHandler = require('../utils/asyncHandler');

const getOverviewStats = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminOverviewStats();

  res.status(200).json({
    success: true,
    data
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminUsers({
    search: req.query.search,
    limit: req.query.limit,
    page: req.query.page
  });

  res.status(200).json({
    success: true,
    data
  });
});

const getTrips = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminTrips({
    search: req.query.search,
    status: req.query.status,
    limit: req.query.limit,
    page: req.query.page
  });

  res.status(200).json({
    success: true,
    data
  });
});

const getAlerts = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminAlerts({
    search: req.query.search,
    category: req.query.category,
    severity: req.query.severity,
    status: req.query.status,
    limit: req.query.limit,
    page: req.query.page
  });

  res.status(200).json({
    success: true,
    data
  });
});

const createAlert = asyncHandler(async (req, res) => {
  const alert = await adminService.createAdminAlert(req.user.id, req.body);

  res.status(201).json({
    success: true,
    data: {
      alert
    }
  });
});

const updateAlert = asyncHandler(async (req, res) => {
  const alert = await adminService.updateAdminAlert(
    req.user.id,
    req.params.id,
    req.body
  );

  res.status(200).json({
    success: true,
    data: {
      alert
    }
  });
});

const deleteAlert = asyncHandler(async (req, res) => {
  const deleted = await adminService.deleteAdminAlert(
    req.user.id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    data: {
      alert: deleted
    }
  });
});

const getDestinationsMonitoring = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminDestinationsMonitoring({
    search: req.query.search,
    riskLevel: req.query.riskLevel,
    limit: req.query.limit,
    page: req.query.page
  });

  res.status(200).json({
    success: true,
    data
  });
});

const getAnalyticsReports = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminAnalyticsReports({
    timeframe: req.query.timeframe
  });

  res.status(200).json({
    success: true,
    data
  });
});

module.exports = {
  getOverviewStats,
  getUsers,
  getTrips,
  getAlerts,
  getDestinationsMonitoring,
  getAnalyticsReports,
  createAlert,
  updateAlert,
  deleteAlert
};
