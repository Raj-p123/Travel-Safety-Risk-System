const axios = require('axios');

const AppError = require('../utils/appError');

const WHO_DON_RSS_URL = 'https://www.who.int/feeds/entity/csr/don/en/rss.xml';

const decodeHtml = (value = '') =>
  value
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

const stripHtml = (value = '') => decodeHtml(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');

const getTagValue = (item, tag) => {
  const match = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeHtml(match[1]) : '';
};

const parseRssItems = (xml = '') => {
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  return itemMatches.map((item) => ({
    title: stripHtml(getTagValue(item, 'title')),
    description: stripHtml(getTagValue(item, 'description')),
    link: getTagValue(item, 'link'),
    publishedAt: getTagValue(item, 'pubDate')
      ? new Date(getTagValue(item, 'pubDate')).toISOString()
      : null
  }));
};

const matchesDestination = (advisory, city, country) => {
  const text = `${advisory.title} ${advisory.description}`.toLowerCase();
  const cityMatch = city ? text.includes(city.toLowerCase()) : false;
  const countryMatch = country && country.length > 2
    ? text.includes(country.toLowerCase())
    : false;

  return cityMatch || countryMatch;
};

const classifySeverity = (advisory) => {
  const text = `${advisory.title} ${advisory.description}`.toLowerCase();

  if (/(death|fatal|ebola|cholera|outbreak|emergency|high risk)/.test(text)) {
    return 'HIGH';
  }

  if (/(case|cases|infection|virus|disease|warning|risk)/.test(text)) {
    return 'MODERATE';
  }

  return 'LOW';
};

const severityToScore = {
  LOW: 20,
  MODERATE: 50,
  HIGH: 80
};

const unavailableResponse = ({ city, country }) => ({
  city,
  country,
  riskScore: null,
  riskLevel: 'UNAVAILABLE',
  advisory: {
    title: 'Health data unavailable',
    severity: 'UNAVAILABLE',
    description: 'Health data unavailable',
    source: 'World Health Organization Disease Outbreak News',
    lastUpdated: null
  },
  advisories: [],
  lastUpdated: new Date().toISOString(),
  source: 'World Health Organization Disease Outbreak News'
});

const getHealthAdvisory = async ({ city, country }) => {
  const normalizedCity = city?.trim();
  const normalizedCountry = country?.trim();

  if (!normalizedCity) {
    throw new AppError('City query parameter is required', 400);
  }

  try {
    const response = await axios.get(WHO_DON_RSS_URL, {
      timeout: 9000,
      responseType: 'text'
    });
    const advisories = parseRssItems(response.data).filter((advisory) =>
      matchesDestination(advisory, normalizedCity, normalizedCountry)
    );

    if (advisories.length === 0) {
      return unavailableResponse({
        city: normalizedCity,
        country: normalizedCountry
      });
    }

    const mappedAdvisories = advisories.slice(0, 5).map((advisory) => {
      const severity = classifySeverity(advisory);

      return {
        title: advisory.title,
        severity,
        description: advisory.description || 'No description available.',
        source: 'World Health Organization Disease Outbreak News',
        url: advisory.link,
        lastUpdated: advisory.publishedAt
      };
    });
    const highestSeverity = mappedAdvisories.reduce((highest, advisory) => {
      if ((severityToScore[advisory.severity] || 0) > (severityToScore[highest] || 0)) {
        return advisory.severity;
      }

      return highest;
    }, 'LOW');

    return {
      city: normalizedCity,
      country: normalizedCountry,
      riskScore: severityToScore[highestSeverity],
      riskLevel: highestSeverity,
      advisory: mappedAdvisories[0],
      advisories: mappedAdvisories,
      lastUpdated: mappedAdvisories[0].lastUpdated || new Date().toISOString(),
      source: 'World Health Organization Disease Outbreak News'
    };
  } catch (error) {
    if (error.isOperational) {
      throw error;
    }

    return unavailableResponse({
      city: normalizedCity,
      country: normalizedCountry
    });
  }
};

const toRiskCategory = (healthData) => {
  if (healthData.riskLevel === 'UNAVAILABLE') {
    return {
      available: false,
      score: null,
      riskLevel: 'UNAVAILABLE',
      explanation: 'Health data unavailable',
      source: healthData.source,
      lastUpdated: healthData.lastUpdated,
      data: healthData
    };
  }

  return {
    available: true,
    score: healthData.riskScore,
    riskLevel: healthData.riskLevel,
    explanation: healthData.advisory.description,
    source: healthData.source,
    lastUpdated: healthData.lastUpdated,
    data: healthData
  };
};

module.exports = {
  getHealthAdvisory,
  toRiskCategory
};
