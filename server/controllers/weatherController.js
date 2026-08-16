const weatherService = require('../services/weatherService');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

const getWeather = asyncHandler(async (req, res) => {
  const city = req.query.city?.trim();

  if (!city) {
    throw new AppError('City query parameter is required', 400);
  }

  const weather = await weatherService.getWeatherByCity(city);
  await weatherService.saveWeatherSearch(req.user?.id, weather);

  res.status(200).json({
    success: true,
    data: {
      weather
    }
  });
});

module.exports = {
  getWeather
};
