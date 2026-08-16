import { useEffect, useState } from 'react';
import {
  FaBookmark,
  FaCheckCircle,
  FaCity,
  FaClock,
  FaCloudSun,
  FaCoins,
  FaCompass,
  FaCompressArrowsAlt,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
  FaFlag,
  FaGlobeAsia,
  FaInfoCircle,
  FaLandmark,
  FaLanguage,
  FaMapMarkerAlt,
  FaNewspaper,
  FaPhoneAlt,
  FaRegBookmark,
  FaRegClock,
  FaSearch,
  FaShieldAlt,
  FaSmog,
  FaStar,
  FaSun,
  FaSync,
  FaTemperatureHigh,
  FaTint,
  FaUsers,
  FaWind
} from 'react-icons/fa';

import RiskBadge from '../components/RiskBadge';
import { getAirQualityByCity } from '../services/airQualityService';
import { getCountryInfo } from '../services/countryService';
import {
  getDynamicRiskDashboard,
  searchDestinations
} from '../services/destinationService';
import { getTravelSafetyNews } from '../services/newsService';
import {
  getSavedPlaceKeys,
  removeSavedPlaceByName,
  savePlace
} from '../services/savedPlaceService';
import { getDestinationPlaces } from '../services/travelOptionsService';
import { getWeatherByCity } from '../services/weatherService';

const DEFAULT_POPULAR_CHIPS = [
  { city: 'Delhi', country: 'IN' },
  { city: 'Bhubaneswar', country: 'IN' },
  { city: 'Tokyo', country: 'JP' },
  { city: 'Paris', country: 'FR' },
  { city: 'London', country: 'GB' },
  { city: 'New York', country: 'US' }
];

const badgeClass = {
  LOW: 'text-bg-success',
  MODERATE: 'text-bg-warning',
  HIGH: 'text-bg-danger',
  UNAVAILABLE: 'text-bg-secondary'
};

const formatDateTime = (value, options = {}) => {
  if (!value) return 'Not available';
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...(options.useUtc && { timeZone: 'UTC' })
  }).format(new Date(value));
};

const formatMetric = (value, unit = '') =>
  value || value === 0 ? `${value}${unit}` : 'Not available';

const formatList = (items) =>
  Array.isArray(items) && items.length > 0 ? items.join(', ') : 'Not available';

const formatCurrency = (currencies) =>
  Array.isArray(currencies) && currencies.length > 0
    ? currencies
        .map((currency) =>
          [currency.name, currency.symbol, currency.code].filter(Boolean).join(' ')
        )
        .join(', ')
    : 'Not available';

const formatPopulation = (value) =>
  value || value === 0 ? value.toLocaleString('en') : 'Not available';

const getCountryTimezone = (countryInfo) =>
  countryInfo?.timezone || countryInfo?.timeZone || [];

const AIR_QUALITY_UNIT = ' \u00b5g/m\u00b3';

const deduplicateDestinations = (list = []) => {
  const seen = new Set();
  return list.filter((dest) => {
    const key = `${(dest.name || '').trim().toLowerCase()}::${(dest.country || '').trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const SearchDestinationPage = () => {
  const [search, setSearch] = useState('');
  const [destinations, setDestinations] = useState([]);
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(true);
  const [directoryError, setDirectoryError] = useState('');

  // Active Explorer State
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [isExploring, setIsExploring] = useState(false);
  const [explorerTab, setExplorerTab] = useState('overview');
  const [placeCategoryFilter, setPlaceCategoryFilter] = useState('All');

  // Explorer Detailed Data
  const [riskData, setRiskData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [countryData, setCountryData] = useState(null);
  const [airQualityData, setAirQualityData] = useState(null);
  const [newsData, setNewsData] = useState([]);
  const [placesData, setPlacesData] = useState([]);

  // Saved Places Bookmark State
  const [savedPlaceNames, setSavedPlaceNames] = useState(new Set());
  const [saveActionMessage, setSaveActionMessage] = useState('');

  const loadSavedPlaceKeys = async (cityName) => {
    try {
      const keys = await getSavedPlaceKeys(cityName);
      const nameSet = new Set((keys || []).map((k) => (k.name || '').toLowerCase().trim()));
      setSavedPlaceNames(nameSet);
    } catch {
      // Non-blocking
    }
  };

  const handleToggleSavePlace = async (place) => {
    const placeName = (place.name || '').trim();
    const city = selectedDestination?.city || weatherData?.city || 'Delhi';
    const country = selectedDestination?.country || weatherData?.country || '';
    const isCurrentlySaved = savedPlaceNames.has(placeName.toLowerCase());

    try {
      if (isCurrentlySaved) {
        await removeSavedPlaceByName({ name: placeName, city });
        setSavedPlaceNames((prev) => {
          const next = new Set(prev);
          next.delete(placeName.toLowerCase());
          return next;
        });
        setSaveActionMessage(`Removed "${placeName}" from Saved Places`);
      } else {
        await savePlace({
          placeId: place.id || place.sourceId || `${city}-${placeName}`,
          name: placeName,
          category: place.category || 'Attraction',
          subCategory: place.subCategory,
          description: place.description,
          location: place.location || place.address,
          city,
          country,
          imageUrl: place.imageUrl,
          rating: place.rating,
          latitude: place.latitude,
          longitude: place.longitude
        });
        setSavedPlaceNames((prev) => {
          const next = new Set(prev);
          next.add(placeName.toLowerCase());
          return next;
        });
        setSaveActionMessage(`Saved "${placeName}" to Saved Places!`);
      }

      setTimeout(() => {
        setSaveActionMessage('');
      }, 3000);
    } catch {
      setSaveActionMessage('Unable to update saved place.');
      setTimeout(() => {
        setSaveActionMessage('');
      }, 3000);
    }
  };

  const [isRefreshingDirectory, setIsRefreshingDirectory] = useState(false);

  // Load directory list with live updates
  const loadDestinationsDirectory = async (query = '', isSilent = false) => {
    if (isSilent) {
      setIsRefreshingDirectory(true);
    } else {
      setIsLoadingDirectory(true);
    }
    setDirectoryError('');

    try {
      const results = await searchDestinations(query);
      setDestinations(deduplicateDestinations(results));
    } catch (err) {
      if (!isSilent) {
        setDirectoryError(err.response?.data?.message || 'Unable to load destinations directory.');
      }
    } finally {
      setIsLoadingDirectory(false);
      setIsRefreshingDirectory(false);
    }
  };

  // Run comprehensive destination exploration
  const exploreDestination = async (destinationQuery, explicitCountry = '') => {
    const cityName = (destinationQuery || '').trim();
    if (!cityName) return;

    setIsExploring(true);
    setSelectedDestination({
      city: cityName,
      country: explicitCountry || ''
    });

    // Reset old explorer states
    setRiskData(null);
    setWeatherData(null);
    setCountryData(null);
    setAirQualityData(null);
    setNewsData([]);
    setPlacesData([]);
    setPlaceCategoryFilter('All');

    // Query 6 real APIs in parallel
    const [
      riskRes,
      weatherRes,
      countryRes,
      aqiRes,
      newsRes,
      placesRes
    ] = await Promise.allSettled([
      getDynamicRiskDashboard({ city: cityName, country: explicitCountry }),
      getWeatherByCity(cityName),
      explicitCountry ? getCountryInfo(explicitCountry) : Promise.reject('No country code yet'),
      getAirQualityByCity(cityName),
      getTravelSafetyNews({ city: cityName, country: explicitCountry }),
      getDestinationPlaces(cityName)
    ]);

    // Process Weather
    let resolvedCountry = explicitCountry;
    if (weatherRes.status === 'fulfilled') {
      setWeatherData(weatherRes.value);
      if (!resolvedCountry && weatherRes.value?.country) {
        resolvedCountry = weatherRes.value.country;
        getCountryInfo(resolvedCountry)
          .then((c) => setCountryData(c))
          .catch(() => null);
      }
    }

    // Process Risk
    if (riskRes.status === 'fulfilled') {
      setRiskData(riskRes.value);
      if (!resolvedCountry && riskRes.value?.destination?.country) {
        resolvedCountry = riskRes.value.destination.country;
      }
    }

    // Process Country
    if (countryRes.status === 'fulfilled') {
      setCountryData(countryRes.value);
    } else if (resolvedCountry && (!countryData || countryData.countryName !== resolvedCountry)) {
      getCountryInfo(resolvedCountry)
        .then((c) => setCountryData(c))
        .catch(() => null);
    }

    // Process Air Quality
    if (aqiRes.status === 'fulfilled') {
      setAirQualityData(aqiRes.value);
    }

    // Process News
    if (newsRes.status === 'fulfilled') {
      const articles = Array.isArray(newsRes.value)
        ? newsRes.value
        : newsRes.value?.articles || [];
      setNewsData(articles);
    }

    // Process Places & Attractions
    if (placesRes.status === 'fulfilled') {
      const placesList = placesRes.value?.places || [];
      setPlacesData(placesList);
    }

    loadSavedPlaceKeys(cityName);
    setIsExploring(false);
  };

  useEffect(() => {
    loadDestinationsDirectory();
    exploreDestination('Delhi', 'IN');
    loadSavedPlaceKeys('Delhi');

    // Auto-refresh directory data every 5 minutes (300,000 ms)
    const intervalId = setInterval(() => {
      loadDestinationsDirectory('', true);
    }, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;

    loadDestinationsDirectory(query);
    exploreDestination(query);
  };

  const handleChipClick = (chip) => {
    setSearch(chip.city);
    loadDestinationsDirectory(chip.city);
    exploreDestination(chip.city, chip.country);
  };

  const handleSelectDirectoryCard = (dest) => {
    setSearch(dest.name);
    exploreDestination(dest.name, dest.country);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Filtered places
  const uniquePlaceCategories = [
    'All',
    ...Array.from(new Set(placesData.map((p) => p.category).filter(Boolean)))
  ];

  const filteredPlaces =
    placeCategoryFilter === 'All'
      ? placesData
      : placesData.filter((p) => p.category === placeCategoryFilter);

  const overallSafetyScore = riskData?.overallScore !== undefined
    ? Math.max(0, 100 - riskData.overallScore)
    : null;

  return (
    <section className="dashboard-content-page destination-explorer-page">
      {/* PAGE HEADER */}
      <div className="dashboard-page-header">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <FaCompass className="text-primary fs-5" />
            <span className="text-primary fw-bold text-uppercase small">
              Destination Explorer
            </span>
          </div>
          <h1>Explore destinations with live safety, climate, and attractions.</h1>
          <p className="text-muted mb-0">
            Real-time travel safety scores, live weather, air quality, country profile, security news, and popular attractions.
          </p>
        </div>
      </div>

      {/* SEARCH BAR & QUICK CHIPS */}
      <div className="explorer-search-container mb-4">
        <form className="dashboard-search-panel" onSubmit={handleSearchSubmit}>
          <FaSearch />
          <input
            aria-label="Search city or country"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search any destination (e.g. Delhi, Bhubaneswar, Tokyo, Paris)..."
            type="search"
            value={search}
          />
          <button
            className="btn btn-primary"
            disabled={isExploring}
            type="submit"
          >
            {isExploring ? 'Exploring...' : 'Explore'}
          </button>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="quick-chips-row mt-2 d-flex flex-wrap align-items-center gap-2">
          <span className="small text-muted fw-bold">Popular:</span>
          {DEFAULT_POPULAR_CHIPS.map((chip) => (
            <button
              className={`btn btn-sm ${
                selectedDestination?.city?.toLowerCase() === chip.city.toLowerCase()
                  ? 'btn-primary'
                  : 'btn-outline-secondary'
              }`}
              key={chip.city}
              onClick={() => handleChipClick(chip)}
              type="button"
            >
              {chip.city}
            </button>
          ))}
        </div>
      </div>

      {/* ACTIVE EXPLORER CONTAINER */}
      {isExploring && (
        <div className="dashboard-info-card text-center py-5 mb-4">
          <div className="spinner-border text-primary mb-3" role="status" />
          <h3 className="h6 fw-bold text-dark mb-1">
            Exploring {selectedDestination?.city || 'Destination'}...
          </h3>
          <p className="text-muted small mb-0">
            Gathering live risk intelligence, meteorological data, air quality, country profile, and top attractions.
          </p>
        </div>
      )}

      {!isExploring && selectedDestination && (
        <section className="destination-explorer-view mb-5">
          {/* HERO BANNER */}
          <div className="explorer-hero-card dashboard-info-card mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  {countryData?.flag && (
                    <img
                      alt=""
                      className="explorer-flag-icon"
                      src={countryData.flag}
                      style={{ width: '28px', height: '20px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                  <span className="badge bg-light text-dark border">
                    {weatherData?.country || countryData?.countryName || selectedDestination.country || 'Global Destination'}
                  </span>
                </div>
                <h2 className="h2 fw-bold text-dark mb-1">
                  {weatherData?.city || riskData?.destination?.city || selectedDestination.city}
                </h2>
                <p className="text-secondary mb-0">
                  {countryData?.officialName || countryData?.region || 'Destination Overview & Safety Intelligence'}
                </p>
              </div>

              <div className="d-flex align-items-center gap-3">
                {overallSafetyScore !== null && (
                  <div className="text-end">
                    <span className="text-muted small d-block">Safety Score</span>
                    <strong className="fs-3 text-primary">{overallSafetyScore}/100</strong>
                    <div className="mt-1">
                      <span className={`badge ${badgeClass[riskData?.overallRiskLevel] || 'text-bg-secondary'}`}>
                        {riskData?.overallRiskLevel || 'ASSESSED'} RISK
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* TAB NAVIGATION */}
            <div className="explorer-tabs-nav mt-4 pt-2 border-top d-flex flex-wrap gap-2">
              <button
                className={`btn btn-sm ${explorerTab === 'overview' ? 'btn-primary' : 'btn-light border'}`}
                onClick={() => setExplorerTab('overview')}
                type="button"
              >
                <FaShieldAlt className="me-1" /> Safety & Overview
              </button>
              <button
                className={`btn btn-sm ${explorerTab === 'weather' ? 'btn-primary' : 'btn-light border'}`}
                onClick={() => setExplorerTab('weather')}
                type="button"
              >
                <FaCloudSun className="me-1" /> Weather & Air Quality
              </button>
              <button
                className={`btn btn-sm ${explorerTab === 'country' ? 'btn-primary' : 'btn-light border'}`}
                onClick={() => setExplorerTab('country')}
                type="button"
              >
                <FaFlag className="me-1" /> Country Profile
              </button>
              <button
                className={`btn btn-sm ${explorerTab === 'news' ? 'btn-primary' : 'btn-light border'}`}
                onClick={() => setExplorerTab('news')}
                type="button"
              >
                <FaNewspaper className="me-1" /> Security & News ({newsData.length})
              </button>
              <button
                className={`btn btn-sm ${explorerTab === 'places' ? 'btn-primary' : 'btn-light border'}`}
                onClick={() => setExplorerTab('places')}
                type="button"
              >
                <FaLandmark className="me-1" /> Attractions ({placesData.length})
              </button>
            </div>
          </div>

          {/* TAB 1: SAFETY & OVERVIEW */}
          {explorerTab === 'overview' && (
            <div className="explorer-tab-content">
              <div className="row g-4">
                {/* Overall Risk & Meter */}
                <div className="col-lg-5">
                  <div className="dashboard-info-card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <h3 className="h6 fw-bold mb-0">Safety & Risk Assessment</h3>
                      <FaShieldAlt className="text-primary" />
                    </div>
                    {riskData ? (
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="text-muted small">Overall Risk Index</span>
                          <strong className="text-danger">{riskData.overallScore}/100</strong>
                        </div>
                        <div className="progress mb-3" style={{ height: '8px' }}>
                          <div
                            className={`progress-bar ${
                              riskData.overallRiskLevel === 'HIGH'
                                ? 'bg-danger'
                                : riskData.overallRiskLevel === 'MODERATE'
                                ? 'bg-warning'
                                : 'bg-success'
                            }`}
                            style={{ width: `${riskData.overallScore}%` }}
                          />
                        </div>

                        <div className="p-3 bg-light rounded-3 mb-3">
                          <div className="small fw-bold text-dark mb-1">Safety Posture</div>
                          <p className="small text-muted mb-0">
                            {riskData.overallRiskLevel === 'LOW'
                              ? 'Conditions are generally stable and favorable for visitors.'
                              : riskData.overallRiskLevel === 'MODERATE'
                              ? 'Moderate caution advised. Stay attentive to weather and local advisories.'
                              : 'High risk conditions detected. Monitor safety advisories closely.'}
                          </p>
                        </div>

                        {/* Category Risk Breakdown */}
                        <div className="vstack gap-2">
                          <div className="d-flex justify-content-between align-items-center small py-1 border-bottom">
                            <span><FaCloudSun className="me-2 text-warning" /> Weather Risk</span>
                            <span className="badge bg-light text-dark">{riskData.weatherRisk?.score ?? 'N/A'}/100</span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center small py-1 border-bottom">
                            <span><FaSmog className="me-2 text-secondary" /> Air Quality Risk</span>
                            <span className="badge bg-light text-dark">{riskData.airQualityRisk?.score ?? 'N/A'}/100</span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center small py-1 border-bottom">
                            <span><FaShieldAlt className="me-2 text-primary" /> Security & News</span>
                            <span className="badge bg-light text-dark">{riskData.politicalRisk?.score ?? 'N/A'}/100</span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center small py-1">
                            <span><FaExclamationTriangle className="me-2 text-danger" /> Disaster / Seismic</span>
                            <span className="badge bg-light text-dark">{riskData.disasterRisk?.score ?? 'N/A'}/100</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted small mb-0">Risk assessment data is currently loading or unavailable.</p>
                    )}
                  </div>
                </div>

                {/* Active Alerts & Recommendations */}
                <div className="col-lg-7">
                  <div className="dashboard-info-card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <h3 className="h6 fw-bold mb-0">Active Safety Alerts</h3>
                      <FaExclamationTriangle className="text-warning" />
                    </div>

                    {riskData?.alerts && riskData.alerts.length > 0 ? (
                      <div className="vstack gap-2 mb-3">
                        {riskData.alerts.slice(0, 3).map((alert, idx) => (
                          <div className="p-3 border rounded-3 bg-white" key={idx}>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong className="small text-dark">{alert.title}</strong>
                              <span className="badge bg-warning text-dark">{alert.category || 'Alert'}</span>
                            </div>
                            <p className="small text-muted mb-0">{alert.description}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 bg-success-subtle text-success-emphasis rounded-3 d-flex align-items-center gap-2 mb-3">
                        <FaCheckCircle />
                        <span className="small fw-semibold">No critical active warnings recorded for this destination.</span>
                      </div>
                    )}

                    {/* Safety Recommendations */}
                    <h4 className="h6 fw-bold mb-2">Travel Safety Recommendations</h4>
                    {riskData?.recommendations && riskData.recommendations.length > 0 ? (
                      <ul className="small text-muted ps-3 mb-0">
                        {riskData.recommendations.map((rec, i) => (
                          <li className="mb-1" key={i}>{rec}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="small text-muted mb-0">Standard travel awareness and precaution recommended.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WEATHER & AIR QUALITY */}
          {explorerTab === 'weather' && (
            <div className="explorer-tab-content">
              <div className="row g-4">
                {/* Weather Card */}
                <div className="col-lg-6">
                  <div className="dashboard-info-card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <div>
                        <span className="text-muted small">Meteorological Conditions</span>
                        <h3 className="h5 fw-bold mb-0">Current Weather</h3>
                      </div>
                      <FaCloudSun className="text-warning fs-4" />
                    </div>

                    {weatherData ? (
                      <div>
                        <div className="d-flex align-items-center justify-content-between p-3 bg-light rounded-3 mb-3">
                          <div>
                            <span className="display-6 fw-bold text-dark">{Math.round(weatherData.temperature)}°C</span>
                            <div className="text-capitalize fw-semibold text-secondary">{weatherData.description || weatherData.weather}</div>
                          </div>
                          {weatherData.icon && (
                            <img alt="" src={weatherData.icon} style={{ width: '64px', height: '64px' }} />
                          )}
                        </div>

                        <div className="row g-2">
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block"><FaTint className="me-1 text-primary" /> Humidity</span>
                              <strong>{formatMetric(weatherData.humidity, '%')}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block"><FaWind className="me-1 text-info" /> Wind Speed</span>
                              <strong>{formatMetric(weatherData.windSpeed, ' m/s')}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block"><FaCompressArrowsAlt className="me-1 text-secondary" /> Pressure</span>
                              <strong>{formatMetric(weatherData.pressure, ' hPa')}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block"><FaEye className="me-1 text-success" /> Visibility</span>
                              <strong>{formatMetric(weatherData.visibility, ' m')}</strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted small">Weather information unavailable for this location.</p>
                    )}
                  </div>
                </div>

                {/* Air Quality Card */}
                <div className="col-lg-6">
                  <div className="dashboard-info-card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <div>
                        <span className="text-muted small">Atmospheric Quality</span>
                        <h3 className="h5 fw-bold mb-0">Air Quality Index (AQI)</h3>
                      </div>
                      <FaSmog className="text-secondary fs-4" />
                    </div>

                    {airQualityData ? (
                      <div>
                        <div className="d-flex align-items-center justify-content-between p-3 bg-light rounded-3 mb-3">
                          <div>
                            <span className="fs-3 fw-bold text-dark">AQI Level: {airQualityData.aqi}</span>
                            <div className="fw-semibold text-secondary">{airQualityData.aqiLevel || 'Moderate'}</div>
                          </div>
                          <span className={`badge ${airQualityData.aqi <= 2 ? 'bg-success' : airQualityData.aqi <= 3 ? 'bg-warning text-dark' : 'bg-danger'}`}>
                            {airQualityData.aqiLevel || 'Assessed'}
                          </span>
                        </div>

                        <div className="row g-2">
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block">PM2.5</span>
                              <strong>{formatMetric(airQualityData.pm2_5, AIR_QUALITY_UNIT)}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block">PM10</span>
                              <strong>{formatMetric(airQualityData.pm10, AIR_QUALITY_UNIT)}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block">NO₂</span>
                              <strong>{formatMetric(airQualityData.no2, AIR_QUALITY_UNIT)}</strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded-3">
                              <span className="text-muted small d-block">O₃ (Ozone)</span>
                              <strong>{formatMetric(airQualityData.o3, AIR_QUALITY_UNIT)}</strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted small">Air quality data is currently unavailable for this station.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COUNTRY PROFILE */}
          {explorerTab === 'country' && (
            <div className="explorer-tab-content">
              <div className="dashboard-info-card">
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <div className="d-flex align-items-center gap-3">
                    {countryData?.flag && (
                      <img
                        alt=""
                        className="rounded shadow-sm"
                        src={countryData.flag}
                        style={{ width: '48px', height: '32px', objectFit: 'cover' }}
                      />
                    )}
                    <div>
                      <h3 className="h5 fw-bold mb-0">{countryData?.countryName || selectedDestination.country || 'Country Intelligence'}</h3>
                      <small className="text-muted">{countryData?.officialName}</small>
                    </div>
                  </div>
                  <FaGlobeAsia className="text-primary fs-3" />
                </div>

                {countryData ? (
                  <div className="row g-3">
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaCity className="me-1" /> Capital City</span>
                        <strong>{countryData.capital || 'Not available'}</strong>
                      </div>
                    </div>
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaCoins className="me-1" /> Currency</span>
                        <strong>{formatCurrency(countryData.currency)}</strong>
                      </div>
                    </div>
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaLanguage className="me-1" /> Official Languages</span>
                        <strong>{formatList(countryData.languages)}</strong>
                      </div>
                    </div>
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaUsers className="me-1" /> Population</span>
                        <strong>{formatPopulation(countryData.population)}</strong>
                      </div>
                    </div>
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaRegClock className="me-1" /> Time Zone</span>
                        <strong>{formatList(getCountryTimezone(countryData))}</strong>
                      </div>
                    </div>
                    <div className="col-md-4 col-sm-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <span className="text-muted small d-block"><FaPhoneAlt className="me-1" /> Calling Code</span>
                        <strong>{countryData.callingCode || 'Not available'}</strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted small mb-0">Country profile details unavailable for this region.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY & NEWS */}
          {explorerTab === 'news' && (
            <div className="explorer-tab-content">
              <div className="dashboard-info-card">
                <div className="d-flex align-items-center justify-content-between mb-4">
                  <div>
                    <h3 className="h5 fw-bold mb-0">Security & Travel News</h3>
                    <small className="text-muted">Real-time local safety reports and public advisories</small>
                  </div>
                  <FaNewspaper className="text-primary fs-3" />
                </div>

                {newsData.length === 0 ? (
                  <div className="dashboard-empty-state">
                    No recent security incidents or travel alerts reported for this destination.
                  </div>
                ) : (
                  <div className="row g-3">
                    {newsData.map((article, index) => (
                      <div className="col-md-6" key={article.url || index}>
                        <div className="p-3 border rounded-3 h-100 d-flex flex-column justify-content-between bg-white">
                          <div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <span className="badge bg-light text-dark border">{article.source || 'News'}</span>
                              <span className={`badge ${article.severity === 'HIGH' ? 'bg-danger' : article.severity === 'MODERATE' ? 'bg-warning text-dark' : 'bg-success'}`}>
                                {article.severity || 'INFO'}
                              </span>
                            </div>
                            <h4 className="h6 fw-bold text-dark mb-2">{article.title}</h4>
                            <p className="small text-muted mb-3" style={{ display: '-webkit-box', WebKitLineClamp: 3, WebKitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {article.description}
                            </p>
                          </div>
                          <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                            <span className="small text-muted">{article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : 'Recent'}</span>
                            {article.url && (
                              <a className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1" href={article.url} rel="noreferrer" target="_blank">
                                Read More <FaExternalLinkAlt className="small" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: POPULAR PLACES & ATTRACTIONS */}
          {explorerTab === 'places' && (
            <div className="explorer-tab-content">
              <div className="dashboard-info-card">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <h3 className="h5 fw-bold mb-0">Popular Places & Attractions</h3>
                    <small className="text-muted">Explore monuments, temples, museums, and historical landmarks</small>
                  </div>
                  <span className="badge bg-primary">{filteredPlaces.length} Places Found</span>
                </div>

                {/* Category Filters & Feedback */}
                {saveActionMessage && (
                  <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3">
                    <FaCheckCircle className="text-success" />
                    <span>{saveActionMessage}</span>
                  </div>
                )}

                {uniquePlaceCategories.length > 1 && (
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    {uniquePlaceCategories.map((cat) => (
                      <button
                        className={`btn btn-sm ${placeCategoryFilter === cat ? 'btn-primary' : 'btn-outline-secondary'}`}
                        key={cat}
                        onClick={() => setPlaceCategoryFilter(cat)}
                        type="button"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {filteredPlaces.length === 0 ? (
                  <div className="dashboard-empty-state">
                    No tourist attractions found for the selected category in this destination.
                  </div>
                ) : (
                  <div className="row g-3">
                    {filteredPlaces.map((place) => {
                      const placeNameTrim = (place.name || '').trim();
                      const isSaved = savedPlaceNames.has(placeNameTrim.toLowerCase());

                      return (
                        <div className="col-md-6 col-lg-4" key={place.id || place.name}>
                          <div className="card h-100 border rounded-3 shadow-sm overflow-hidden d-flex flex-column justify-content-between">
                            {place.imageUrl && (
                              <img
                                alt={place.name}
                                src={place.imageUrl}
                                style={{ height: '140px', width: '100%', objectFit: 'cover' }}
                              />
                            )}
                            <div className="card-body p-3 d-flex flex-column justify-content-between">
                              <div>
                                <div className="d-flex justify-content-between align-items-start gap-1 mb-1">
                                  <h4 className="h6 fw-bold text-dark mb-0">{place.name}</h4>
                                  {place.rating && (
                                    <span className="badge bg-warning text-dark d-flex align-items-center gap-1 small">
                                      <FaStar className="small" /> {place.rating}
                                    </span>
                                  )}
                                </div>
                                <span className="badge bg-light text-secondary border mb-2 small">{place.category || 'Attraction'}</span>
                                <p className="small text-muted mb-2" style={{ display: '-webkit-box', WebKitLineClamp: 2, WebKitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                  {place.description || place.address || 'Top rated landmark and cultural destination.'}
                                </p>
                                {place.address && (
                                  <p className="small text-secondary mb-2">
                                    <FaMapMarkerAlt className="text-danger me-1" /> {place.address}
                                  </p>
                                )}
                              </div>

                              <div className="pt-2 border-top d-flex justify-content-between align-items-center mt-2">
                                <button
                                  className={`btn btn-sm ${isSaved ? 'btn-primary' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`}
                                  onClick={() => handleToggleSavePlace(place)}
                                  title={isSaved ? 'Remove from Saved Places' : 'Save to Favorites'}
                                  type="button"
                                >
                                  {isSaved ? (
                                    <>
                                      <FaBookmark className="small" /> <span>Saved</span>
                                    </>
                                  ) : (
                                    <>
                                      <FaRegBookmark className="small" /> <span>Save</span>
                                    </>
                                  )}
                                </button>

                                {(place.latitude && place.longitude) ? (
                                  <a
                                    className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                                    href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                                    rel="noreferrer"
                                    target="_blank"
                                  >
                                    Map <FaExternalLinkAlt className="small" />
                                  </a>
                                ) : (
                                  <a
                                    className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${selectedDestination.city}`)}`}
                                    rel="noreferrer"
                                    target="_blank"
                                  >
                                    Map <FaExternalLinkAlt className="small" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* DESTINATIONS DIRECTORY & SEARCH RESULTS (Deduplicated) */}
      <section className="destinations-directory-section">
        <div className="panel-heading mb-3">
          <div>
            <h2 className="h5 fw-bold mb-0">Browse Destinations Directory</h2>
            <small className="text-muted">Real-time climate, temperature, and live safety risk scores (refreshes automatically every 5 mins)</small>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-light text-dark border">{destinations.length} Available</span>
            <button
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
              disabled={isLoadingDirectory || isRefreshingDirectory}
              onClick={() => loadDestinationsDirectory(search, true)}
              title="Refresh live destination telemetry"
              type="button"
            >
              <FaSync className={isRefreshingDirectory ? 'fa-spin' : ''} /> {isRefreshingDirectory ? 'Updating...' : 'Refresh'}
            </button>
          </div>
        </div>

        {directoryError && <div className="alert alert-danger">{directoryError}</div>}

        {isLoadingDirectory ? (
          <div className="dashboard-empty-state">Loading verified destinations directory...</div>
        ) : destinations.length === 0 ? (
          <div className="dashboard-empty-state">
            No matching destinations found in the directory. You can still search any global city in the search bar above!
          </div>
        ) : (
          <div className="dashboard-card-grid">
            {destinations.map((dest) => (
              <article className="dashboard-info-card destination-card-item" key={dest._id || `${dest.name}-${dest.country}`}>
                <div className="info-card-icon">
                  <FaMapMarkerAlt />
                </div>
                <h2>{dest.name}</h2>
                <p>
                  {dest.country} {dest.region ? `- ${dest.region}` : ''}
                </p>

                {/* Weather & Live Risk Metrics */}
                <div className="destination-meta mb-2">
                  <span title={dest.weatherCondition ? `Condition: ${dest.weatherCondition}` : 'Current weather'}>
                    <FaCloudSun className="text-warning me-1" />
                    {dest.weatherSummary || (dest.weatherCondition ? `${dest.weatherCondition}, ${dest.temperature}°C` : 'Live climate active')}
                  </span>
                  <strong>Score: {dest.overallRiskScore ?? 25}/100</strong>
                </div>

                {/* Last Updated Timestamp */}
                <div className="text-muted small mb-3 d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                  <FaClock className="text-secondary" />
                  <span>Last updated: {dest.lastUpdated ? new Date(dest.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}</span>
                </div>

                <div className="d-flex justify-content-between align-items-center">
                  <RiskBadge level={dest.riskLevel || 'LOW'} />
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSelectDirectoryCard(dest)}
                    type="button"
                  >
                    Explore
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
};

export default SearchDestinationPage;
