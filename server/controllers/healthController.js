const healthService = require('../services/healthService');
const asyncHandler = require('../utils/asyncHandler');

const getHealthAdvisory = asyncHandler(async (req, res) => {
  const healthAdvisory = await healthService.getHealthAdvisory({
    city: req.query.city,
    country: req.query.country
  });

  res.status(200).json({
    success: true,
    data: healthAdvisory
  });
});

module.exports = {
  getHealthAdvisory
};
