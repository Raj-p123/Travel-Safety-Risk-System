const airQualityService = require('../services/airQualityService');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

const getAirQuality = asyncHandler(async (req, res) => {
  const city = req.query.city?.trim();

  if (!city) {
    throw new AppError('City query parameter is required', 400);
  }

  const airQuality = await airQualityService.getAirQualityByCity(city);

  res.status(200).json({
    success: true,
    data: airQuality
  });
});

module.exports = {
  getAirQuality
};
