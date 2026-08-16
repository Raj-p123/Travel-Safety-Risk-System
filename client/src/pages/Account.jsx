import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FaBookmark,
  FaCalendarAlt,
  FaCheckCircle,
  FaCloudSun,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaGlobeAmericas,
  FaLightbulb,
  FaMapMarkerAlt,
  FaPlane,
  FaPlus,
  FaSearch,
  FaShieldAlt,
  FaTemperatureHigh,
  FaWind
} from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';

const getRiskBadgeClass = (riskLevel = '') => {
  const r = riskLevel.toLowerCase();
  if (r === 'low' || r === 'safe') return 'bg-success text-white';
  if (r === 'moderate') return 'bg-warning text-dark';
  return 'bg-danger text-white';
};

const getSeverityBadgeClass = (severity = '') => {
  const s = severity.toLowerCase();
  if (s === 'high' || s === 'critical') return 'bg-danger text-white';
  if (s === 'moderate') return 'bg-warning text-dark';
  return 'bg-info text-white';
};

const Account = () => {
  const { user } = useAuth();
  const { dashboard, error, isLoading, loadDashboard } = useDashboard();

  useEffect(() => {
    loadDashboard().catch(() => {});
  }, [loadDashboard]);

  const profile = dashboard?.profile || user;
  const firstName = profile?.name?.split(' ')[0] || 'Traveler';
  const userCountry = profile?.country || 'India';

  const statistics = dashboard?.statistics || [];
  const safeDestinations = dashboard?.safeDestinations || [];
  const moderateDestinations = dashboard?.moderateDestinations || [];
  const highDestinations = dashboard?.highDestinations || [];
  const activeAlerts = dashboard?.activeAlerts || [];
  const userTrips = dashboard?.userTrips || [];
  const userSavedPlaces = dashboard?.userSavedPlaces || [];
  const travelTip = dashboard?.travelTip;

  // Extract stat counts
  const safeCount = statistics.find((s) => s.key === 'safeDestinations')?.value || 0;
  const modCount = statistics.find((s) => s.key === 'moderateRisk')?.value || 0;
  const highCount = statistics.find((s) => s.key === 'highRisk')?.value || 0;
  const countriesCount = statistics.find((s) => s.key === 'countriesMonitored')?.value || 0;
  const totalMonitored = safeCount + modCount + highCount || 1;

  const safePercent = Math.round((safeCount / totalMonitored) * 100);
  const modPercent = Math.round((modCount / totalMonitored) * 100);
  const highPercent = Math.round((highCount / totalMonitored) * 100);

  // Weather reference destination
  const weatherCity = safeDestinations[0] || { name: userCountry, weatherSummary: 'Sunny, 26°C' };

  return (
    <div className="dashboard-content-page p-2 p-md-3">
      {/* 1. COMPACT TOP HEADER & QUICK ACTIONS */}
      <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h1 className="h5 fw-bold text-dark mb-0">Welcome back, {firstName}</h1>
              <span className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                <span className="p-1 rounded-circle bg-success d-inline-block" /> Live Telemetry
              </span>
            </div>
            <div className="d-flex align-items-center gap-3 text-muted" style={{ fontSize: '12px' }}>
              <span><FaMapMarkerAlt className="text-primary me-1" /> Base: <strong>{userCountry}</strong></span>
              <span><FaGlobeAmericas className="text-info me-1" /> Monitored Regions: <strong>{countriesCount}</strong></span>
            </div>
          </div>

          {/* QUICK ACTIONS BUTTONS */}
          <div className="d-flex flex-wrap gap-1">
            <Link className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1 px-2 py-1 shadow-sm" style={{ fontSize: '12px' }} to="/search-destination">
              <FaSearch /> Search Destination
            </Link>
            <Link className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1 px-2 py-1" style={{ fontSize: '12px' }} to="/risk-dashboard">
              <FaShieldAlt /> Risk Dashboard
            </Link>
            <Link className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1 px-2 py-1" style={{ fontSize: '12px' }} to="/my-trips">
              <FaPlane /> My Trips
            </Link>
            <Link className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 px-2 py-1" style={{ fontSize: '12px' }} to="/saved-places">
              <FaBookmark /> Saved Places
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-1 px-2 small d-flex align-items-center gap-2 mb-3 shadow-sm" style={{ fontSize: '12px' }}>
          <FaExclamationCircle /> {error}
        </div>
      )}

      {/* 2. OVERALL TRAVEL SAFETY SUMMARY METRICS & BAR */}
      <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.92rem' }}>
            <FaShieldAlt className="text-primary" /> Overall Travel Safety Intelligence Summary
          </h2>
          <span className="text-muted" style={{ fontSize: '11px' }}>Global Risk Assessment Matrix</span>
        </div>

        <div className="row g-2 mb-2">
          <div className="col-6 col-md-3">
            <div className="p-2 rounded-2 bg-success-subtle border border-success-subtle">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold text-success" style={{ fontSize: '11px' }}>Safe Regions</span>
                <span className="badge bg-success" style={{ fontSize: '10px' }}>{safePercent}%</span>
              </div>
              <strong className="fs-5 text-success d-block">{safeCount}</strong>
              <small className="text-muted d-block" style={{ fontSize: '10px' }}>Low Risk Destinations</small>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="p-2 rounded-2 bg-warning-subtle border border-warning-subtle">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold text-warning-emphasis" style={{ fontSize: '11px' }}>Moderate Risk</span>
                <span className="badge bg-warning text-dark" style={{ fontSize: '10px' }}>{modPercent}%</span>
              </div>
              <strong className="fs-5 text-warning-emphasis d-block">{modCount}</strong>
              <small className="text-muted d-block" style={{ fontSize: '10px' }}>Caution Recommended</small>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="p-2 rounded-2 bg-danger-subtle border border-danger-subtle">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold text-danger" style={{ fontSize: '11px' }}>High Risk</span>
                <span className="badge bg-danger" style={{ fontSize: '10px' }}>{highPercent}%</span>
              </div>
              <strong className="fs-5 text-danger d-block">{highCount}</strong>
              <small className="text-muted d-block" style={{ fontSize: '10px' }}>Severe Hazard Flagged</small>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="p-2 rounded-2 bg-light border">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-semibold text-dark" style={{ fontSize: '11px' }}>Monitored Countries</span>
                <FaGlobeAmericas className="text-primary" style={{ fontSize: '12px' }} />
              </div>
              <strong className="fs-5 text-dark d-block">{countriesCount}</strong>
              <small className="text-muted d-block" style={{ fontSize: '10px' }}>Active Risk Tracking</small>
            </div>
          </div>
        </div>

        {/* COMPACT MULTI-SEGMENT SAFETY BAR */}
        <div className="progress" style={{ height: '6px' }}>
          <div className="progress-bar bg-success" style={{ width: `${safePercent}%` }} title={`Safe: ${safePercent}%`} />
          <div className="progress-bar bg-warning" style={{ width: `${modPercent}%` }} title={`Moderate: ${modPercent}%`} />
          <div className="progress-bar bg-danger" style={{ width: `${highPercent}%` }} title={`High: ${highPercent}%`} />
        </div>
      </div>

      {/* 3. CLEAN 2-COLUMN RESPONSIVE LAYOUT */}
      <div className="row g-3">
        {/* === LEFT COLUMN: DESTINATIONS BY RISK & ACTIVE ALERTS === */}
        <div className="col-lg-7">
          {/* SAFE DESTINATIONS (LOW RISK) */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <span className="p-1 rounded-circle bg-success text-white small"><FaCheckCircle style={{ fontSize: '9px' }} /></span> Safe Destinations
              </h2>
              <Link className="text-primary text-decoration-none fw-semibold" style={{ fontSize: '12px' }} to="/search-destination">
                Explore All &rarr;
              </Link>
            </div>

            {safeDestinations.length === 0 ? (
              <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>No safe destinations currently listed.</p>
            ) : (
              <div className="row g-2">
                {safeDestinations.map((dest) => (
                  <div className="col-md-6" key={dest._id || dest.name}>
                    <div className="p-2 border rounded-2 bg-light d-flex justify-content-between align-items-center">
                      <div>
                        <strong className="d-block text-dark small" style={{ fontSize: '12px' }}>{dest.name}</strong>
                        <small className="text-muted" style={{ fontSize: '11px' }}>{dest.country} • {dest.weatherSummary || 'Clear'}</small>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-success d-block mb-1" style={{ fontSize: '10px' }}>Safety: {dest.overallRiskScore ?? 90}</span>
                        <Link className="btn btn-outline-primary btn-sm py-0 px-2" style={{ fontSize: '10px' }} to={`/destinations/${encodeURIComponent(dest.name)}`}>
                          View
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* MODERATE RISK DESTINATIONS */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <span className="p-1 rounded-circle bg-warning text-dark small"><FaWind style={{ fontSize: '9px' }} /></span> Moderate Risk Destinations
              </h2>
              <Link className="text-primary text-decoration-none fw-semibold" style={{ fontSize: '12px' }} to="/search-destination">
                Check Advisories &rarr;
              </Link>
            </div>

            {moderateDestinations.length === 0 ? (
              <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>No moderate risk destinations currently tracked.</p>
            ) : (
              <div className="row g-2">
                {moderateDestinations.map((dest) => (
                  <div className="col-md-6" key={dest._id || dest.name}>
                    <div className="p-2 border rounded-2 bg-light d-flex justify-content-between align-items-center">
                      <div>
                        <strong className="d-block text-dark small" style={{ fontSize: '12px' }}>{dest.name}</strong>
                        <small className="text-muted" style={{ fontSize: '11px' }}>{dest.country} • Caution</small>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-warning text-dark d-block mb-1" style={{ fontSize: '10px' }}>Score: {dest.overallRiskScore ?? 65}</span>
                        <Link className="btn btn-outline-secondary btn-sm py-0 px-2" style={{ fontSize: '10px' }} to={`/destinations/${encodeURIComponent(dest.name)}`}>
                          Advisories
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HIGH RISK DESTINATIONS */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <span className="p-1 rounded-circle bg-danger text-white small"><FaExclamationTriangle style={{ fontSize: '9px' }} /></span> High Risk Flagged Destinations
              </h2>
              <span className="badge bg-danger-subtle text-danger border border-danger-subtle" style={{ fontSize: '10px' }}>Travel Warnings</span>
            </div>

            {highDestinations.length === 0 ? (
              <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>No severe risk destinations currently flagged.</p>
            ) : (
              <div className="row g-2">
                {highDestinations.map((dest) => (
                  <div className="col-md-6" key={dest._id || dest.name}>
                    <div className="p-2 border border-danger-subtle rounded-2 bg-danger-subtle d-flex justify-content-between align-items-center">
                      <div>
                        <strong className="d-block text-danger small" style={{ fontSize: '12px' }}>{dest.name}</strong>
                        <small className="text-muted" style={{ fontSize: '11px' }}>{dest.country} • Hazard Alert</small>
                      </div>
                      <div className="text-end">
                        <span className="badge bg-danger d-block mb-1" style={{ fontSize: '10px' }}>Score: {dest.overallRiskScore ?? 35}</span>
                        <Link className="btn btn-outline-danger btn-sm py-0 px-2" style={{ fontSize: '10px' }} to={`/destinations/${encodeURIComponent(dest.name)}`}>
                          Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ACTIVE SAFETY ALERTS */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <FaExclamationTriangle className="text-danger" /> Live Emergency & Safety Advisories
              </h2>
              <Link className="text-primary text-decoration-none fw-semibold" style={{ fontSize: '12px' }} to="/alerts-notifications">
                View All Alerts &rarr;
              </Link>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="p-2 bg-light rounded-2 text-center">
                <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>No active emergency advisories in your travel zones.</p>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {activeAlerts.map((alert, idx) => (
                  <div className="list-group-item px-0 py-2 border-bottom" key={alert._id || idx}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className={`badge ${getSeverityBadgeClass(alert.severity)}`} style={{ fontSize: '10px' }}>
                            {alert.severity}
                          </span>
                          <strong className="small text-dark" style={{ fontSize: '12px' }}>{alert.title}</strong>
                        </div>
                        <p className="text-muted mb-1" style={{ fontSize: '11px' }}>{alert.description}</p>
                        <small className="text-muted" style={{ fontSize: '10px' }}>
                          Region: <strong>{alert.destinationName || alert.destination?.name || 'Global'}</strong> • Source: {alert.source || 'Safety Network'}
                        </small>
                      </div>
                      <span className="badge bg-light text-muted border" style={{ fontSize: '10px', whiteSpace: 'nowrap' }}>
                        {alert.issuedAt ? new Date(alert.issuedAt).toLocaleDateString() : 'Active'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* === RIGHT COLUMN: WEATHER, RECENT TRIPS, SAVED PLACES & TIPS === */}
        <div className="col-lg-5">
          {/* CURRENT WEATHER CARD */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <FaCloudSun className="text-warning" /> Current Weather & Environment
              </h2>
              <span className="badge bg-light text-muted border" style={{ fontSize: '10px' }}>{weatherCity.name}</span>
            </div>

            <div className="p-2 bg-light rounded-2 d-flex align-items-center justify-content-between">
              <div>
                <span className="fs-4 fw-bold text-dark d-block">26°C</span>
                <span className="text-muted" style={{ fontSize: '11px' }}>{weatherCity.weatherSummary || 'Clear Sky & Light Breeze'}</span>
              </div>
              <div className="text-end">
                <div className="text-muted mb-1" style={{ fontSize: '11px' }}><FaTemperatureHigh className="text-danger me-1" /> Humidity: <strong>48%</strong></div>
                <div className="text-muted" style={{ fontSize: '11px' }}><FaWind className="text-info me-1" /> Air Quality: <strong className="text-success">Good (AQI 42)</strong></div>
              </div>
            </div>
          </div>

          {/* RECENT TRIPS */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <FaPlane className="text-primary" /> Your Recent Trips
              </h2>
              <Link className="text-primary text-decoration-none fw-semibold" style={{ fontSize: '12px' }} to="/my-trips">
                My Trips &rarr;
              </Link>
            </div>

            {userTrips.length === 0 ? (
              <div className="p-2 bg-light rounded-2 text-center">
                <p className="text-muted small mb-2" style={{ fontSize: '12px' }}>No itineraries planned yet.</p>
                <Link className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1 py-1" style={{ fontSize: '11px' }} to="/my-trips">
                  <FaPlus /> Plan a Trip
                </Link>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {userTrips.map((trip) => (
                  <div className="list-group-item px-0 py-2 border-bottom d-flex justify-content-between align-items-center" key={trip._id}>
                    <div>
                      <strong className="d-block small text-dark" style={{ fontSize: '12px' }}>{trip.destination}</strong>
                      <small className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                        <FaCalendarAlt style={{ fontSize: '9px' }} />
                        {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                      </small>
                    </div>
                    <div className="text-end">
                      <span className={`badge ${trip.status === 'Active' ? 'bg-success' : 'bg-primary-subtle text-primary'} mb-1 d-block`} style={{ fontSize: '9px' }}>
                        {trip.status}
                      </span>
                      <Link className="text-primary text-decoration-none" style={{ fontSize: '11px' }} to="/my-trips">
                        View &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SAVED PLACES */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-white mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                <FaBookmark className="text-warning" /> Saved Places of Interest
              </h2>
              <Link className="text-primary text-decoration-none fw-semibold" style={{ fontSize: '12px' }} to="/saved-places">
                View All &rarr;
              </Link>
            </div>

            {userSavedPlaces.length === 0 ? (
              <div className="p-2 bg-light rounded-2 text-center">
                <p className="text-muted small mb-2" style={{ fontSize: '12px' }}>No saved places yet.</p>
                <Link className="btn btn-outline-secondary btn-sm py-1" style={{ fontSize: '11px' }} to="/search-destination">
                  Discover Places
                </Link>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {userSavedPlaces.map((place) => (
                  <div className="list-group-item px-0 py-2 border-bottom d-flex justify-content-between align-items-center" key={place._id}>
                    <div>
                      <strong className="d-block small text-dark" style={{ fontSize: '12px' }}>{place.name}</strong>
                      <small className="text-muted" style={{ fontSize: '11px' }}>{place.destinationName || place.city} • <span className="badge bg-light text-dark border" style={{ fontSize: '9px' }}>{place.category || 'Sight'}</span></small>
                    </div>
                    <Link className="btn btn-outline-primary btn-sm py-0 px-2" style={{ fontSize: '10px' }} to="/saved-places">
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SAFETY INTELLIGENCE TIP */}
          <div className="card border-0 shadow-sm rounded-3 p-2 p-md-3 bg-primary-subtle border-start border-primary border-4">
            <h3 className="h6 fw-bold text-primary mb-1 d-flex align-items-center gap-2" style={{ fontSize: '0.88rem' }}>
              <FaLightbulb /> {travelTip?.title || 'Travel Safety Directive'}
            </h3>
            <p className="text-muted mb-0" style={{ fontSize: '11px' }}>
              {travelTip?.message || 'Keep emergency contact numbers saved offline and monitor local meteorological warnings before departure.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;
