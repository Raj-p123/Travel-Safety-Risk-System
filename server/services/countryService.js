const axios = require('axios');

const AppError = require('../utils/appError');

const OPEN_COUNTRIES_URL =
  'https://raw.githubusercontent.com/mledoze/countries/master/countries.json';

let cachedCountriesList = null;
let lastFetchTimestamp = 0;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const formatCurrencies = (currencies = {}) => {
  if (Array.isArray(currencies)) {
    return currencies.map((currency) => ({
      code: currency.code || currency.name,
      name: currency.name || currency.code,
      symbol: currency.symbol || ''
    }));
  }

  if (typeof currencies === 'object' && currencies !== null) {
    return Object.entries(currencies).map(([code, currency]) => ({
      code,
      name: currency.name || code,
      symbol: currency.symbol || ''
    }));
  }

  return [];
};

const formatLanguages = (languages = {}) => {
  if (Array.isArray(languages)) {
    return languages
      .map((language) => language.name || language.native_name || language)
      .filter(Boolean);
  }

  if (typeof languages === 'object' && languages !== null) {
    return Object.values(languages);
  }

  return [];
};

const isCountryCode = (value) => /^[a-z]{2,3}$/i.test(value);

const FALLBACK_COUNTRIES = {
  NP: {
    countryName: 'Nepal',
    officialName: 'Federal Democratic Republic of Nepal',
    capital: 'Kathmandu',
    currency: [{ code: 'NPR', name: 'Nepalese rupee', symbol: '₨' }],
    languages: ['Nepali'],
    population: 29136808,
    region: 'Asia',
    subregion: 'Southern Asia',
    timezone: ['UTC+05:45'],
    timeZone: ['UTC+05:45'],
    callingCode: '+977',
    flag: 'https://flagcdn.com/w320/np.png',
    flagAlt: 'Nepal flag',
    countryCode: 'NP'
  },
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
    timeZone: ['UTC+05:30'],
    callingCode: '+91',
    flag: 'https://flagcdn.com/w320/in.png',
    flagAlt: 'India flag',
    countryCode: 'IN'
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
    timeZone: ['UTC-05:00', 'UTC-06:00', 'UTC-07:00', 'UTC-08:00'],
    callingCode: '+1',
    flag: 'https://flagcdn.com/w320/us.png',
    flagAlt: 'United States flag',
    countryCode: 'US'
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
    timeZone: ['UTC+09:00'],
    callingCode: '+81',
    flag: 'https://flagcdn.com/w320/jp.png',
    flagAlt: 'Japan flag',
    countryCode: 'JP'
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
    timeZone: ['UTC+01:00'],
    callingCode: '+33',
    flag: 'https://flagcdn.com/w320/fr.png',
    flagAlt: 'France flag',
    countryCode: 'FR'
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
    timeZone: ['UTC+00:00'],
    callingCode: '+44',
    flag: 'https://flagcdn.com/w320/gb.png',
    flagAlt: 'United Kingdom flag',
    countryCode: 'GB'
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
    timeZone: ['UTC+01:00'],
    callingCode: '+49',
    flag: 'https://flagcdn.com/w320/de.png',
    flagAlt: 'Germany flag',
    countryCode: 'DE'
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
    timeZone: ['UTC+07:00'],
    callingCode: '+66',
    flag: 'https://flagcdn.com/w320/th.png',
    flagAlt: 'Thailand flag',
    countryCode: 'TH'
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
    timeZone: ['UTC+08:00'],
    callingCode: '+65',
    flag: 'https://flagcdn.com/w320/sg.png',
    flagAlt: 'Singapore flag',
    countryCode: 'SG'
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
    timeZone: ['UTC+04:00'],
    callingCode: '+971',
    flag: 'https://flagcdn.com/w320/ae.png',
    flagAlt: 'United Arab Emirates flag',
    countryCode: 'AE'
  }
};

const formatCallingCode = (idd = {}) => {
  if (!idd.root) {
    return 'Not available';
  }

  const suffixes = idd.suffixes?.length ? idd.suffixes : [''];
  return suffixes.map((suffix) => `${idd.root}${suffix}`).join(', ');
};

const mapCountryPayload = (item, fallbackCode = null) => {
  const code = item.cca2 || fallbackCode || '';
  const countryName = item.name?.common || item.name || 'Unknown Country';
  const officialName = item.name?.official || countryName;
  const timezone = item.timezones || [];
  const capital = Array.isArray(item.capital)
    ? item.capital[0] || 'Not available'
    : item.capital || 'Not available';
  const callingCode = formatCallingCode(item.idd);
  const flagUrl = code
    ? `https://flagcdn.com/w320/${code.toLowerCase()}.png`
    : item.flags?.png || item.flags?.svg || null;

  return {
    countryName,
    officialName,
    flag: flagUrl,
    flagAlt: `${countryName} flag`,
    capital,
    currency: formatCurrencies(item.currencies),
    languages: formatLanguages(item.languages),
    population: item.population || 0,
    region: item.region || 'Not available',
    subregion: item.subregion || 'Not available',
    timezone,
    timeZone: timezone,
    callingCode,
    countryCode: code.toUpperCase()
  };
};

const fetchAllCountriesDataset = async () => {
  const now = Date.now();
  if (cachedCountriesList && now - lastFetchTimestamp < CACHE_TTL_MS) {
    return cachedCountriesList;
  }

  try {
    const response = await axios.get(OPEN_COUNTRIES_URL, {
      timeout: 8000
    });

    if (Array.isArray(response.data) && response.data.length > 0) {
      cachedCountriesList = response.data;
      lastFetchTimestamp = now;
      return cachedCountriesList;
    }
  } catch (err) {
    console.warn(
      `[SafeRoute Country Service] Live dataset fetch notice: ${err.message}. Using cached or built-in dictionary.`
    );
  }

  return cachedCountriesList || Object.values(FALLBACK_COUNTRIES);
};

const getCountryByName = async (country) => {
  const query = country?.trim();

  if (!query) {
    throw new AppError('Country query parameter is required', 400);
  }

  const uppercaseKey = query.toUpperCase();
  const queryIsCode = isCountryCode(query);

  // 1. Check instant dictionary
  if (FALLBACK_COUNTRIES[uppercaseKey]) {
    return FALLBACK_COUNTRIES[uppercaseKey];
  }

  const dictionaryMatch = Object.values(FALLBACK_COUNTRIES).find(
    (c) =>
      c.countryName.toLowerCase() === query.toLowerCase() ||
      c.officialName.toLowerCase() === query.toLowerCase()
  );
  if (dictionaryMatch) {
    return dictionaryMatch;
  }

  // 2. Query open countries dataset
  try {
    const allCountries = await fetchAllCountriesDataset();
    const qLower = query.toLowerCase();

    const match = allCountries.find((item) => {
      if (item.cca2 && item.cca2.toUpperCase() === uppercaseKey) return true;
      if (item.cca3 && item.cca3.toUpperCase() === uppercaseKey) return true;
      if (item.name?.common && item.name.common.toLowerCase() === qLower) return true;
      if (item.name?.official && item.name.official.toLowerCase() === qLower) return true;
      if (
        Array.isArray(item.altSpellings) &&
        item.altSpellings.some((s) => s.toLowerCase() === qLower)
      ) {
        return true;
      }
      return false;
    });

    if (match) {
      return mapCountryPayload(match, queryIsCode ? uppercaseKey : null);
    }

    // Relaxed match (e.g. partial name match)
    const partialMatch = allCountries.find((item) => {
      const nameCommon = item.name?.common?.toLowerCase() || '';
      return nameCommon.includes(qLower) || qLower.includes(nameCommon);
    });

    if (partialMatch) {
      return mapCountryPayload(partialMatch, queryIsCode ? uppercaseKey : null);
    }
  } catch (err) {
    console.warn(`[SafeRoute Country Service] Dataset lookup warning: ${err.message}`);
  }

  // 3. Fallback graceful empty representation rather than 503 breaking the page
  return {
    countryName: query,
    officialName: query,
    capital: 'Not available',
    currency: [],
    languages: [],
    population: 0,
    region: 'Not available',
    subregion: 'Not available',
    timezone: [],
    timeZone: [],
    callingCode: 'Not available',
    flag: queryIsCode ? `https://flagcdn.com/w320/${query.toLowerCase()}.png` : null,
    flagAlt: `${query} flag`,
    countryCode: queryIsCode ? uppercaseKey : null
  };
};

module.exports = {
  getCountryByName
};
