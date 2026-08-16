import { useEffect, useMemo, useState } from 'react';
import {
  FaArrowRight,
  FaBell,
  FaChartLine,
  FaCloudSun,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaFilter,
  FaHeartbeat,
  FaInfoCircle,
  FaNewspaper,
  FaSearch,
  FaShieldAlt,
  FaSmog,
  FaTimes,
  FaUserShield
} from 'react-icons/fa';

import RiskTrendChart from '../components/RiskTrendChart';
import { getDynamicRiskDashboard } from '../services/destinationService';

const DEFAULT_DESTINATION = {
  city: 'Delhi',
  country: 'IN'
};

const formatCategoryName = (cat = '') => {
  if (!cat) return 'General';
  const clean = cat.replace(/_/g, ' ').toLowerCase();
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
};

const badgeClass = {
  LOW: 'text-bg-success',
  MODERATE: 'text-bg-warning',
  HIGH: 'text-bg-danger',
  UNAVAILABLE: 'text-bg-secondary'
};

const formatDateTime = (value) => {
  if (!value) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
};

const formatScore = (score) =>
  typeof score === 'number' ? `${score}/100` : 'Unavailable';

const formatDistance = (value) =>
  typeof value === 'number' ? `${value} km` : 'Not available';

const AIR_QUALITY_UNIT = ' \u00b5g/m\u00b3';

const formatMetric = (value, unit = '') =>
  value || value === 0 ? `${value}${unit}` : 'Not available';

const RiskLevelBadge = ({ level }) => (
  <span className={`badge ${badgeClass[level] || 'text-bg-secondary'}`}>
    {level}
  </span>
);

const RiskCard = ({ Icon, risk, title }) => (
  <article className="dashboard-info-card live-risk-card">
    <Icon className="category-icon" />
    <div className="live-risk-card-heading">
      <h2>{title}</h2>
      <RiskLevelBadge level={risk.riskLevel} />
    </div>
    <div className="live-risk-score">{formatScore(risk.score)}</div>
    <p>{risk.explanation}</p>
    {risk.data?.totalEvents !== undefined && (
      <p className="mb-0">Recent Earthquakes: {risk.data.totalEvents}</p>
    )}
    <div className="live-risk-source">
      <span>Source: {risk.source}</span>
      <span>Last updated: {formatDateTime(risk.lastUpdated)}</span>
    </div>
  </article>
);

const RiskDashboardHome = () => {
  const [city, setCity] = useState(DEFAULT_DESTINATION.city);
  const [country, setCountry] = useState(DEFAULT_DESTINATION.country);
  const [riskData, setRiskData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [alertSeverityFilter, setAlertSeverityFilter] = useState('ALL');
  const [alertCategoryFilter, setAlertCategoryFilter] = useState('ALL');
  const [selectedAlertForDetails, setSelectedAlertForDetails] = useState(null);
  const [articleSeverityFilter, setArticleSeverityFilter] = useState('ALL');
  const [articleCategoryFilter, setArticleCategoryFilter] = useState('ALL');

  const loadRiskDashboard = async (destination = DEFAULT_DESTINATION) => {
    setIsLoading(true);
    setError('');

    try {
      const data = await getDynamicRiskDashboard(destination);
      setRiskData(data);
    } catch (apiError) {
      setRiskData(null);
      setError(
        apiError.response?.data?.message || 'Unable to load risk dashboard.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRiskDashboard();
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    loadRiskDashboard({
      city: city.trim(),
      country: country.trim()
    });
  };

  const weather = riskData?.weatherRisk?.data;
  const airQuality = riskData?.airQualityRisk?.data;
  const earthquakes = riskData?.disasterRisk?.data?.recentEarthquakes || [];
  const healthAdvisories = riskData?.healthRisk?.data?.advisories || [];
  const articles = riskData?.politicalRisk?.articles || [];
  const alerts = riskData?.alerts || [];

  const availableCategories = useMemo(() => {
    const set = new Set(alerts.map((a) => a.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [alerts]);

  const highCount = useMemo(
    () =>
      alerts.filter(
        (a) =>
          (a.severity || '').toUpperCase() === 'HIGH' ||
          (a.severity || '').toUpperCase() === 'CRITICAL'
      ).length,
    [alerts]
  );
  const moderateCount = useMemo(
    () =>
      alerts.filter((a) => (a.severity || '').toUpperCase() === 'MODERATE')
        .length,
    [alerts]
  );
  const lowCount = useMemo(
    () =>
      alerts.filter((a) => (a.severity || '').toUpperCase() === 'LOW').length,
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      const sev = (alert.severity || 'LOW').toUpperCase();
      if (alertSeverityFilter === 'HIGH' && sev !== 'HIGH' && sev !== 'CRITICAL')
        return false;
      if (alertSeverityFilter === 'MODERATE' && sev !== 'MODERATE') return false;
      if (alertSeverityFilter === 'LOW' && sev !== 'LOW') return false;
      if (alertCategoryFilter !== 'ALL' && alert.category !== alertCategoryFilter)
        return false;
      return true;
    });
  }, [alerts, alertSeverityFilter, alertCategoryFilter]);

  const availableArticleCategories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [articles]);

  const articleHighCount = useMemo(
    () =>
      articles.filter(
        (a) =>
          (a.severity || '').toUpperCase() === 'HIGH' ||
          (a.severity || '').toUpperCase() === 'CRITICAL'
      ).length,
    [articles]
  );
  const articleModerateCount = useMemo(
    () =>
      articles.filter((a) => (a.severity || '').toUpperCase() === 'MODERATE')
        .length,
    [articles]
  );
  const articleLowCount = useMemo(
    () =>
      articles.filter((a) => (a.severity || '').toUpperCase() === 'LOW').length,
    [articles]
  );

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      const sev = (article.severity || 'LOW').toUpperCase();
      if (
        articleSeverityFilter === 'HIGH' &&
        sev !== 'HIGH' &&
        sev !== 'CRITICAL'
      )
        return false;
      if (articleSeverityFilter === 'MODERATE' && sev !== 'MODERATE')
        return false;
      if (articleSeverityFilter === 'LOW' && sev !== 'LOW') return false;
      if (
        articleCategoryFilter !== 'ALL' &&
        article.category !== articleCategoryFilter
      )
        return false;
      return true;
    });
  }, [articles, articleSeverityFilter, articleCategoryFilter]);

  return (
    <section className="dashboard-content-page">
      <div className="dashboard-page-header">
        <div>
          <span>Risk Dashboard</span>
          <h1>Monitor live safety categories across destinations.</h1>
        </div>
      </div>

      <form className="dashboard-search-panel" onSubmit={handleSubmit}>
        <FaSearch />
        <input
          onChange={(event) => setCity(event.target.value)}
          placeholder="City, e.g. Delhi"
          type="search"
          value={city}
        />
        <input
          onChange={(event) => setCountry(event.target.value)}
          placeholder="Country code, e.g. IN"
          value={country}
        />
        <button className="btn btn-primary" disabled={isLoading} type="submit">
          {isLoading ? 'Loading...' : 'Load Risk'}
        </button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}

      {isLoading && (
        <div className="dashboard-empty-state">Loading live risk dashboard...</div>
      )}

      {riskData && !isLoading && (
        <>
          <section className="dashboard-info-card risk-overview-card mb-4">
            <div>
              <span>Overall Safety Score</span>
              <h2>
                {riskData.destination.city}
                {riskData.destination.country
                  ? `, ${riskData.destination.country}`
                  : ''}
              </h2>
              <p>
                Calculated from currently available live categories only.
                Unavailable categories are excluded from the weighted score.
              </p>
            </div>
            <div className="risk-overview-score">
              <strong>{formatScore(riskData.overallScore)}</strong>
              <RiskLevelBadge level={riskData.overallRiskLevel} />
              <span>Last updated: {formatDateTime(riskData.lastUpdated)}</span>
            </div>
          </section>

          {weather && (
            <section className="dashboard-info-card weather-risk-details mb-4">
              <div className="panel-heading">
                <h2>Current Weather Conditions</h2>
              </div>
              <div className="weather-risk-grid">
                <div>
                  <span>Temperature</span>
                  <strong>{Math.round(weather.temperature)} C</strong>
                </div>
                <div>
                  <span>Condition</span>
                  <strong>{weather.description || weather.condition}</strong>
                </div>
                <div>
                  <span>Humidity</span>
                  <strong>{weather.humidity}%</strong>
                </div>
                <div>
                  <span>Wind Speed</span>
                  <strong>{weather.windSpeed} m/s</strong>
                </div>
                <div>
                  <span>Visibility</span>
                  <strong>{weather.visibility} m</strong>
                </div>
                <div>
                  <span>Pressure</span>
                  <strong>{weather.pressure} hPa</strong>
                </div>
              </div>
            </section>
          )}

          {airQuality && (
            <section className="dashboard-info-card air-quality-card mb-4">
              <div className="air-quality-header">
                <div>
                  <span>Air Quality</span>
                  <h2>
                    AQI: {airQuality.aqi} - {airQuality.aqiLevel}
                  </h2>
                  <p>
                    {airQuality.city}, {airQuality.country}
                  </p>
                </div>
                <FaSmog />
              </div>
              <div className="air-quality-grid">
                <div>
                  <span>PM2.5</span>
                  <strong>{formatMetric(airQuality.pm2_5, AIR_QUALITY_UNIT)}</strong>
                </div>
                <div>
                  <span>PM10</span>
                  <strong>{formatMetric(airQuality.pm10, AIR_QUALITY_UNIT)}</strong>
                </div>
                <div>
                  <span>{'NO\u2082'}</span>
                  <strong>{formatMetric(airQuality.no2, AIR_QUALITY_UNIT)}</strong>
                </div>
                <div>
                  <span>{'O\u2083'}</span>
                  <strong>{formatMetric(airQuality.o3, AIR_QUALITY_UNIT)}</strong>
                </div>
              </div>
              <div className="weather-updated-at">
                Last updated: {formatDateTime(airQuality.lastUpdated)}
              </div>
            </section>
          )}

          <div className="risk-category-grid">
            <RiskCard
              Icon={FaCloudSun}
              risk={riskData.weatherRisk}
              title="Weather Risk"
            />
            <RiskCard
              Icon={FaSmog}
              risk={riskData.airQualityRisk}
              title="Air Quality Risk"
            />
            <RiskCard
              Icon={FaHeartbeat}
              risk={riskData.healthRisk}
              title="Health Risk"
            />
            <RiskCard
              Icon={FaUserShield}
              risk={riskData.politicalRisk}
              title="Political & Security Risk"
            />
            <RiskCard
              Icon={FaShieldAlt}
              risk={riskData.disasterRisk}
              title="Natural Disaster Risk"
            />
          </div>

          {/* ================================================================
              REDESIGNED ACTIVE ALERTS SECTION
              ================================================================ */}
          <section className="dashboard-panel active-alerts-panel mt-4">
            {/* Section Header */}
            <div className="active-alerts-header-row">
              <div className="alerts-title-group">
                <div className="d-flex align-items-center gap-2">
                  <FaBell className="text-primary alerts-header-icon" />
                  <h2 className="alerts-main-heading">Active Alerts</h2>
                </div>
                <p className="alerts-subheading">
                  Recent safety events relevant to your destination
                </p>
              </div>

              <div className="alerts-count-badge-wrap">
                <span className="alerts-active-count-pill">
                  {filteredAlerts.length} Active
                  {filteredAlerts.length !== alerts.length && ` of ${alerts.length}`}
                </span>
              </div>
            </div>

            {/* Compact Filter Bar */}
            <div className="active-alerts-filter-bar">
              <div className="severity-filter-chips">
                <button
                  type="button"
                  className={`alert-filter-chip ${alertSeverityFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setAlertSeverityFilter('ALL')}
                >
                  All ({alerts.length})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-high ${alertSeverityFilter === 'HIGH' ? 'active' : ''}`}
                  onClick={() => setAlertSeverityFilter('HIGH')}
                >
                  <span className="chip-dot dot-high" />
                  High ({highCount})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-moderate ${alertSeverityFilter === 'MODERATE' ? 'active' : ''}`}
                  onClick={() => setAlertSeverityFilter('MODERATE')}
                >
                  <span className="chip-dot dot-moderate" />
                  Moderate ({moderateCount})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-low ${alertSeverityFilter === 'LOW' ? 'active' : ''}`}
                  onClick={() => setAlertSeverityFilter('LOW')}
                >
                  <span className="chip-dot dot-low" />
                  Low ({lowCount})
                </button>
              </div>

              {availableCategories.length > 2 && (
                <div className="category-filter-select-wrap">
                  <FaFilter className="filter-select-icon" />
                  <select
                    className="alert-category-select"
                    value={alertCategoryFilter}
                    onChange={(e) => setAlertCategoryFilter(e.target.value)}
                    aria-label="Filter by alert category"
                  >
                    <option value="ALL">All Categories</option>
                    {availableCategories
                      .filter((c) => c !== 'ALL')
                      .map((cat) => (
                        <option key={cat} value={cat}>
                          {formatCategoryName(cat)}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Alert Cards List (One per row) */}
            <div className="active-alerts-cards-list">
              {filteredAlerts.length === 0 ? (
                <div className="alerts-empty-state">
                  <FaInfoCircle className="empty-state-icon" />
                  <div>
                    <strong>No alerts matching filter criteria</strong>
                    <p className="mb-0 text-muted small">
                      {alerts.length > 0
                        ? 'Try selecting "All" or changing the category filter.'
                        : 'No active safety alerts found for this destination.'}
                    </p>
                  </div>
                </div>
              ) : (
                filteredAlerts.map((alert, idx) => {
                  const sev = (alert.severity || 'LOW').toUpperCase();
                  const sevClass =
                    sev === 'CRITICAL'
                      ? 'critical'
                      : sev === 'HIGH'
                        ? 'high'
                        : sev === 'MODERATE'
                          ? 'moderate'
                          : 'low';
                  const catFormatted = formatCategoryName(alert.category);

                  return (
                    <article
                      className={`active-alert-card severity-${sevClass}`}
                      key={`${alert.title}-${alert.time}-${idx}`}
                    >
                      {/* Left: Vertical Severity Indicator Strip */}
                      <div
                        className={`alert-severity-indicator ${sevClass}`}
                        aria-hidden="true"
                      />

                      {/* Center Content */}
                      <div className="alert-card-body">
                        {/* Top Badges Row */}
                        <div className="alert-card-top-row">
                          <span className={`alert-severity-badge ${sevClass}`}>
                            {sev}
                          </span>
                          <span className="alert-category-badge">
                            {catFormatted}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="alert-card-title">{alert.title}</h3>

                        {/* Short Description */}
                        <p className="alert-card-description">
                          {alert.description}
                        </p>

                        {/* Metadata Row */}
                        <div className="alert-card-metadata-row">
                          <span className="meta-item meta-source">
                            <strong>Source:</strong>{' '}
                            {alert.source || 'SafeRoute Intelligence'}
                          </span>
                          <span className="meta-dot">•</span>
                          <span className="meta-item meta-time">
                            {formatDateTime(alert.time)}
                          </span>
                          <span className="meta-dot">•</span>
                          <span className="meta-item meta-dest">
                            {alert.destination?.city || city}
                            {alert.destination?.country
                              ? `, ${alert.destination.country}`
                              : country
                                ? `, ${country}`
                                : ''}
                          </span>
                        </div>
                      </div>

                      {/* Right Action Button */}
                      <div className="alert-card-action-col">
                        <button
                          type="button"
                          className="btn-alert-view-details"
                          onClick={() => setSelectedAlertForDetails(alert)}
                          aria-label={`View details for ${alert.title}`}
                        >
                          <span>View Details</span>
                          <FaArrowRight className="action-arrow" />
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>

          {/* Modal for View Details */}
          {selectedAlertForDetails && (
            <div
              className="alert-details-modal-backdrop"
              onClick={() => setSelectedAlertForDetails(null)}
            >
              <div
                className="alert-details-modal-box"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
              >
                <div className="modal-box-header">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className={`alert-severity-badge ${
                        (selectedAlertForDetails.severity || '').toUpperCase() ===
                        'HIGH'
                          ? 'high'
                          : (selectedAlertForDetails.severity || '').toUpperCase() ===
                              'MODERATE'
                            ? 'moderate'
                            : 'low'
                      }`}
                    >
                      {selectedAlertForDetails.severity}
                    </span>
                    <span className="alert-category-badge">
                      {formatCategoryName(selectedAlertForDetails.category)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setSelectedAlertForDetails(null)}
                    aria-label="Close details"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="modal-box-body">
                  <h3 className="modal-alert-title">
                    {selectedAlertForDetails.title}
                  </h3>
                  <div className="modal-detail-block">
                    <label className="modal-detail-label">
                      Description & Advisory
                    </label>
                    <p className="modal-detail-text">
                      {selectedAlertForDetails.description ||
                        'No additional advisory message provided.'}
                    </p>
                  </div>

                  <div className="modal-meta-grid">
                    <div>
                      <span>Source</span>
                      <strong>
                        {selectedAlertForDetails.source ||
                          'SafeRoute Intelligence'}
                      </strong>
                    </div>
                    <div>
                      <span>Timestamp</span>
                      <strong>
                        {formatDateTime(selectedAlertForDetails.time)}
                      </strong>
                    </div>
                    <div>
                      <span>Destination</span>
                      <strong>
                        {selectedAlertForDetails.destination?.city || city}
                        {selectedAlertForDetails.destination?.country
                          ? `, ${selectedAlertForDetails.destination.country}`
                          : ''}
                      </strong>
                    </div>
                    <div>
                      <span>Severity Rating</span>
                      <strong className="text-capitalize">
                        {selectedAlertForDetails.severity}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="modal-box-footer">
                  {selectedAlertForDetails.url && (
                    <a
                      href={selectedAlertForDetails.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                    >
                      <span>Read Full Notice</span>
                      <FaExternalLinkAlt className="small" />
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm ms-auto"
                    onClick={() => setSelectedAlertForDetails(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          <section className="dashboard-panel mt-4">
            <div className="panel-heading">
              <h2>Health Advisories</h2>
              <span>Source: {riskData.healthRisk.source}</span>
            </div>
            <div className="active-alert-list">
              {healthAdvisories.length === 0 ? (
                <div className="dashboard-empty-state">Health data unavailable</div>
              ) : (
                healthAdvisories.map((advisory) => (
                  <article className="active-alert-row" key={`${advisory.title}-${advisory.lastUpdated}`}>
                    <div>
                      <RiskLevelBadge level={advisory.severity} />
                    </div>
                    <h3>{advisory.title}</h3>
                    <p>{advisory.description}</p>
                    <div className="active-alert-meta">
                      <span>Source: {advisory.source}</span>
                      <span>Last updated: {formatDateTime(advisory.lastUpdated)}</span>
                    </div>
                    {advisory.url && (
                      <a
                        className="btn btn-outline-primary btn-sm"
                        href={advisory.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Read More
                      </a>
                    )}
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="dashboard-panel mt-4">
            <div className="panel-heading">
              <h2>Recent Earthquakes</h2>
              <span>Data source: USGS Earthquake Hazards Program</span>
            </div>
            <div className="earthquake-grid">
              {earthquakes.length === 0 ? (
                <div className="dashboard-empty-state">
                  No significant recent earthquake events found near this destination.
                </div>
              ) : (
                earthquakes.map((earthquake) => (
                  <article
                    className="earthquake-card"
                    key={`${earthquake.time}-${earthquake.place}`}
                  >
                    <div className="earthquake-magnitude">
                      M{earthquake.magnitude || 'N/A'}
                    </div>
                    <h3>{earthquake.place}</h3>
                    <div className="earthquake-meta">
                      <span>Distance: {formatDistance(earthquake.distanceFromDestination)}</span>
                      <span>Time: {formatDateTime(earthquake.time)}</span>
                      <span>Depth: {formatMetric(earthquake.depth, ' km')}</span>
                      <span>
                        Tsunami: {earthquake.tsunami ? 'Possible' : 'Not indicated'}
                      </span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          {/* ================================================================
              REDESIGNED LATEST RELEVANT ARTICLES SECTION
              ================================================================ */}
          <section className="dashboard-panel relevant-articles-panel mt-4">
            {/* Section Header Row */}
            <div className="relevant-articles-header-row">
              <div className="articles-title-group">
                <div className="d-flex align-items-center gap-2">
                  <FaNewspaper className="text-primary articles-header-icon" />
                  <h2 className="articles-main-heading">
                    Latest Relevant Articles
                  </h2>
                </div>
                <p className="articles-subheading">
                  Recent safety and security news relevant to your destination.
                </p>
              </div>

              <div className="articles-header-right">
                <span className="articles-count-pill">
                  {filteredArticles.length} Article
                  {filteredArticles.length === 1 ? '' : 's'}
                  {filteredArticles.length !== articles.length &&
                    ` of ${articles.length}`}
                </span>
              </div>
            </div>

            {/* Compact Filter Bar */}
            <div className="relevant-articles-filter-bar">
              <div className="severity-filter-chips">
                <button
                  type="button"
                  className={`alert-filter-chip ${articleSeverityFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setArticleSeverityFilter('ALL')}
                >
                  All ({articles.length})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-high ${articleSeverityFilter === 'HIGH' ? 'active' : ''}`}
                  onClick={() => setArticleSeverityFilter('HIGH')}
                >
                  <span className="chip-dot dot-high" />
                  High ({articleHighCount})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-moderate ${articleSeverityFilter === 'MODERATE' ? 'active' : ''}`}
                  onClick={() => setArticleSeverityFilter('MODERATE')}
                >
                  <span className="chip-dot dot-moderate" />
                  Moderate ({articleModerateCount})
                </button>
                <button
                  type="button"
                  className={`alert-filter-chip chip-low ${articleSeverityFilter === 'LOW' ? 'active' : ''}`}
                  onClick={() => setArticleSeverityFilter('LOW')}
                >
                  <span className="chip-dot dot-low" />
                  Low ({articleLowCount})
                </button>
              </div>

              {availableArticleCategories.length > 2 && (
                <div className="category-filter-select-wrap">
                  <FaFilter className="filter-select-icon" />
                  <select
                    className="alert-category-select"
                    value={articleCategoryFilter}
                    onChange={(e) => setArticleCategoryFilter(e.target.value)}
                    aria-label="Filter by article category"
                  >
                    <option value="ALL">All Categories</option>
                    {availableArticleCategories
                      .filter((c) => c !== 'ALL')
                      .map((cat) => (
                        <option key={cat} value={cat}>
                          {formatCategoryName(cat)}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Articles List */}
            <div className="relevant-articles-list">
              {filteredArticles.length === 0 ? (
                <div className="articles-empty-state">
                  <FaInfoCircle className="empty-state-icon" />
                  <div>
                    <strong>No articles matching current filter</strong>
                    <p className="mb-0 text-muted small">
                      {articles.length > 0
                        ? 'Try selecting "All" or resetting your filters.'
                        : 'No recent travel safety news found for this destination.'}
                    </p>
                  </div>
                </div>
              ) : (
                filteredArticles.map((article, idx) => {
                  const sev = (article.severity || 'LOW').toUpperCase();
                  const sevClass =
                    sev === 'CRITICAL'
                      ? 'critical'
                      : sev === 'HIGH'
                        ? 'high'
                        : sev === 'MODERATE'
                          ? 'moderate'
                          : 'low';
                  const catFormatted = formatCategoryName(article.category);

                  return (
                    <article
                      className="relevant-article-card"
                      key={`${article.url || article.title}-${idx}`}
                    >
                      <div className="article-card-main-content">
                        {/* Top Badges Row */}
                        <div className="article-badges-row">
                          <span className={`alert-severity-badge ${sevClass}`}>
                            {sev}
                          </span>
                          <span className="alert-category-badge">
                            {catFormatted}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="article-card-title">{article.title}</h3>

                        {/* Description / Summary if available */}
                        {article.description && (
                          <p className="article-card-summary">
                            {article.description}
                          </p>
                        )}

                        {/* Bottom Metadata */}
                        <div className="article-card-meta-row">
                          <span className="meta-source-name">
                            {article.source || 'News Source'}
                          </span>
                          <span className="meta-bullet">•</span>
                          <span className="meta-time-string">
                            {formatDateTime(article.publishedAt)}
                          </span>
                        </div>
                      </div>

                      {/* Right Side Action Button */}
                      {article.url && (
                        <div className="article-card-action-wrap">
                          <a
                            className="btn-read-article"
                            href={article.url}
                            rel="noreferrer"
                            target="_blank"
                            aria-label={`Read article: ${article.title}`}
                          >
                            <span>Read Article</span>
                            <FaArrowRight className="read-arrow" />
                          </a>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>

          <section className="dashboard-panel mt-4">
            <div className="panel-heading">
              <h2>Safety Recommendations</h2>
              <FaExclamationTriangle />
            </div>
            <ul className="recommendation-list">
              {riskData.recommendations.map((recommendation) => (
                <li key={recommendation}>{recommendation}</li>
              ))}
            </ul>
          </section>

          {/* RISK TREND SECTION */}
          <RiskTrendChart
            destinationName={riskData.destination.city}
            country={riskData.destination.country}
            trend={riskData.riskTrend}
            currentScore={riskData.overallScore}
          />
        </>
      )}
    </section>
  );
};

export default RiskDashboardHome;
