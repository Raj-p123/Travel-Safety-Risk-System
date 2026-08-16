const axios = require('axios');

const RecentSearch = require('../models/RecentSearch');
const AppError = require('../utils/appError');

const OPENWEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';

const formatUnixTime = (timestamp, timezoneOffset = 0) => {
  if (!timestamp) {
    return null;
  }

  // OpenWeather stores sunrise/sunset as UTC epoch seconds. The timezone offset
  // makes the returned ISO value line up with the searched city's local time.
  return new Date((timestamp + timezoneOffset) * 1000).toISOString();
};

const mapWeatherResponse = (payload) => ({
  city: payload.name,
  country: payload.sys?.country,
  temperature: payload.main?.temp,
  feelsLike: payload.main?.feels_like,
  humidity: payload.main?.humidity,
  pressure: payload.main?.pressure,
  windSpeed: payload.wind?.speed,
  visibility: payload.visibility,
  weather: payload.weather?.[0]?.main,
  description: payload.weather?.[0]?.description,
  icon: payload.weather?.[0]?.icon
    ? `https://openweathermap.org/img/wn/${payload.weather[0].icon}@2x.png`
    : null,
  sunrise: formatUnixTime(payload.sys?.sunrise, payload.timezone),
  sunset: formatUnixTime(payload.sys?.sunset, payload.timezone),
  coordinates: {
    lat: payload.coord?.lat,
    lon: payload.coord?.lon
  },
  lastUpdated: payload.dt
    ? new Date(payload.dt * 1000).toISOString()
    : new Date().toISOString()
});

const getWeatherByCity = async (city) => {
  if (!process.env.OPENWEATHER_API_KEY) {
    throw new AppError('OpenWeather API key is not configured', 500);
  }

  try {
    const response = await axios.get(OPENWEATHER_URL, {
      params: {
        appid: process.env.OPENWEATHER_API_KEY,
        q: city,
        units: 'metric'
      },
      timeout: 8000
    });

    return mapWeatherResponse(response.data);
  } catch (error) {
    if (error.response?.status === 404) {
      throw new AppError('Invalid city. Please check the spelling and try again.', 404);
    }

    if (error.response?.status === 401) {
      throw new AppError('Weather service authentication failed', 502);
    }

    if (error.response?.status === 429) {
      throw new AppError('OpenWeather rate limit exceeded. Please try again later.', 429);
    }

    if (error.response) {
      throw new AppError('Weather service is currently unavailable', 503);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('Weather service request timed out. Please try again.', 504);
    }

    throw new AppError('Network error while contacting weather service. Please try again.', 503);
  }
};

const saveWeatherSearch = async (userId, weatherData) => {
  if (!userId || !weatherData?.city) {
    return null;
  }

  return RecentSearch.create({
    user: userId,
    userId,
    destinationName: weatherData.city,
    city: weatherData.city,
    country: weatherData.country || 'Unknown',
    riskLevel: 'Low',
    searchedAt: new Date()
  });
};

module.exports = {
  getWeatherByCity,
  saveWeatherSearch
};
