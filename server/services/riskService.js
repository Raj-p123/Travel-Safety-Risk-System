const Destination = require('../models/Destination');
const HealthAlert = require('../models/HealthAlert');
const mongoose = require('mongoose');
const PoliticalAlert = require('../models/PoliticalAlert');
const RiskAlert = require('../models/RiskAlert');
const RiskSnapshot = require('../models/RiskSnapshot');
const WeatherAlert = require('../models/WeatherAlert');
const AppError = require('../utils/appError');
const airQualityService = require('./airQualityService');
const disasterService = require('./disasterService');
const healthRiskService = require('./healthRiskService');
const newsService = require('./newsService');
const {
  calculateOverallRisk,
  clampScore,
  getRiskLevel
} = require('./riskCalculationService');
const ensureSampleData = require('./sampleDataService');
const weatherService = require('./weatherService');

const isStormyWeather = (weather = '') =>
  ['thunderstorm', 'tornado', 'squall'].some((keyword) =>
    weather.toLowerCase().includes(keyword)
  );

const calculateWeatherRisk = (weather) => {
  let score = 10;
  const reasons = [];
  const conditionText = `${weather.weather || ''} ${weather.description || ''}`.toLowerCase();

  if (weather.temperature >= 40 || weather.temperature <= -5) {
    score += 25;
    reasons.push('extreme temperature');
  } else if (weather.temperature >= 35 || weather.temperature <= 2) {
    score += 15;
    reasons.push('elevated temperature risk');
  }

  if (weather.windSpeed >= 15) {
    score += 25;
    reasons.push('high wind');
  } else if (weather.windSpeed >= 9) {
    score += 15;
    reasons.push('moderate wind');
  }

  if (weather.visibility <= 1000) {
    score += 20;
    reasons.push('poor visibility');
  } else if (weather.visibility <= 4000) {
    score += 10;
    reasons.push('reduced visibility');
  }

  if (weather.pressure <= 990 || weather.pressure >= 1035) {
    score += 10;
    reasons.push('unusual pressure');
  }

  if (conditionText.includes('rain') || conditionText.includes('snow')) {
    score += 10;
    reasons.push(weather.description || weather.weather);
  }

  if (isStormyWeather(conditionText)) {
    score += 25;
    reasons.push('storm conditions');
  }

  const riskScore = clampScore(score);

  return {
    available: true,
    score: riskScore,
    riskLevel: getRiskLevel(riskScore),
    explanation:
      reasons.length > 0
        ? `Current weather indicates ${reasons.join(', ')}.`
        : 'Current weather conditions show limited immediate disruption risk.',
    source: 'OpenWeather',
    lastUpdated: weather.lastUpdated,
    data: {
      temperature: weather.temperature,
      condition: weather.weather,
      description: weather.description,
      humidity: weather.humidity,
      windSpeed: weather.windSpeed,
      visibility: weather.visibility,
      pressure: weather.pressure,
      icon: weather.icon
    }
  };
};

const calculatePoliticalRisk = (articles) => {
  if (!articles || articles.length === 0) {
    return {
      available: true,
      score: 5,
      riskLevel: 'LOW',
      explanation: 'No recent political or security news was found for this destination.',
      source: 'NewsAPI',
      lastUpdated: new Date().toISOString(),
      articles: []
    };
  }

  const severityScore = {
    LOW: 20,
    MODERATE: 50,
    HIGH: 80
  };
  const averageSeverity =
    articles.reduce(
      (total, article) => total + (severityScore[article.severity] || 20),
      0
    ) / articles.length;
  const volumeScore = Math.min(20, articles.length * 4);
  const score = clampScore(averageSeverity + volumeScore);

  return {
    available: true,
    score,
    riskLevel: getRiskLevel(score),
    explanation: `${articles.length} relevant travel safety article${
      articles.length === 1 ? '' : 's'
    } found for this destination.`,
    source: 'NewsAPI',
    lastUpdated: new Date().toISOString(),
    articles
  };
};

const toNewsAlert = (article, destination) => ({
  severity: article.severity,
  category: article.category,
  title: article.title,
  description: article.description,
  source: article.source,
  time: article.publishedAt,
  destination,
  url: article.url
});

const buildWeatherAlerts = (weatherRisk, destination) => {
  if (!weatherRisk.available || weatherRisk.score <= 30) {
    return [];
  }

  return [
    {
      severity: weatherRisk.riskLevel,
      category: 'WEATHER',
      title: weatherRisk.data.description || weatherRisk.data.condition,
      description: weatherRisk.explanation,
      source: weatherRisk.source,
      time: weatherRisk.lastUpdated,
      destination
    }
  ];
};

const buildAirQualityAlerts = (airQualityRisk, destination) => {
  if (!airQualityRisk.available || airQualityRisk.score <= 30) {
    return [];
  }

  return [
    {
      severity: airQualityRisk.riskLevel,
      category: 'AIR_QUALITY',
      title: `Air quality is ${airQualityRisk.data.aqiLevel}`,
      description: airQualityRisk.explanation,
      source: airQualityRisk.source,
      time: airQualityRisk.lastUpdated,
      destination
    }
  ];
};

const buildDisasterAlerts = (disasterRisk, destination) => {
  if (!disasterRisk.available || disasterRisk.score <= 30) {
    return [];
  }

  return (disasterRisk.data?.recentEarthquakes || []).slice(0, 3).map((event) => ({
    severity: disasterRisk.riskLevel,
    category: 'NATURAL_DISASTER',
    title: `M${event.magnitude} earthquake near ${event.place}`,
    description: `${event.distanceFromDestination} km from destination at ${event.depth} km depth.`,
    source: disasterRisk.source,
    time: event.time,
    destination
  }));
};

const buildRecommendations = ({
  overallRiskLevel,
  airQualityRisk,
  disasterRisk,
  weatherRisk,
  politicalRisk
}) => {
  const recommendations = [];
  const weatherText = `${weatherRisk?.data?.condition || ''} ${
    weatherRisk?.data?.description || ''
  }`.toLowerCase();

  if (weatherText.includes('rain')) {
    recommendations.push('Carry rain protection and monitor weather updates.');
  }

  if (weatherRisk?.data?.windSpeed >= 9) {
    recommendations.push('Avoid exposed outdoor areas during periods of high wind.');
  }

  if (weatherRisk?.data?.visibility <= 4000) {
    recommendations.push('Allow extra travel time when visibility is reduced.');
  }

  if (airQualityRisk?.data?.aqi >= 3) {
    recommendations.push('Limit prolonged outdoor exposure when air quality is moderate or worse.');
  }

  if (airQualityRisk?.data?.aqi >= 4) {
    recommendations.push('Sensitive travelers should monitor air quality updates before outdoor plans.');
  }

  if (politicalRisk?.score > 30) {
    recommendations.push(
      'Avoid affected areas mentioned in security news and monitor official advisories.'
    );
  }

  if (disasterRisk?.score > 30) {
    recommendations.push(
      'Review recent earthquake activity and monitor official local advisories before departure.'
    );
  }

  if (overallRiskLevel === 'HIGH') {
    recommendations.push('Consider postponing non-essential travel until conditions improve.');
  }

  if (recommendations.length === 0) {
    recommendations.push('Continue monitoring weather and destination safety updates before travel.');
  }

  return recommendations;
};

const createUnavailableRisk = (source, message) => ({
  available: false,
  score: null,
  riskLevel: 'UNAVAILABLE',
  explanation: message,
  source,
  lastUpdated: null,
  error: message
});

const saveRiskSnapshot = async ({ destination, categories, overall }) => {
  if (overall.overallScore === null || mongoose.connection.readyState !== 1) {
    return null;
  }

  const city = destination?.city?.trim();
  if (!city) return null;

  const weatherScore = categories.weatherRisk?.available
    ? categories.weatherRisk.score
    : null;
  const airQualityScore = categories.airQualityRisk?.available
    ? categories.airQualityRisk.score
    : null;
  const politicalScore = categories.politicalRisk?.available
    ? categories.politicalRisk.score
    : null;
  const healthScore = categories.healthRisk?.available
    ? categories.healthRisk.score
    : null;
  const disasterScore = categories.disasterRisk?.available
    ? categories.disasterRisk.score
    : null;

  const activeSources = Object.values(categories)
    .filter((category) => category?.available)
    .map((category) => category.source);

  // Deduplication check: if a snapshot for this city exists within the last 2 minutes, update it
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  const existingRecent = await RiskSnapshot.findOne({
    'destination.city': new RegExp(`^${city}$`, 'i'),
    createdAt: { $gte: twoMinutesAgo }
  }).sort({ createdAt: -1 });

  if (existingRecent) {
    existingRecent.destination = destination;
    existingRecent.weatherScore = weatherScore;
    existingRecent.airQualityScore = airQualityScore;
    existingRecent.politicalScore = politicalScore;
    existingRecent.healthScore = healthScore;
    existingRecent.disasterScore = disasterScore;
    existingRecent.overallScore = overall.overallScore;
    existingRecent.riskLevel = overall.overallRiskLevel;
    existingRecent.sources = activeSources;
    existingRecent.createdAt = new Date();
    return existingRecent.save();
  }

  return RiskSnapshot.create({
    destination,
    weatherScore,
    airQualityScore,
    politicalScore,
    healthScore,
    disasterScore,
    overallScore: overall.overallScore,
    riskLevel: overall.overallRiskLevel,
    sources: activeSources,
    createdAt: new Date()
  });
};

const getRiskHistory = async ({ destination, city, country, range = '7d' }) => {
  const targetCity = city || destination;
  if (!targetCity || mongoose.connection.readyState !== 1) {
    return {
      destination: targetCity || '',
      country: country || '',
      range,
      available: false,
      summary: null,
      history: [],
      message: 'No historical risk data available yet.'
    };
  }

  const query = {
    'destination.city': new RegExp(`^${targetCity.trim()}$`, 'i')
  };

  const now = Date.now();
  if (range === '24h') {
    query.createdAt = { $gte: new Date(now - 24 * 60 * 60 * 1000) };
  } else if (range === '7d') {
    query.createdAt = { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) };
  } else if (range === '30d') {
    query.createdAt = { $gte: new Date(now - 30 * 24 * 60 * 60 * 1000) };
  }

  const snapshots = await RiskSnapshot.find(query)
    .sort({ createdAt: 1 })
    .lean();

  const history = (snapshots || []).map((s) => ({
    id: String(s._id),
    timestamp: s.createdAt,
    overallScore: s.overallScore,
    safetyScore: s.overallScore,
    riskLevel: s.riskLevel,
    weatherRisk: typeof s.weatherScore === 'number' ? s.weatherScore : null,
    airQualityRisk:
      typeof s.airQualityScore === 'number' ? s.airQualityScore : null,
    politicalSecurityRisk:
      typeof s.politicalScore === 'number' ? s.politicalScore : null,
    healthRisk: typeof s.healthScore === 'number' ? s.healthScore : null,
    naturalDisasterRisk:
      typeof s.disasterScore === 'number' ? s.disasterScore : null
  }));

  let summary = null;
  if (history.length > 0) {
    const currentScore = history[history.length - 1].overallScore;
    const previousScore =
      history.length > 1
        ? history[history.length - 2].overallScore
        : currentScore;
    const change = currentScore - previousScore;
    const trend =
      change > 0
        ? 'Safety Improved'
        : change < 0
          ? 'Risk Increased'
          : 'Stable';

    const scores = history
      .map((h) => h.overallScore)
      .filter((s) => typeof s === 'number');
    const highestSafetyScore = Math.max(...scores);
    const lowestSafetyScore = Math.min(...scores);

    summary = {
      currentScore,
      previousScore,
      change,
      trend,
      highestSafetyScore,
      lowestSafetyScore,
      lastUpdated: history[history.length - 1].timestamp
    };
  }

  return {
    destination: targetCity,
    country: country || snapshots[0]?.destination?.country || '',
    range,
    available: history.length > 0,
    summary,
    history,
    message:
      history.length === 0
        ? 'No historical risk data available yet. Load this destination again as new risk updates are recorded.'
        : history.length === 1
          ? 'Historical trend will become more meaningful as more risk updates are recorded.'
          : null
  };
};

const fetchRiskTrendForCity = async (cityName) => {
  return getRiskHistory({ city: cityName, range: '7d' });
};

const getRiskDashboard = async (destinationId) => {
  await ensureSampleData();

  let destination = null;
  if (mongoose.Types.ObjectId.isValid(destinationId)) {
    destination = await Destination.findById(destinationId);
  }

  if (!destination) {
    destination = await Destination.findOne({
      $or: [
        { name: new RegExp(`^${destinationId}$`, 'i') },
        { city: new RegExp(`^${destinationId}$`, 'i') }
      ]
    });
  }

  if (!destination) {
    // Fall back to dynamic risk calculation for named city
    return getDynamicRiskDashboard({ city: destinationId });
  }

  const [riskAlerts, weatherAlerts, healthAlerts, politicalAlerts] =
    await Promise.all([
      RiskAlert.find({
        $or: [
          { destination: destination._id },
          { destinationName: new RegExp(`^${destination.name}$`, 'i') },
          { destinationName: 'Global' }
        ],
        status: 'Active',
        isActive: { $ne: false }
      }).sort({ issuedAt: -1 }),
      WeatherAlert.find({ destination: destination._id }).sort({ issuedAt: -1 }),
      HealthAlert.find({ destination: destination._id }).sort({ issuedAt: -1 }),
      PoliticalAlert.find({ destination: destination._id }).sort({ issuedAt: -1 })
    ]);

  const riskTrend = await fetchRiskTrendForCity(destination.name || destination.city);

  return {
    destination,
    riskAlerts,
    weatherAlerts,
    healthAlerts,
    politicalAlerts,
    riskTrend
  };
};

const getDynamicRiskDashboard = async ({ city, country }) => {
  const normalizedCity = city?.trim();
  const normalizedCountry = country?.trim();

  if (!normalizedCity) {
    throw new AppError('City query parameter is required', 400);
  }

  const destination = {
    city: normalizedCity,
    country: normalizedCountry || null
  };

  const [weatherResult, newsResult, healthRisk] =
    await Promise.all([
      weatherService.getWeatherByCity(normalizedCity).then(
        (weather) => ({
          ok: true,
          value: weather
        }),
        (error) => ({
          ok: false,
          error
        })
      ),
      newsService.getTravelSafetyNews({
        city: normalizedCity,
        country: normalizedCountry
      }).then(
        (articles) => ({
          ok: true,
          value: articles
        }),
        (error) => ({
          ok: false,
          error
        })
      ),
      healthRiskService.getHealthRisk({ city: normalizedCity, country: normalizedCountry })
    ]);

  const weatherRisk = weatherResult.ok
    ? calculateWeatherRisk(weatherResult.value)
    : createUnavailableRisk(
        'OpenWeather',
        weatherResult.error?.message || 'Weather risk data is temporarily unavailable.'
      );
  const airQualityResult = weatherResult.ok
    ? await airQualityService.getAirQualityByCoordinates({
        city: weatherResult.value.city,
        country: weatherResult.value.country,
        lat: weatherResult.value.coordinates?.lat,
        lon: weatherResult.value.coordinates?.lon
      }).then(
        (airQuality) => ({
          ok: true,
          value: airQuality
        }),
        (error) => ({
          ok: false,
          error
        })
      )
    : {
        ok: false,
        error: weatherResult.error
      };
  const airQualityRisk = airQualityResult.ok
    ? airQualityService.calculateAirQualityRisk(airQualityResult.value)
    : createUnavailableRisk(
        'OpenWeather Air Pollution API',
        airQualityResult.error?.message ||
          'Air quality information is temporarily unavailable.'
      );
  const politicalRisk = newsResult.ok
    ? calculatePoliticalRisk(newsResult.value)
    : createUnavailableRisk(
        'NewsAPI',
        newsResult.error?.message || 'Political and security news is temporarily unavailable.'
      );
  const disasterResult = weatherResult.ok
    ? await disasterService.getEarthquakeRiskByCoordinates({
        city: weatherResult.value.city,
        country: weatherResult.value.country,
        lat: weatherResult.value.coordinates?.lat,
        lon: weatherResult.value.coordinates?.lon
      }).then(
        (disaster) => ({
          ok: true,
          value: disaster
        }),
        (error) => ({
          ok: false,
          error
        })
      )
    : {
        ok: false,
        error: weatherResult.error
      };
  const disasterRisk = disasterResult.ok
    ? disasterService.toRiskCategory(disasterResult.value)
    : createUnavailableRisk(
        'USGS Earthquake Hazards Program',
        disasterResult.error?.message || 'USGS earthquake data is temporarily unavailable.'
      );

  const categories = {
    weatherRisk,
    airQualityRisk,
    politicalRisk,
    healthRisk,
    disasterRisk
  };
  const overall = calculateOverallRisk(categories);
  const resolvedDestination = {
    city: weatherResult.ok ? weatherResult.value.city : normalizedCity,
    country: weatherResult.ok ? weatherResult.value.country : normalizedCountry,
    coordinates: weatherResult.ok ? weatherResult.value.coordinates : null
  };

  const dbAlerts = await RiskAlert.find({
    $or: [
      { destinationName: new RegExp(`^${resolvedDestination.city}$`, 'i') },
      { destinationName: new RegExp(`^${normalizedCity}$`, 'i') },
      { destinationName: 'Global' }
    ],
    status: 'Active',
    isActive: { $ne: false }
  })
    .sort({ issuedAt: -1 })
    .lean()
    .catch(() => []);

  const formattedDbAlerts = dbAlerts.map((a) => ({
    title: a.title,
    description: a.description + (a.advice ? ` Advisory: ${a.advice}` : ''),
    category: a.category,
    severity: (a.severity || 'MODERATE').toUpperCase(),
    source: a.source || 'Official Safety Intelligence',
    time: a.issuedAt ? a.issuedAt.toISOString() : new Date().toISOString(),
    destination: {
      city: a.destinationName || resolvedDestination.city,
      country: resolvedDestination.country || ''
    }
  }));

  const alerts = [
    ...formattedDbAlerts,
    ...buildWeatherAlerts(weatherRisk, resolvedDestination),
    ...buildAirQualityAlerts(airQualityRisk, resolvedDestination),
    ...buildDisasterAlerts(disasterRisk, resolvedDestination),
    ...(politicalRisk.articles || []).map((article) =>
      toNewsAlert(article, resolvedDestination)
    )
  ];
  const recommendations = buildRecommendations({
    overallRiskLevel: overall.overallRiskLevel,
    airQualityRisk,
    disasterRisk,
    weatherRisk,
    politicalRisk
  });

  await saveRiskSnapshot({
    destination: resolvedDestination,
    categories,
    overall
  }).catch(() => null);

  const riskTrend = await fetchRiskTrendForCity(resolvedDestination.city);

  return {
    destination: resolvedDestination,
    overallScore: overall.overallScore,
    overallRiskLevel: overall.overallRiskLevel,
    unavailableCategories: overall.unavailableCategories,
    weatherRisk,
    airQualityRisk,
    politicalRisk,
    healthRisk,
    disasterRisk,
    alerts,
    recommendations,
    riskTrend,
    lastUpdated: new Date().toISOString()
  };
};

module.exports = {
  getDynamicRiskDashboard,
  getRiskDashboard,
  getRiskHistory
};
