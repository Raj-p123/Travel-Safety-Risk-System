const riskService = require('../services/riskService');
const asyncHandler = require('../utils/asyncHandler');

const getRiskDashboard = asyncHandler(async (req, res) => {
  const dashboard = await riskService.getRiskDashboard(req.params.destinationId);

  res.status(200).json({
    success: true,
    data: dashboard
  });
});

const getDynamicRiskDashboard = asyncHandler(async (req, res) => {
  const dashboard = await riskService.getDynamicRiskDashboard({
    city: req.query.city,
    country: req.query.country
  });

  res.status(200).json({
    success: true,
    data: dashboard
  });
});

const getRiskHistory = asyncHandler(async (req, res) => {
  const destination = req.query.destination || req.query.city;
  const country = req.query.country;
  const range = req.query.range || '7d';

  const historyData = await riskService.getRiskHistory({
    destination,
    city: destination,
    country,
    range
  });

  res.status(200).json({
    success: true,
    data: historyData
  });
});

module.exports = {
  getDynamicRiskDashboard,
  getRiskDashboard,
  getRiskHistory
};
