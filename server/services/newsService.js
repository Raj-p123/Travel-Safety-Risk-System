const axios = require('axios');
require('dotenv').config();

const AppError = require('../utils/appError');

const NEWS_API_URL = 'https://newsapi.org/v2/everything';
const PAGE_SIZE = 12;

const CATEGORY_KEYWORDS = {
  NATURAL_DISASTER: [
    'earthquake',
    'flood',
    'wildfire',
    'landslide',
    'cyclone',
    'hurricane',
    'typhoon',
    'tsunami',
    'disaster'
  ],
  SECURITY: [
    'attack',
    'terror',
    'crime',
    'violence',
    'shooting',
    'security',
    'threat',
    'unrest'
  ],
  POLITICAL: ['protest', 'strike', 'riot', 'political', 'election', 'coup'],
  WEATHER: ['weather', 'storm', 'rain', 'heatwave', 'snow', 'fog', 'warning'],
  HEALTH: ['health', 'disease', 'outbreak', 'virus', 'hospital', 'epidemic'],
  TRAVEL: ['travel', 'airport', 'flight', 'tourist', 'tourism', 'transport']
};

const SAFETY_KEYWORDS = [
  'travel',
  'safety',
  'warning',
  'security',
  'disaster',
  'protest',
  'political',
  'emergency',
  'weather',
  'health',
  'attack',
  'strike',
  'alert',
  'advisory',
  'evacuation',
  'flood',
  'storm',
  'outbreak'
];

const HIGH_SEVERITY_KEYWORDS = [
  'attack',
  'terror',
  'earthquake',
  'tsunami',
  'evacuation',
  'emergency',
  'dead',
  'killed',
  'fatal',
  'outbreak',
  'disaster'
];

const MODERATE_SEVERITY_KEYWORDS = [
  'warning',
  'protest',
  'strike',
  'security',
  'storm',
  'flood',
  'advisory',
  'unrest',
  'alert'
];

const buildNewsQuery = (city, country) => {
  const destination = `"${city}"`;
  const countryTerm = country && country.length > 2 ? ` OR "${country}"` : '';
  const safetyTerms = SAFETY_KEYWORDS.map((keyword) => `"${keyword}"`).join(' OR ');

  return `(${destination}${countryTerm}) AND (${safetyTerms})`;
};

const includesAny = (text, keywords) =>
  keywords.some((keyword) => text.includes(keyword));

const normalizeText = (...values) =>
  values
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

const getArticleCategory = (articleText) => {
  const matchedCategory = Object.entries(CATEGORY_KEYWORDS).find(([, keywords]) =>
    includesAny(articleText, keywords)
  );

  return matchedCategory?.[0] || 'GENERAL';
};

const getArticleSeverity = (articleText) => {
  if (includesAny(articleText, HIGH_SEVERITY_KEYWORDS)) {
    return 'HIGH';
  }

  if (includesAny(articleText, MODERATE_SEVERITY_KEYWORDS)) {
    return 'MODERATE';
  }

  return 'LOW';
};

const isRelevantArticle = (article, city, country) => {
  const articleText = normalizeText(
    article.title,
    article.description,
    article.content
  );
  const hasDestination = articleText.includes(city.toLowerCase());
  const hasCountry =
    country && country.length > 2 ? articleText.includes(country.toLowerCase()) : false;
  const hasSafetySignal = includesAny(articleText, SAFETY_KEYWORDS);

  return (hasDestination || hasCountry) && hasSafetySignal;
};

const mapArticle = (article) => {
  const articleText = normalizeText(
    article.title,
    article.description,
    article.content
  );

  return {
    title: article.title,
    description: article.description || 'No description available.',
    source: article.source?.name || 'Unknown source',
    url: article.url,
    publishedAt: article.publishedAt,
    imageUrl: article.urlToImage || null,
    category: getArticleCategory(articleText),
    severity: getArticleSeverity(articleText)
  };
};

const getRecentFromDate = () => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return date.toISOString().slice(0, 10);
};

const getTravelSafetyNews = async ({ city, country }) => {
  if (!process.env.NEWS_API_KEY) {
    throw new AppError('News API configuration is missing on the server.', 500);
  }

  const normalizedCity = city?.trim();
  const normalizedCountry = country?.trim();

  if (!normalizedCity) {
    throw new AppError('City query parameter is required', 400);
  }

  try {
    const response = await axios.get(NEWS_API_URL, {
      params: {
        q: buildNewsQuery(normalizedCity, normalizedCountry),
        apiKey: process.env.NEWS_API_KEY,
        searchIn: 'title,description,content',
        language: 'en',
        sortBy: 'relevancy',
        from: getRecentFromDate(),
        pageSize: PAGE_SIZE,
        page: 1
      },
      timeout: 9000
    });

    if (response.data?.status === 'error') {
      if (response.data.code === 'apiKeyMissing') {
        throw new AppError('News API configuration is missing on the server.', 500);
      }

      if (['apiKeyInvalid', 'apiKeyDisabled'].includes(response.data.code)) {
        throw new AppError('News service authentication failed.', 502);
      }

      if (['apiKeyExhausted', 'rateLimited'].includes(response.data.code)) {
        throw new AppError('News service rate limit exceeded. Please try again later.', 429);
      }

      throw new AppError(
        response.data.message || 'Travel news is temporarily unavailable.',
        502
      );
    }

    const seenUrls = new Set();
    const articles = (response.data?.articles || [])
      .filter((article) => article.title && article.url)
      .filter((article) => {
        if (seenUrls.has(article.url)) {
          return false;
        }

        seenUrls.add(article.url);
        return isRelevantArticle(article, normalizedCity, normalizedCountry);
      })
      .map(mapArticle)
      .slice(0, 6);

    return articles;
  } catch (error) {
    if (error.isOperational) {
      throw error;
    }

    const newsApiCode = error.response?.data?.code;

    if (newsApiCode === 'apiKeyMissing') {
      throw new AppError('News API configuration is missing on the server.', 500);
    }

    if (
      newsApiCode === 'rateLimited' ||
      newsApiCode === 'apiKeyExhausted' ||
      error.response?.status === 429
    ) {
      throw new AppError('News service rate limit exceeded. Please try again later.', 429);
    }

    if (['apiKeyInvalid', 'apiKeyDisabled'].includes(newsApiCode)) {
      throw new AppError('News service authentication failed.', 502);
    }

    if (error.response?.status === 400) {
      throw new AppError('Invalid news search parameters.', 400);
    }

    if (error.response) {
      throw new AppError('Travel news is temporarily unavailable.', 503);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('Travel news request timed out. Please try again.', 504);
    }

    throw new AppError('Network error while contacting NewsAPI.', 503);
  }
};

module.exports = {
  getTravelSafetyNews
};
