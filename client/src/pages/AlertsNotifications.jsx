import { useEffect, useMemo, useState } from 'react';
import {
  FaBell,
  FaCloudSun,
  FaExclamationTriangle,
  FaHeartbeat,
  FaSearch,
  FaShieldAlt,
  FaSmog,
  FaUserShield
} from 'react-icons/fa';

import { useNotifications } from '../context/NotificationsContext';
import { getDynamicRiskDashboard } from '../services/destinationService';

const DEFAULT_DESTINATION = {
  city: 'Delhi',
  country: 'IN'
};

const categoryIcons = {
  AIR_QUALITY: FaSmog,
  HEALTH: FaHeartbeat,
  NATURAL_DISASTER: FaExclamationTriangle,
  POLITICAL: FaUserShield,
  SECURITY: FaUserShield,
  WEATHER: FaCloudSun,
  GENERAL: FaShieldAlt
};

const categoryLabels = {
  AIR_QUALITY: 'Air Quality',
  HEALTH: 'Health',
  NATURAL_DISASTER: 'Disaster',
  POLITICAL: 'Security',
  SECURITY: 'Security',
  WEATHER: 'Weather',
  GENERAL: 'Security'
};

const normalizeSeverity = (severity = '') => {
  const normalized = severity.toUpperCase();

  if (normalized === 'LOW') {
    return 'Low';
  }

  if (normalized === 'MODERATE') {
    return 'Moderate';
  }

  if (normalized === 'HIGH') {
    return 'High';
  }

  return 'Low';
};

const createAlertId = (alert) =>
  [alert.category, alert.title, alert.time, alert.destination?.city]
    .filter(Boolean)
    .join('|');

const formatDateTime = (value) => {
  if (!value) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
};

const mapRiskAlerts = (riskData) => {
  const destination = riskData?.destination;
  const healthAdvisories = riskData?.healthRisk?.data?.advisories || [];
  const healthAlerts = healthAdvisories.map((advisory) => ({
    category: 'HEALTH',
    description: advisory.description,
    destination,
    severity: advisory.severity,
    source: advisory.source,
    time: advisory.lastUpdated,
    title: advisory.title,
    url: advisory.url
  }));

  return [...(riskData?.alerts || []), ...healthAlerts].map((alert) => ({
    ...alert,
    id: createAlertId(alert),
    categoryLabel: categoryLabels[alert.category] || 'Security',
    severityLabel: normalizeSeverity(alert.severity)
  }));
};

const AlertsNotifications = () => {
  const [city, setCity] = useState(DEFAULT_DESTINATION.city);
  const [country, setCountry] = useState(DEFAULT_DESTINATION.country);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const {
    alerts,
    markAlertAsRead,
    markAllAsRead,
    readAlertIds,
    syncAlerts,
    unreadCount
  } = useNotifications();

  const loadAlerts = async (destination = DEFAULT_DESTINATION) => {
    setIsLoading(true);
    setError('');

    try {
      const riskData = await getDynamicRiskDashboard(destination);
      syncAlerts(mapRiskAlerts(riskData));
    } catch (apiError) {
      syncAlerts([]);
      setError(
        apiError.response?.data?.message || 'Unable to load safety alerts.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) => {
        const categoryMatches =
          categoryFilter === 'ALL' || alert.categoryLabel === categoryFilter;
        const severityMatches =
          severityFilter === 'ALL' || alert.severityLabel === severityFilter;

        return categoryMatches && severityMatches;
      }),
    [alerts, categoryFilter, severityFilter]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    loadAlerts({
      city: city.trim(),
      country: country.trim()
    });
  };

  return (
    <section className="dashboard-content-page">
      <div className="dashboard-page-header">
        <div>
          <span>Alerts & Notifications</span>
          <h1>Prioritize the alerts that can affect your itinerary.</h1>
        </div>
        <button
          className="btn btn-outline-primary"
          disabled={alerts.length === 0}
          onClick={markAllAsRead}
          type="button"
        >
          Mark all as read
        </button>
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
          {isLoading ? 'Loading...' : 'Load Alerts'}
        </button>
      </form>

      <section className="alerts-filter-bar">
        <select
          onChange={(event) => setCategoryFilter(event.target.value)}
          value={categoryFilter}
        >
          <option value="ALL">All categories</option>
          <option value="Weather">Weather</option>
          <option value="Security">Security</option>
          <option value="Air Quality">Air Quality</option>
          <option value="Disaster">Disaster</option>
          <option value="Health">Health</option>
        </select>
        <select
          onChange={(event) => setSeverityFilter(event.target.value)}
          value={severityFilter}
        >
          <option value="ALL">All severities</option>
          <option value="Low">Low</option>
          <option value="Moderate">Moderate</option>
          <option value="High">High</option>
        </select>
        <div className="alerts-count-pill">
          <FaBell />
          {unreadCount} unread
        </div>
      </section>

      {error && <div className="alert alert-danger">{error}</div>}

      <section className="dashboard-panel">
        {isLoading ? (
          <div className="dashboard-empty-state">Loading destination alerts...</div>
        ) : filteredAlerts.length === 0 ? (
          <div className="dashboard-empty-state">
            No active safety alerts found for this destination.
          </div>
        ) : (
          <div className="alerts-notification-list">
            {filteredAlerts.map((alert) => {
              const Icon = categoryIcons[alert.category] || FaShieldAlt;
              const isRead = readAlertIds.has(alert.id);

              return (
                <article
                  className={`alert-notification-card ${isRead ? 'read' : 'unread'}`}
                  key={alert.id}
                >
                  <div className="info-card-icon">
                    <Icon />
                  </div>
                  <div className="alert-notification-body">
                    <div className="alert-notification-meta">
                      <span>{alert.categoryLabel}</span>
                      <span>{formatDateTime(alert.time)}</span>
                    </div>
                    <h2>{alert.title}</h2>
                    <p>{alert.description}</p>
                    <div className="active-alert-meta">
                      <span>Source: {alert.source}</span>
                      <span>
                        Destination: {alert.destination?.city}
                        {alert.destination?.country
                          ? `, ${alert.destination.country}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="alert-notification-actions">
                    <span
                      className={`dashboard-risk-badge ${alert.severityLabel.toLowerCase()}`}
                    >
                      {alert.severityLabel}
                    </span>
                    <span className={`read-status ${isRead ? 'read' : 'unread'}`}>
                      {isRead ? 'Read' : 'Unread'}
                    </span>
                    {!isRead && (
                      <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => markAlertAsRead(alert.id)}
                        type="button"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
};

export default AlertsNotifications;
