const axios = require('axios');

const AppError = require('../utils/appError');
const weatherService = require('./weatherService');

const AIR_POLLUTION_URL = 'https://api.openweathermap.org/data/2.5/air_pollution';

const AQI_LEVELS = {
  1: 'Good',
  2: 'Fair',
  3: 'Moderate',
  4: 'Poor',
  5: 'Very Poor'
};

const AQI_RISK = {
  1: { score: 10, riskLevel: 'LOW', explanation: 'Good air quality with low travel disruption risk.' },
  2: { score: 25, riskLevel: 'LOW', explanation: 'Fair air quality with low to moderate sensitivity risk.' },
  3: { score: 50, riskLevel: 'MODERATE', explanation: 'Moderate air quality; sensitive travelers should monitor conditions.' },
  4: { score: 75, riskLevel: 'HIGH', explanation: 'Poor air quality may affect outdoor activity and sensitive travelers.' },
  5: { score: 95, riskLevel: 'HIGH', explanation: 'Very poor air quality can create significant outdoor exposure risk.' }
};

const mapAirQualityResponse = ({ city, country, payload }) => {
  const reading = payload?.list?.[0];

  if (!reading?.main?.aqi || !reading.components) {
    throw new AppError('Air quality information is temporarily unavailable.', 502);
  }

  const aqi = reading.main.aqi;
  const components = reading.components;

  return {
    city,
    country,
    aqi,
    aqiLevel: AQI_LEVELS[aqi] || 'Unknown',
    pm2_5: components.pm2_5,
    pm10: components.pm10,
    co: components.co,
    no2: components.no2,
    so2: components.so2,
    o3: components.o3,
    lastUpdated: reading.dt
      ? new Date(reading.dt * 1000).toISOString()
      : new Date().toISOString()
  };
};

const getAirQualityByCoordinates = async ({ city, country, lat, lon }) => {
  if (!process.env.OPENWEATHER_API_KEY) {
    throw new AppError('OpenWeather API key is not configured', 500);
  }

  if (lat === undefined || lon === undefined || lat === null || lon === null) {
    throw new AppError('Missing coordinates for air quality lookup', 400);
  }

  try {
    const response = await axios.get(AIR_POLLUTION_URL, {
      params: {
        lat,
        lon,
        appid: process.env.OPENWEATHER_API_KEY
      },
      timeout: 8000
    });

    return mapAirQualityResponse({
      city,
      country,
      payload: response.data
    });
  } catch (error) {
    if (error.isOperational) {
      throw error;
    }

    if (error.response?.status === 401) {
      throw new AppError('Air quality service authentication failed', 502);
    }

    if (error.response?.status === 429) {
      throw new AppError('Air quality service rate limit exceeded. Please try again later.', 429);
    }

    if (error.response) {
      throw new AppError('Air quality information is temporarily unavailable.', 503);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('Air quality request timed out. Please try again.', 504);
    }

    throw new AppError('Network error while contacting air quality service.', 503);
  }
};

const getAirQualityByCity = async (city) => {
  const weather = await weatherService.getWeatherByCity(city);
  const { lat, lon } = weather.coordinates || {};

  return getAirQualityByCoordinates({
    city: weather.city,
    country: weather.country,
    lat,
    lon
  });
};

const calculateAirQualityRisk = (airQuality) => {
  const risk = AQI_RISK[airQuality?.aqi];

  if (!risk) {
    return {
      available: false,
      score: null,
      riskLevel: 'UNAVAILABLE',
      explanation: 'Air quality information is temporarily unavailable.',
      source: 'OpenWeather Air Pollution API',
      lastUpdated: null,
      data: null
    };
  }

  // OpenWeather AQI is a 1-5 index. We map each level to a transparent
  // 0-100 travel risk score so it can participate in the overall dashboard.
  return {
    available: true,
    score: risk.score,
    riskLevel: risk.riskLevel,
    explanation: risk.explanation,
    source: 'OpenWeather Air Pollution API',
    lastUpdated: airQuality.lastUpdated,
    data: airQuality
  };
};

module.exports = {
  calculateAirQualityRisk,
  getAirQualityByCity,
  getAirQualityByCoordinates
};
