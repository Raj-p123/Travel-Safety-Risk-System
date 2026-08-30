import { useEffect, useMemo, useState } from 'react';
import {
  FaBell,
  FaCheckCircle,
  FaCloudSun,
  FaEnvelope,
  FaExclamationTriangle,
  FaHeartbeat,
  FaInfoCircle,
  FaPaperPlane,
  FaPlane,
  FaPlusCircle,
  FaSearch,
  FaShieldAlt,
  FaSmog,
  FaTrashAlt,
  FaUserShield
} from 'react-icons/fa';

import { useNotifications } from '../context/NotificationsContext';
import { getDynamicRiskDashboard } from '../services/destinationService';
import {
  checkDestinationSubscription,
  getSubscriptions,
  subscribeDestination,
  unsubscribeDestination,
  updateSubscription
} from '../services/subscriptionService';
import {
  subscribeDestinationRoom,
  unsubscribeDestinationRoom
} from '../services/socket';

const DEFAULT_DESTINATION = {
  city: 'Delhi',
  country: 'IN'
};

const AVAILABLE_CATEGORIES = [
  { key: 'Weather', label: 'Weather', icon: FaCloudSun, color: '#f59e0b' },
  { key: 'Security', label: 'Security & Political', icon: FaUserShield, color: '#ef4444' },
  { key: 'Health', label: 'Health Advisories', icon: FaHeartbeat, color: '#10b981' },
  { key: 'Air Quality', label: 'Air Quality', icon: FaSmog, color: '#8b5cf6' },
  { key: 'Natural Disaster', label: 'Natural Disaster', icon: FaExclamationTriangle, color: '#f97316' }
];

const QUICK_DESTINATIONS = [
  { city: 'Delhi', country: 'IN' },
  { city: 'Tokyo', country: 'JP' },
  { city: 'Reykjavik', country: 'IS' },
  { city: 'Paris', country: 'FR' },
  { city: 'Cairo', country: 'EG' }
];

const categoryIcons = {
  AIR_QUALITY: FaSmog,
  HEALTH: FaHeartbeat,
  NATURAL_DISASTER: FaExclamationTriangle,
  POLITICAL: FaUserShield,
  SECURITY: FaUserShield,
  WEATHER: FaCloudSun,
  GENERAL: FaShieldAlt,
  TRIP_REMINDER: FaPlane
};

const categoryLabels = {
  AIR_QUALITY: 'Air Quality',
  HEALTH: 'Health',
  NATURAL_DISASTER: 'Disaster',
  POLITICAL: 'Security',
  SECURITY: 'Security',
  WEATHER: 'Weather',
  GENERAL: 'Security',
  TRIP_REMINDER: 'Trip Reminder'
};

const normalizeSeverity = (severity = '') => {
  const normalized = severity.toUpperCase();

  if (normalized === 'LOW') {
    return 'Low';
  }

  if (normalized === 'MODERATE') {
    return 'Moderate';
  }

  if (normalized === 'HIGH' || normalized === 'CRITICAL') {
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
  // Navigation tabs: 'alerts' | 'subscriptions'
  const [activeTab, setActiveTab] = useState('alerts');

  // Active Alerts State
  const [city, setCity] = useState(DEFAULT_DESTINATION.city);
  const [country, setCountry] = useState(DEFAULT_DESTINATION.country);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentCitySubscribed, setIsCurrentCitySubscribed] = useState(false);

  // Subscriptions State
  const [subscriptions, setSubscriptions] = useState([]);
  const [emailServiceStatus, setEmailServiceStatus] = useState(null);
  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [subSuccessMsg, setSubSuccessMsg] = useState('');
  const [subErrorMsg, setSubErrorMsg] = useState('');

  // New Subscription Form
  const [subCity, setSubCity] = useState('');
  const [subCountry, setSubCountry] = useState('');
  const [subCategories, setSubCategories] = useState([
    'Weather',
    'Security',
    'Health',
    'Air Quality',
    'Natural Disaster'
  ]);
  const [subEmailAlerts, setSubEmailAlerts] = useState(true);
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);

  const {
    alerts,
    markAlertAsRead,
    markAllAsRead,
    readAlertIds,
    syncAlerts,
    unreadCount
  } = useNotifications();

  // Load active alerts for searched destination
  const loadAlerts = async (destination = DEFAULT_DESTINATION) => {
    setIsLoading(true);
    setError('');

    try {
      const riskData = await getDynamicRiskDashboard(destination);
      syncAlerts(mapRiskAlerts(riskData));

      // Check if user is subscribed to this city
      const subCheck = await checkDestinationSubscription(destination);
      setIsCurrentCitySubscribed(Boolean(subCheck?.isSubscribed));
    } catch (apiError) {
      syncAlerts([]);
      setError(
        apiError.response?.data?.message || 'Unable to load safety alerts.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Load user subscriptions
  const loadUserSubscriptions = async () => {
    setIsLoadingSubs(true);
    try {
      const data = await getSubscriptions();
      if (data) {
        setSubscriptions(data.subscriptions || []);
        setEmailServiceStatus(data.emailServiceStatus || null);
      }
    } catch (err) {
      console.warn('Failed to load subscriptions:', err.message);
    } finally {
      setIsLoadingSubs(false);
    }
  };

  useEffect(() => {
    loadAlerts();
    loadUserSubscriptions();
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

  // Toggle category in new subscription form
  const toggleSubCategory = (catKey) => {
    if (subCategories.includes(catKey)) {
      if (subCategories.length === 1) return; // Keep at least one
      setSubCategories(subCategories.filter((c) => c !== catKey));
    } else {
      setSubCategories([...subCategories, catKey]);
    }
  };

  // Handle new subscription submit
  const handleCreateSubscription = async (event) => {
    event.preventDefault();
    if (!subCity.trim()) {
      setSubErrorMsg('Please enter a destination city to subscribe.');
      return;
    }

    setIsSubmittingSub(true);
    setSubSuccessMsg('');
    setSubErrorMsg('');

    try {
      const targetCity = subCity.trim();
      const response = await subscribeDestination({
        city: targetCity,
        country: subCountry.trim(),
        categories: subCategories,
        emailNotifications: subEmailAlerts
      });

      subscribeDestinationRoom(targetCity);

      setSubSuccessMsg(
        response.message || `Subscribed to ${targetCity} alerts successfully!`
      );
      setSubCity('');
      setSubCountry('');
      await loadUserSubscriptions();

      // Refresh subscription check if current city matches
      if (city.toLowerCase() === targetCity.toLowerCase()) {
        setIsCurrentCitySubscribed(true);
      }
    } catch (err) {
      setSubErrorMsg(
        err.response?.data?.message || 'Failed to create subscription.'
      );
    } finally {
      setIsSubmittingSub(false);
    }
  };

  // Handle unsubscribe
  const handleUnsubscribe = async (subId, subCityName) => {
    try {
      await unsubscribeDestination(subId);
      unsubscribeDestinationRoom(subCityName);
      setSubscriptions((prev) => prev.filter((s) => s.id !== subId));
      setSubSuccessMsg(`Unsubscribed from ${subCityName} alerts.`);

      if (city.toLowerCase() === (subCityName || '').toLowerCase()) {
        setIsCurrentCitySubscribed(false);
      }
    } catch (err) {
      setSubErrorMsg(
        err.response?.data?.message || 'Failed to unsubscribe.'
      );
    }
  };

  // Toggle category on existing subscription
  const handleToggleExistingCategory = async (sub, catKey) => {
    const currentCats = sub.categories || [];
    let updatedCats;
    if (currentCats.includes(catKey)) {
      if (currentCats.length === 1) return; // Keep at least one
      updatedCats = currentCats.filter((c) => c !== catKey);
    } else {
      updatedCats = [...currentCats, catKey];
    }

    try {
      await updateSubscription(sub.id, { categories: updatedCats });
      setSubscriptions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, categories: updatedCats } : s))
      );
    } catch (err) {
      setSubErrorMsg('Failed to update category preference.');
    }
  };

  // Quick select destination
  const selectQuickDestination = (q) => {
    setSubCity(q.city);
    setSubCountry(q.country);
  };

  return (
    <section className="dashboard-content-page">
      {/* Header & Dual Tab Navigation */}
      <div className="dashboard-page-header">
        <div>
          <span>Safety Intelligence & Subscriptions</span>
          <h1>Alerts & Notifications</h1>
        </div>

        <div className="alerts-top-tab-switcher">
          <button
            type="button"
            className={`alerts-tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            <FaBell />
            <span>Active Alerts</span>
            {unreadCount > 0 && (
              <span className="alerts-tab-badge">{unreadCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`alerts-tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('subscriptions');
              loadUserSubscriptions();
            }}
          >
            <FaEnvelope />
            <span>Alert Subscriptions</span>
            {subscriptions.length > 0 && (
              <span className="alerts-tab-badge subs">{subscriptions.length}</span>
            )}
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: ACTIVE ALERTS
          ========================================================================= */}
      {activeTab === 'alerts' && (
        <>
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

            {isCurrentCitySubscribed && (
              <div className="subscribed-indicator-pill" title="You are subscribed to email alerts for this destination">
                <FaEnvelope /> Subscribed
              </div>
            )}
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
              <option value="High">High / Critical</option>
            </select>
            <div className="alerts-count-pill">
              <FaBell />
              {unreadCount} unread
            </div>
            {alerts.length > 0 && (
              <button
                className="btn btn-outline-primary btn-sm ms-auto"
                onClick={markAllAsRead}
                type="button"
              >
                Mark all as read
              </button>
            )}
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
        </>
      )}

      {/* =========================================================================
          TAB 2: ALERT SUBSCRIPTIONS
          ========================================================================= */}
      {activeTab === 'subscriptions' && (
        <div className="alert-subscriptions-container">
          {/* Feedback Messages */}
          {subSuccessMsg && (
            <div className="alert alert-success d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <FaCheckCircle />
                <span>{subSuccessMsg}</span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setSubSuccessMsg('')}
              />
            </div>
          )}

          {subErrorMsg && (
            <div className="alert alert-danger d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <FaExclamationTriangle />
                <span>{subErrorMsg}</span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setSubErrorMsg('')}
              />
            </div>
          )}

          {/* Email Delivery Status Banner */}
          <div className="email-status-notice-card">
            <div className="d-flex align-items-center gap-3">
              <div className="email-status-icon-box">
                <FaEnvelope />
              </div>
              <div>
                <h3 className="email-status-heading">
                  Automated Email Safety Dispatch
                </h3>
                <p className="email-status-desc">
                  Subscribed travelers automatically receive real-time email advisories whenever a <strong>HIGH</strong> or <strong>CRITICAL</strong> alert is issued for their destinations.
                </p>
              </div>
            </div>
            <div className="email-mode-badge-group">
              <span className="email-mode-pill active">
                <span className="email-status-dot" />
                {emailServiceStatus?.isLive ? 'Live SMTP' : 'Email Active'}
              </span>
            </div>
          </div>

          {/* Subscribe Form Card */}
          <div className="subscription-create-card">
            <div className="subscription-card-header">
              <div className="d-flex align-items-center gap-2">
                <FaPlusCircle className="text-primary fs-5" />
                <h2 className="h6 fw-bold mb-0">Subscribe to a Destination</h2>
              </div>
              <small className="text-muted">
                Select alert categories to monitor for your travel itinerary.
              </small>
            </div>

            <form onSubmit={handleCreateSubscription} className="subscription-form">
              <div className="subscription-input-grid">
                <div className="sub-input-group">
                  <label className="sub-input-label">Destination City</label>
                  <input
                    type="text"
                    className="form-control sub-text-input"
                    placeholder="e.g. Delhi, Tokyo, London"
                    value={subCity}
                    onChange={(e) => setSubCity(e.target.value)}
                    required
                  />
                </div>

                <div className="sub-input-group">
                  <label className="sub-input-label">Country Code (Optional)</label>
                  <input
                    type="text"
                    className="form-control sub-text-input"
                    placeholder="e.g. IN, JP, UK"
                    value={subCountry}
                    onChange={(e) => setSubCountry(e.target.value)}
                  />
                </div>
              </div>

              {/* Quick Destination Chips */}
              <div className="quick-destinations-bar">
                <span className="quick-dest-label">Quick Suggestions:</span>
                <div className="quick-dest-chips">
                  {QUICK_DESTINATIONS.map((q) => (
                    <button
                      key={q.city}
                      type="button"
                      className="quick-dest-chip"
                      onClick={() => selectQuickDestination(q)}
                    >
                      {q.city} ({q.country})
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories Selector */}
              <div className="sub-categories-section">
                <label className="sub-input-label">
                  Monitored Risk Categories ({subCategories.length} selected)
                </label>
                <div className="sub-category-pills-grid">
                  {AVAILABLE_CATEGORIES.map((cat) => {
                    const isSelected = subCategories.includes(cat.key);
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        className={`sub-category-chip ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleSubCategory(cat.key)}
                        style={{ '--chip-color': cat.color }}
                      >
                        <Icon className="sub-cat-icon" />
                        <span>{cat.label}</span>
                        {isSelected && <FaCheckCircle className="check-icon" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Email Notifications Toggle & Submit Button */}
              <div className="sub-form-footer">
                <label className="sub-email-toggle">
                  <input
                    type="checkbox"
                    checked={subEmailAlerts}
                    onChange={(e) => setSubEmailAlerts(e.target.checked)}
                  />
                  <span>Dispatch instant email notifications for High/Critical alerts</span>
                </label>

                <button
                  type="submit"
                  className="btn btn-primary sub-submit-btn"
                  disabled={isSubmittingSub || !subCity.trim()}
                >
                  <FaPaperPlane />
                  <span>{isSubmittingSub ? 'Subscribing...' : 'Subscribe to Alerts'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Current Subscriptions List */}
          <div className="subscriptions-list-panel">
            <div className="subscriptions-list-header">
              <div className="d-flex align-items-center gap-2">
                <FaEnvelope className="text-primary" />
                <h2 className="h6 fw-bold mb-0">My Active Subscriptions</h2>
              </div>
              <span className="subs-count-pill">{subscriptions.length} Destinations</span>
            </div>

            {isLoadingSubs ? (
              <div className="dashboard-empty-state">Loading subscriptions...</div>
            ) : subscriptions.length === 0 ? (
              <div className="subs-empty-card">
                <FaInfoCircle className="fs-3 text-muted mb-2" />
                <h3 className="h6 fw-bold text-dark mb-1">No active subscriptions yet</h3>
                <p className="text-muted small mb-0">
                  Subscribe to destination safety alerts above to receive email warnings for critical events.
                </p>
              </div>
            ) : (
              <div className="subscriptions-grid">
                {subscriptions.map((sub) => (
                  <article className="subscription-item-card" key={sub.id}>
                    <div className="sub-card-top">
                      <div>
                        <h3 className="sub-city-name">
                          {sub.city}
                          {sub.country ? <span className="sub-country-code">, {sub.country}</span> : ''}
                        </h3>
                        <div className="sub-meta-line">
                          <span>Subscribed {formatDateTime(sub.createdAt)}</span>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-2">
                        <span className="sub-status-badge active">
                          <span className="sub-dot" /> Active
                        </span>
                        <button
                          type="button"
                          className="sub-delete-btn"
                          title="Unsubscribe"
                          onClick={() => handleUnsubscribe(sub.id, sub.city)}
                        >
                          <FaTrashAlt />
                        </button>
                      </div>
                    </div>

                    <div className="sub-card-categories">
                      <span className="sub-categories-label">Alert Categories:</span>
                      <div className="sub-card-cat-pills">
                        {AVAILABLE_CATEGORIES.map((cat) => {
                          const isSubscribed = (sub.categories || []).includes(cat.key);
                          const Icon = cat.icon;
                          return (
                            <button
                              key={cat.key}
                              type="button"
                              className={`sub-card-cat-pill ${isSubscribed ? 'active' : 'inactive'}`}
                              title={isSubscribed ? `Click to disable ${cat.label}` : `Click to enable ${cat.label}`}
                              onClick={() => handleToggleExistingCategory(sub, cat.key)}
                            >
                              <Icon />
                              <span>{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="sub-card-bottom">
                      <div className="sub-email-status">
                        <FaEnvelope className={sub.emailNotifications ? 'text-success' : 'text-muted'} />
                        <span>{sub.emailNotifications ? 'Email alerts enabled for High/Critical risks' : 'In-app only'}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default AlertsNotifications;
