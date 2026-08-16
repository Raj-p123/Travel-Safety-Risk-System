const disasterService = require('../services/disasterService');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

const getDisasterRisk = asyncHandler(async (req, res) => {
  const city = req.query.city?.trim();

  if (!city) {
    throw new AppError('City query parameter is required', 400);
  }

  const disasterRisk = await disasterService.getEarthquakeRiskByCity(city);

  res.status(200).json({
    success: true,
    data: disasterRisk
  });
});

module.exports = {
  getDisasterRisk
};
