const Destination = require('../models/Destination');
const AppError = require('../utils/appError');
const { createRecentSearch } = require('./dashboardService');
const ensureSampleData = require('./sampleDataService');
const weatherService = require('./weatherService');
const { clampScore, getRiskLevel } = require('./riskCalculationService');

const isStormyWeather = (weather = '') =>
  ['thunderstorm', 'tornado', 'squall'].some((keyword) =>
    weather.toLowerCase().includes(keyword)
  );

const calculateWeatherRisk = (weather) => {
  let score = 10;
  const conditionText = `${weather.weather || ''} ${weather.description || ''}`.toLowerCase();

  if (weather.temperature >= 40 || weather.temperature <= -5) {
    score += 25;
  } else if (weather.temperature >= 35 || weather.temperature <= 2) {
    score += 15;
  }

  if (weather.windSpeed >= 15) {
    score += 25;
  } else if (weather.windSpeed >= 9) {
    score += 15;
  }

  if (weather.visibility <= 1000) {
    score += 20;
  } else if (weather.visibility <= 4000) {
    score += 10;
  }

  if (conditionText.includes('rain') || conditionText.includes('snow')) {
    score += 10;
  }

  if (isStormyWeather(conditionText)) {
    score += 25;
  }

  const riskScore = clampScore(score);
  return {
    score: riskScore,
    riskLevel: getRiskLevel(riskScore)
  };
};

const formatRiskLevelTitleCase = (level = '') => {
  const upper = (level || '').toUpperCase();
  if (upper === 'HIGH') return 'High';
  if (upper === 'MODERATE') return 'Moderate';
  return 'Low';
};

const liveDestinationCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache TTL

const fetchLiveDestinationData = async (dest) => {
  const destObj = dest.toObject ? dest.toObject() : dest;
  const cacheKey = (destObj.name || '').trim().toLowerCase();
  const cached = liveDestinationCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...destObj,
      ...cached.data,
      lastUpdated: cached.lastUpdated
    };
  }

  try {
    const weather = await weatherService.getWeatherByCity(destObj.name);
    const weatherRisk = calculateWeatherRisk(weather);

    const temp = Math.round(weather.temperature);
    const condition = weather.weather || weather.description || 'Clear';
    const weatherSummary = `${condition}, ${temp}°C`;

    let liveRiskScore = destObj.overallRiskScore || 25;
    if (weatherRisk && typeof weatherRisk.score === 'number') {
      liveRiskScore = Math.round((liveRiskScore * 0.7) + (weatherRisk.score * 0.3));
    }
    liveRiskScore = clampScore(liveRiskScore);
    const riskLevel = formatRiskLevelTitleCase(getRiskLevel(liveRiskScore));
    const nowIso = new Date().toISOString();

    const liveData = {
      temperature: temp,
      weatherCondition: condition,
      weatherSummary,
      overallRiskScore: liveRiskScore,
      riskLevel,
      lastUpdated: nowIso
    };

    liveDestinationCache.set(cacheKey, {
      data: liveData,
      lastUpdated: nowIso,
      expiresAt: Date.now() + CACHE_TTL_MS
    });

    return {
      ...destObj,
      ...liveData
    };
  } catch {
    const fallbackData = {
      temperature: destObj.temperature || 24,
      weatherCondition: destObj.weatherCondition || 'Clear',
      weatherSummary: destObj.weatherSummary || 'Clear, 24°C',
      overallRiskScore: destObj.overallRiskScore || 25,
      riskLevel: formatRiskLevelTitleCase(destObj.riskLevel || 'Low'),
      lastUpdated: destObj.updatedAt ? new Date(destObj.updatedAt).toISOString() : new Date().toISOString()
    };

    liveDestinationCache.set(cacheKey, {
      data: fallbackData,
      lastUpdated: fallbackData.lastUpdated,
      expiresAt: Date.now() + 60 * 1000
    });

    return {
      ...destObj,
      ...fallbackData
    };
  }
};

const searchDestinations = async (query = '', userId = null) => {
  await ensureSampleData();

  const normalizedQuery = query.trim();
  const filter = normalizedQuery
    ? {
        $or: [
          { name: new RegExp(normalizedQuery, 'i') },
          { country: new RegExp(normalizedQuery, 'i') },
          { region: new RegExp(normalizedQuery, 'i') }
        ]
      }
    : {};

  const destinations = await Destination.find(filter).sort({
    overallRiskScore: -1,
    name: 1
  });

  const seen = new Set();
  const uniqueDestinations = destinations.filter((dest) => {
    const key = `${(dest.name || '').trim().toLowerCase()}::${(dest.country || '').trim().toLowerCase()}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });

  const liveDestinations = await Promise.all(
    uniqueDestinations.map((d) => fetchLiveDestinationData(d))
  );

  if (normalizedQuery && liveDestinations.length > 0) {
    await createRecentSearch(userId, liveDestinations[0]);
  }

  return liveDestinations;
};

const getDestinationById = async (destinationId, userId = null) => {
  await ensureSampleData();

  const destination = await Destination.findById(destinationId);

  if (!destination) {
    throw new AppError('Destination not found', 404);
  }

  const liveDest = await fetchLiveDestinationData(destination);

  await createRecentSearch(userId, liveDest);

  return liveDest;
};

module.exports = {
  getDestinationById,
  searchDestinations
};
