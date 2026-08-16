const axios = require('axios');

const AppError = require('../utils/appError');

const REST_COUNTRIES_BASE_URL = 'https://restcountries.com/v3.1';

const formatCurrencies = (currencies = {}) => {
  if (Array.isArray(currencies)) {
    return currencies.map((currency) => ({
      code: currency.code,
      name: currency.name,
      symbol: currency.symbol
    }));
  }

  return Object.entries(currencies).map(([code, currency]) => ({
    code,
    name: currency.name,
    symbol: currency.symbol
  }));
};

const formatLanguages = (languages = {}) => {
  if (Array.isArray(languages)) {
    return languages
      .map((language) => language.name || language.native_name || language)
      .filter(Boolean);
  }

  return Object.values(languages);
};

const selectCountryPayload = (data) => {
  if (data?.errors?.length) {
    const message = data.errors.map((error) => error.message).join(' ');
    throw new AppError(message || 'Country information service returned an error', 503);
  }

  if (data?.data?.objects?.length) {
    return data.data.objects[0];
  }

  if (Array.isArray(data)) {
    return data[0];
  }

  return data;
};

const isCountryCode = (value) => /^[a-z]{2,3}$/i.test(value);

const FALLBACK_COUNTRIES = {
  IN: {
    countryName: 'India',
    officialName: 'Republic of India',
    capital: 'New Delhi',
    currency: [{ code: 'INR', name: 'Indian Rupee', symbol: '₹' }],
    languages: ['Hindi', 'English'],
    population: 1408044253,
    region: 'Asia',
    subregion: 'Southern Asia',
    timezone: ['UTC+05:30'],
    callingCode: '+91',
    flag: 'https://flagcdn.com/w320/in.png'
  },
  US: {
    countryName: 'United States',
    officialName: 'United States of America',
    capital: 'Washington, D.C.',
    currency: [{ code: 'USD', name: 'United States Dollar', symbol: '$' }],
    languages: ['English'],
    population: 331893745,
    region: 'Americas',
    subregion: 'North America',
    timezone: ['UTC-05:00', 'UTC-06:00', 'UTC-07:00', 'UTC-08:00'],
    callingCode: '+1',
    flag: 'https://flagcdn.com/w320/us.png'
  },
  JP: {
    countryName: 'Japan',
    officialName: 'State of Japan',
    capital: 'Tokyo',
    currency: [{ code: 'JPY', name: 'Japanese Yen', symbol: '¥' }],
    languages: ['Japanese'],
    population: 125584838,
    region: 'Asia',
    subregion: 'Eastern Asia',
    timezone: ['UTC+09:00'],
    callingCode: '+81',
    flag: 'https://flagcdn.com/w320/jp.png'
  },
  FR: {
    countryName: 'France',
    officialName: 'French Republic',
    capital: 'Paris',
    currency: [{ code: 'EUR', name: 'Euro', symbol: '€' }],
    languages: ['French'],
    population: 67749632,
    region: 'Europe',
    subregion: 'Western Europe',
    timezone: ['UTC+01:00'],
    callingCode: '+33',
    flag: 'https://flagcdn.com/w320/fr.png'
  },
  GB: {
    countryName: 'United Kingdom',
    officialName: 'United Kingdom of Great Britain and Northern Ireland',
    capital: 'London',
    currency: [{ code: 'GBP', name: 'British Pound', symbol: '£' }],
    languages: ['English'],
    population: 67081234,
    region: 'Europe',
    subregion: 'Northern Europe',
    timezone: ['UTC+00:00'],
    callingCode: '+44',
    flag: 'https://flagcdn.com/w320/gb.png'
  },
  DE: {
    countryName: 'Germany',
    officialName: 'Federal Republic of Germany',
    capital: 'Berlin',
    currency: [{ code: 'EUR', name: 'Euro', symbol: '€' }],
    languages: ['German'],
    population: 83200000,
    region: 'Europe',
    subregion: 'Western Europe',
    timezone: ['UTC+01:00'],
    callingCode: '+49',
    flag: 'https://flagcdn.com/w320/de.png'
  },
  TH: {
    countryName: 'Thailand',
    officialName: 'Kingdom of Thailand',
    capital: 'Bangkok',
    currency: [{ code: 'THB', name: 'Thai Baht', symbol: '฿' }],
    languages: ['Thai'],
    population: 69950850,
    region: 'Asia',
    subregion: 'South-Eastern Asia',
    timezone: ['UTC+07:00'],
    callingCode: '+66',
    flag: 'https://flagcdn.com/w320/th.png'
  },
  SG: {
    countryName: 'Singapore',
    officialName: 'Republic of Singapore',
    capital: 'Singapore',
    currency: [{ code: 'SGD', name: 'Singapore Dollar', symbol: '$' }],
    languages: ['English', 'Malay', 'Mandarin', 'Tamil'],
    population: 5453600,
    region: 'Asia',
    subregion: 'South-Eastern Asia',
    timezone: ['UTC+08:00'],
    callingCode: '+65',
    flag: 'https://flagcdn.com/w320/sg.png'
  },
  AE: {
    countryName: 'United Arab Emirates',
    officialName: 'United Arab Emirates',
    capital: 'Abu Dhabi',
    currency: [{ code: 'AED', name: 'United Arab Emirates Dirham', symbol: 'د.إ' }],
    languages: ['Arabic'],
    population: 9890400,
    region: 'Asia',
    subregion: 'Western Asia',
    timezone: ['UTC+04:00'],
    callingCode: '+971',
    flag: 'https://flagcdn.com/w320/ae.png'
  }
};

const formatCallingCode = (idd = {}) => {
  if (!idd.root) {
    return 'Not available';
  }

  const suffixes = idd.suffixes?.length ? idd.suffixes : [''];
  return suffixes.map((suffix) => `${idd.root}${suffix}`).join(', ');
};

const mapCountryResponse = (payload, fallbackCode = null) => {
  if (!payload?.name && !payload?.names) {
    throw new AppError('Country information was not found in the API response', 502);
  }

  const countryName =
    typeof payload.name === 'string'
      ? payload.name
      : payload.name?.common || payload.names?.common;
  const officialName =
    typeof payload.name === 'string'
      ? payload.officialName || payload.name
      : payload.name?.official || payload.names?.official || countryName;
  const timezone = payload.timezones || [];
  const capital = Array.isArray(payload.capital)
    ? payload.capital[0] || 'Not available'
    : payload.capital ||
      payload.capitals?.find((capitalItem) => capitalItem.attributes?.primary)
        ?.name ||
      payload.capitals?.[0]?.name ||
      'Not available';
  const callingCode = payload.calling_codes?.length
    ? payload.calling_codes.map((code) => `+${code}`).join(', ')
    : formatCallingCode(payload.idd);

  return {
    countryName,
    officialName,
    flag:
      payload.flags?.png ||
      payload.flags?.svg ||
      payload.flag?.url_png ||
      payload.flag?.url_svg ||
      payload.flag ||
      null,
    flagAlt:
      payload.flags?.alt ||
      payload.flag?.description ||
      `${countryName || 'Country'} flag`,
    capital,
    currency: formatCurrencies(payload.currencies),
    languages: formatLanguages(payload.languages),
    population: payload.population,
    region: payload.region || 'Not available',
    subregion: payload.subregion || 'Not available',
    timezone,
    timeZone: timezone,
    callingCode,
    countryCode: fallbackCode
  };
};

const getCountryByName = async (country) => {
  const query = country?.trim();

  if (!query) {
    throw new AppError('Country query parameter is required', 400);
  }

  const queryIsCountryCode = isCountryCode(query);
  const endpoint = queryIsCountryCode
    ? `${REST_COUNTRIES_BASE_URL}/alpha/${encodeURIComponent(query.toUpperCase())}`
    : `${REST_COUNTRIES_BASE_URL}/name/${encodeURIComponent(query)}`;

  const uppercaseKey = query.toUpperCase();
  const fallbackMatch =
    FALLBACK_COUNTRIES[uppercaseKey] ||
    Object.values(FALLBACK_COUNTRIES).find(
      (c) =>
        c.countryName.toLowerCase() === query.toLowerCase() ||
        c.officialName.toLowerCase() === query.toLowerCase()
    );

  try {
    const response = await axios.get(endpoint, {
      params: queryIsCountryCode ? {} : { fullText: true },
      timeout: 8000
    });

    const countryData = selectCountryPayload(response.data);

    return mapCountryResponse(
      countryData,
      queryIsCountryCode ? query.toUpperCase() : null
    );
  } catch (error) {
    if (fallbackMatch) {
      return {
        ...fallbackMatch,
        flagAlt: `${fallbackMatch.countryName} flag`,
        countryCode: queryIsCountryCode ? uppercaseKey : null
      };
    }

    if (error.isOperational) {
      throw error;
    }

    if (error.response?.status === 404) {
      throw new AppError('Country not found. Please check the country name.', 404);
    }

    if (error.response?.status === 429) {
      throw new AppError('Country information service rate limit exceeded. Please try again later.', 429);
    }

    if (error.response) {
      throw new AppError('Country information service is currently unavailable', 503);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('Country information request timed out. Please try again.', 504);
    }

    throw new AppError('Network error while contacting country information service. Please try again.', 503);
  }
};

module.exports = {
  getCountryByName
};
