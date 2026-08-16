const axios = require('axios');

const AppError = require('../utils/appError');
const { clampScore, getRiskLevel } = require('./riskCalculationService');
const weatherService = require('./weatherService');

const USGS_EARTHQUAKE_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const SEARCH_RADIUS_KM = 500;
const LOOKBACK_DAYS = 30;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const earthRadiusKm = 6371;
  const deltaLat = toRadians(lat2 - lat1);
  const deltaLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusKm * c);
};

const getStartDate = () => {
  const date = new Date();
  date.setDate(date.getDate() - LOOKBACK_DAYS);
  return date.toISOString().slice(0, 10);
};

const mapEarthquake = (feature, destinationCoordinates) => {
  const [longitude, latitude, depth] = feature.geometry?.coordinates || [];
  const properties = feature.properties || {};

  return {
    magnitude: properties.mag,
    place: properties.place || 'Location unavailable',
    latitude,
    longitude,
    depth,
    time: properties.time ? new Date(properties.time).toISOString() : null,
    tsunami: properties.tsunami === 1,
    alert: properties.alert || 'none',
    distanceFromDestination: calculateDistanceKm(
      destinationCoordinates.lat,
      destinationCoordinates.lon,
      latitude,
      longitude
    )
  };
};

const calculateEventScore = (earthquake) => {
  const magnitudeScore = Math.min(50, Math.max(0, earthquake.magnitude || 0) * 8);
  const distanceScore = Math.max(
    0,
    30 * (1 - earthquake.distanceFromDestination / SEARCH_RADIUS_KM)
  );
  const ageHours = earthquake.time
    ? (Date.now() - new Date(earthquake.time).getTime()) / 36e5
    : LOOKBACK_DAYS * 24;
  const recencyScore = Math.max(0, 20 * (1 - ageHours / (LOOKBACK_DAYS * 24)));

  return magnitudeScore + distanceScore + recencyScore;
};

const calculateDisasterRisk = (earthquakes) => {
  if (earthquakes.length === 0) {
    return {
      riskScore: 5,
      riskLevel: 'LOW',
      explanation:
        'No significant recent earthquake events found near this destination.'
    };
  }

  const strongestEventScore = Math.max(...earthquakes.map(calculateEventScore));
  const eventVolumeScore = Math.min(20, earthquakes.length * 3);
  const riskScore = clampScore(strongestEventScore + eventVolumeScore);

  return {
    riskScore,
    riskLevel: getRiskLevel(riskScore),
    explanation:
      'System-generated disaster risk indicator based on recent USGS earthquake magnitude, distance, recency, and event volume.'
  };
};

const getEarthquakeRiskByCoordinates = async ({ city, country, lat, lon }) => {
  if (lat === undefined || lon === undefined || lat === null || lon === null) {
    throw new AppError('Missing coordinates for disaster risk lookup', 400);
  }

  try {
    const response = await axios.get(USGS_EARTHQUAKE_URL, {
      params: {
        format: 'geojson',
        latitude: lat,
        longitude: lon,
        maxradiuskm: SEARCH_RADIUS_KM,
        minmagnitude: 2.5,
        orderby: 'time',
        starttime: getStartDate()
      },
      timeout: 9000
    });

    const recentEarthquakes = (response.data?.features || [])
      .map((feature) =>
        mapEarthquake(feature, {
          lat,
          lon
        })
      )
      .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
      .slice(0, 10);
    const calculatedRisk = calculateDisasterRisk(recentEarthquakes);

    return {
      city,
      country,
      riskScore: calculatedRisk.riskScore,
      riskLevel: calculatedRisk.riskLevel,
      explanation: calculatedRisk.explanation,
      recentEarthquakes,
      totalEvents: response.data?.metadata?.count || recentEarthquakes.length,
      lastUpdated: new Date().toISOString(),
      source: 'USGS Earthquake Hazards Program'
    };
  } catch (error) {
    if (error.isOperational) {
      throw error;
    }

    if (error.response) {
      throw new AppError('USGS earthquake data is temporarily unavailable.', 503);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('USGS earthquake request timed out. Please try again.', 504);
    }

    throw new AppError('Network error while contacting USGS earthquake service.', 503);
  }
};

const getEarthquakeRiskByCity = async (city) => {
  const weather = await weatherService.getWeatherByCity(city);
  const { lat, lon } = weather.coordinates || {};

  return getEarthquakeRiskByCoordinates({
    city: weather.city,
    country: weather.country,
    lat,
    lon
  });
};

const toRiskCategory = (disasterData) => ({
  available: true,
  score: disasterData.riskScore,
  riskLevel: disasterData.riskLevel,
  explanation: disasterData.explanation,
  source: disasterData.source,
  lastUpdated: disasterData.lastUpdated,
  data: disasterData
});

module.exports = {
  getEarthquakeRiskByCity,
  getEarthquakeRiskByCoordinates,
  toRiskCategory
};
