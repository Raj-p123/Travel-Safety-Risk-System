import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaCalendarCheck,
  FaCarSide,
  FaCheck,
  FaCheckCircle,
  FaChevronRight,
  FaCity,
  FaClock,
  FaCloudSun,
  FaCompass,
  FaDirections,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
  FaHotel,
  FaInfoCircle,
  FaLandmark,
  FaLayerGroup,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaMonument,
  FaNewspaper,
  FaPlus,
  FaRedo,
  FaRegCalendarAlt,
  FaRoute,
  FaSearch,
  FaSearchLocation,
  FaShieldAlt,
  FaShoppingBag,
  FaSmog,
  FaStar,
  FaSyncAlt,
  FaTimes,
  FaTrash,
  FaTree,
  FaUtensils,
  FaWind
} from 'react-icons/fa';

import { getAirQualityByCity } from '../services/airQualityService';
import { getDestinationPlaces, getTravelOptionsNearPlaces } from '../services/travelOptionsService';
import { getDestination, getDynamicRiskDashboard } from '../services/destinationService';
import { getDisasterRiskByCity } from '../services/disasterService';
import { getTravelSafetyNews } from '../services/newsService';
import { createTrip, deleteTrip, getTrips, updateTrip } from '../services/tripService';
import { getWeatherByCity } from '../services/weatherService';

const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getFutureDateString = (daysAhead = 7) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getWeekendDates = () => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const daysUntilFriday = (5 - dayOfWeek + 7) % 7 || 7;
  const friday = new Date(today);
  friday.setDate(today.getDate() + daysUntilFriday);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);

  const format = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    startDate: format(friday),
    endDate: format(sunday)
  };
};

const formatDate = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const formatDistance = (distance) => {
  if (distance === undefined || distance === null) return '';
  const numericDistance = Number(distance);
  if (Number.isNaN(numericDistance)) return '';
  return numericDistance < 1
    ? `${Math.round(numericDistance * 1000)} m`
    : `${numericDistance.toFixed(1)} km`;
};

const getDestinationParts = (destination = '') => {
  const [cityPart, countryPart] = destination.split(',');
  return {
    city: cityPart.trim(),
    country: countryPart?.trim() || ''
  };
};

const getRiskBadgeClass = (level = '') => level.toLowerCase() || 'low';

const calculateDurationDays = (startDate, endDate) => {
  if (!startDate || !endDate) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = end.getTime() - start.getTime();
  if (diffTime < 0) return null;
  const days = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return days === 1 ? '1 Day' : `${days} Days / ${days - 1} Nights`;
};

const isSelected = (items, item) =>
  items.some((selectedItem) => selectedItem.sourceId === item.sourceId || selectedItem.name === item.name);

const toggleItem = (items, item) =>
  isSelected(items, item)
    ? items.filter((selectedItem) => selectedItem.sourceId !== item.sourceId && selectedItem.name !== item.name)
    : [...items, item];

const placeCategories = [
  { key: 'ALL', label: 'All Places', icon: FaLayerGroup },
  { key: 'Tourist attractions', label: 'Tourist Attractions', icon: FaCompass },
  { key: 'Temples and religious places', label: 'Temples & Religious', icon: FaLandmark },
  { key: 'Famous landmarks', label: 'Famous Landmarks', icon: FaMonument },
  { key: 'Historical places', label: 'Historical Places', icon: FaLandmark },
  { key: 'Museums', label: 'Museums', icon: FaMonument },
  { key: 'Parks', label: 'Parks & Nature', icon: FaTree },
  { key: 'Popular areas', label: 'Popular Areas', icon: FaShoppingBag },
  { key: 'Other points of interest', label: 'Points of Interest', icon: FaMapMarkerAlt }
];

const nearbyTabs = [
  { key: 'ALL', label: 'All Options', icon: FaSearchLocation },
  { key: 'hotels', label: 'Hotels / Stay', icon: FaHotel },
  { key: 'restaurants', label: 'Food & Dining', icon: FaUtensils },
  { key: 'transport', label: 'Transit & Mobility', icon: FaCarSide }
];

const quickDestinations = ['Delhi', 'Bhubaneswar', 'Mumbai', 'Goa', 'Jaipur', 'Tokyo'];

const PlaceCard = ({ isPicked, onToggle, place }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article
      className={`place-compact-card ${isPicked ? 'selected' : ''}`}
      onClick={() => onToggle(place)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle(place);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="place-thumb-container">
        {place.imageUrl && !imgFailed ? (
          <img
            alt={place.name}
            className="place-card-image"
            loading="lazy"
            onError={() => setImgFailed(true)}
            src={place.imageUrl}
          />
        ) : (
          <div className="place-card-placeholder">
            <FaLandmark />
          </div>
        )}

        <span className="place-card-cat-badge">
          {place.category || place.type || 'Point of Interest'}
        </span>

        <div className={`place-card-select-circle ${isPicked ? 'checked' : ''}`}>
          {isPicked ? <FaCheck /> : <FaPlus />}
        </div>
      </div>

      <div className="place-card-content">
        <div className="place-card-top-meta">
          <h3 className="place-card-title" title={place.name}>
            {place.name}
          </h3>
        </div>

        <p className="place-card-desc" title={place.description}>
          {place.description || 'Explore this iconic landmark and scenic destination.'}
        </p>

        <div className="place-card-meta-row">
          <span className="place-card-location" title={place.location || place.address}>
            <FaMapMarkerAlt className="me-1 text-primary flex-shrink-0" />
            <span>{place.location || place.address || 'Central District'}</span>
          </span>
          {place.distance && (
            <span className="place-card-dist-pill">
              {formatDistance(place.distance)}
            </span>
          )}
        </div>

        <div className="place-card-action-bar">
          <button
            className={`place-card-btn ${isPicked ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(place);
            }}
            type="button"
          >
            {isPicked ? (
              <>
                <FaCheckCircle className="me-1 text-success" />
                <span>Selected</span>
              </>
            ) : (
              <>
                <FaPlus className="me-1" />
                <span>Select Place</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

const NearbyOptionCard = ({ isPicked, onToggle, option }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const categoryKey = option.category || 'hotels';

  const getSelectLabel = () => {
    if (categoryKey === 'hotels') return isPicked ? 'Hotel Selected' : 'Select Hotel';
    if (categoryKey === 'restaurants') return isPicked ? 'Food Selected' : 'Select Restaurant';
    return isPicked ? 'Transit Selected' : 'Select Transit';
  };

  return (
    <article
      className={`nearby-option-card ${isPicked ? 'selected' : ''}`}
      onClick={() => onToggle(categoryKey, option)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle(categoryKey, option);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="nearby-card-thumb-container">
        {option.imageUrl && !imgFailed ? (
          <img
            alt={option.name}
            className="nearby-card-thumb"
            loading="lazy"
            onError={() => setImgFailed(true)}
            src={option.imageUrl}
          />
        ) : (
          <div className="nearby-card-placeholder">
            {categoryKey === 'hotels' && <FaHotel />}
            {categoryKey === 'restaurants' && <FaUtensils />}
            {categoryKey === 'transport' && <FaCarSide />}
          </div>
        )}
        <span className={`nearby-category-badge ${categoryKey}`}>
          {option.subCategory || option.type || categoryKey}
        </span>
        <div className={`nearby-select-circle ${isPicked ? 'checked' : ''}`}>
          {isPicked ? <FaCheck /> : <FaPlus />}
        </div>
      </div>

      <div className="nearby-card-body">
        <div className="nearby-card-header">
          <h3 title={option.name}>{option.name}</h3>
          {option.rating && (
            <span className="nearby-rating-chip">
              <FaStar /> {option.rating}
            </span>
          )}
        </div>

        <div className="nearby-card-meta">
          {option.distanceText ? (
            <div className="nearby-distance-tag">
              <FaMapMarkerAlt className="flex-shrink-0" />
              <span>{option.distanceText}</span>
            </div>
          ) : option.distance !== undefined ? (
            <div className="nearby-distance-tag">
              <FaMapMarkerAlt className="flex-shrink-0" />
              <span>{formatDistance(option.distance)} away</span>
            </div>
          ) : null}

          {option.cuisine && (
            <div className="nearby-cuisine-tag">
              <FaUtensils className="flex-shrink-0" />
              <span>{option.cuisine}</span>
            </div>
          )}

          <p className="nearby-address-text" title={option.address || option.location}>
            {option.address || option.location || 'Location on OpenStreetMap'}
          </p>
        </div>

        <div className="nearby-card-actions">
          <button
            className={`btn btn-sm ${isPicked ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(categoryKey, option);
            }}
            type="button"
          >
            {isPicked ? (
              <>
                <FaCheck className="me-1" /> {getSelectLabel()}
              </>
            ) : (
              <>
                <FaPlus className="me-1" /> {getSelectLabel()}
              </>
            )}
          </button>

          {(option.mapUrl || option.externalSearchUrl) && (
            <a
              className="btn btn-sm btn-outline-secondary nearby-map-btn"
              href={option.mapUrl || option.externalSearchUrl}
              onClick={(e) => e.stopPropagation()}
              rel="noopener noreferrer"
              target="_blank"
              title="Open location in map"
            >
              <FaExternalLinkAlt className="me-1" /> Map
            </a>
          )}
        </div>
      </div>
    </article>
  );
};

const TripCard = ({ context, onDelete, onEdit, onOpenDetails, trip }) => {
  const weather = context?.weather;
  const risk = context?.risk;
  const alerts = risk?.alerts || [];
  const durationText = calculateDurationDays(trip.startDate, trip.endDate);

  const placesCount = trip.sections?.placesToVisit?.length || 0;
  const hotelsCount = trip.sections?.hotels?.length || 0;
  const restaurantsCount = trip.sections?.restaurants?.length || 0;
  const transportCount = trip.sections?.transport?.length || 0;

  return (
    <article className="dashboard-info-card trip-card trip-planner-card">
      <div className="trip-card-main">
        <div className="info-card-icon">
          <FaCalendarCheck />
        </div>
        <div className="trip-card-details-header">
          <div className="trip-card-title-row">
            <h2>{trip.destination}</h2>
            <span className={`dashboard-risk-badge ${trip.status.toLowerCase()}`}>
              {trip.status}
            </span>
          </div>
          <p className="trip-dates-row">
            <FaRegCalendarAlt className="me-1" />
            {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
            {durationText && <span className="trip-duration-pill ms-2">{durationText}</span>}
          </p>
        </div>
      </div>

      <div className="trip-actions">
        <button
          className="btn btn-outline-primary btn-sm"
          onClick={() => onOpenDetails(trip)}
          type="button"
        >
          <FaEye /> View Details
        </button>
        <button
          className="btn btn-outline-secondary btn-sm"
          onClick={() => onEdit(trip)}
          type="button"
        >
          <FaEdit /> Edit Dates
        </button>
        <button
          className="btn btn-outline-danger btn-sm"
          onClick={() => onDelete(trip.id)}
          type="button"
        >
          <FaTrash /> Delete
        </button>
      </div>

      <div className="trip-live-summary">
        <div>
          <FaCloudSun />
          <span>Weather</span>
          <strong>
            {weather
              ? `${Math.round(weather.temperature)} °C, ${weather.description || weather.weather}`
              : 'Unavailable'}
          </strong>
        </div>
        <div>
          <FaShieldAlt />
          <span>Safety Score</span>
          <strong>
            {risk?.overallScore !== undefined
              ? `${risk.overallScore}/100 ${risk.overallRiskLevel}`
              : 'Unavailable'}
          </strong>
        </div>
        <div>
          <FaSearchLocation />
          <span>Active Alerts</span>
          <strong>{alerts.length} found</strong>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="trip-alert-preview">
          {alerts.slice(0, 2).map((alert) => (
            <div key={`${alert.title}-${alert.time}`}>
              <span className={`dashboard-risk-badge ${getRiskBadgeClass(alert.severity)}`}>
                {alert.severity}
              </span>
              <strong>{alert.title}</strong>
              <small>
                {alert.source} - {formatDateTime(alert.time)}
              </small>
            </div>
          ))}
        </div>
      )}

      <div className="trip-items-summary-chips">
        <span className={`item-chip ${placesCount > 0 ? 'active' : ''}`}>
          <FaMapMarkedAlt /> {placesCount} Places
        </span>
        <span className={`item-chip ${hotelsCount > 0 ? 'active' : ''}`}>
          <FaHotel /> {hotelsCount} Hotels
        </span>
        <span className={`item-chip ${restaurantsCount > 0 ? 'active' : ''}`}>
          <FaUtensils /> {restaurantsCount} Dining
        </span>
        <span className={`item-chip ${transportCount > 0 ? 'active' : ''}`}>
          <FaCarSide /> {transportCount} Transit
        </span>
      </div>

      <div className="trip-section-grid">
        <SavedTripSection
          icon={FaMapMarkedAlt}
          items={trip.sections?.placesToVisit || []}
          title="Selected Places"
        />
        <SavedTripSection
          icon={FaHotel}
          items={trip.sections?.hotels || []}
          title="Hotels"
        />
        <SavedTripSection
          icon={FaUtensils}
          items={trip.sections?.restaurants || []}
          title="Restaurants"
        />
        <SavedTripSection
          icon={FaCarSide}
          items={trip.sections?.transport || []}
          title="Transport"
        />
      </div>
    </article>
  );
};

const SavedTripSection = ({ icon: Icon, items, title }) => (
  <div className="trip-planner-section">
    <div>
      <Icon />
      <strong>{title} ({items.length})</strong>
    </div>
    {items.length === 0 ? (
      <span className="text-muted">None selected.</span>
    ) : (
      <div className="saved-option-list">
        {items.slice(0, 3).map((item) => (
          <div className="saved-option-row" key={item.id || item.sourceId || item.name}>
            <span>
              <strong>{item.name}</strong>
              <small>{item.location || item.address || item.type}</small>
            </span>
          </div>
        ))}
        {items.length > 3 && (
          <small className="text-muted text-end">+{items.length - 3} more</small>
        )}
      </div>
    )}
  </div>
);

const getTripCoordinates = (trip) => {
  const coords = [];
  const addCoord = (item, type) => {
    const lat = item.latitude !== undefined ? Number(item.latitude) : (item.lat !== undefined ? Number(item.lat) : item.coordinates?.lat);
    const lon = item.longitude !== undefined ? Number(item.longitude) : (item.lon !== undefined ? Number(item.lon) : item.coordinates?.lon);
    if (lat !== undefined && lon !== undefined && !Number.isNaN(lat) && !Number.isNaN(lon)) {
      coords.push({
        lat,
        lon,
        name: item.name,
        type
      });
    }
  };

  (trip.sections?.placesToVisit || []).forEach((p) => addCoord(p, 'Place'));
  (trip.sections?.hotels || []).forEach((h) => addCoord(h, 'Hotel'));
  (trip.sections?.restaurants || []).forEach((r) => addCoord(r, 'Restaurant'));
  (trip.sections?.transport || []).forEach((t) => addCoord(t, 'Transport'));

  return coords;
};

const getMapEmbedUrl = (coords) => {
  if (coords && coords.length > 0) {
    const lats = coords.map((c) => c.lat);
    const lons = coords.map((c) => c.lon);
    const minLat = Math.min(...lats) - 0.03;
    const maxLat = Math.max(...lats) + 0.03;
    const minLon = Math.min(...lons) - 0.03;
    const maxLon = Math.max(...lons) + 0.03;
    const centerLat = (minLat + maxLat) / 2;
    const centerLon = (minLon + maxLon) / 2;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${minLon.toFixed(4)}%2C${minLat.toFixed(4)}%2C${maxLon.toFixed(4)}%2C${maxLat.toFixed(4)}&layer=mapnik&marker=${centerLat.toFixed(4)}%2C${centerLon.toFixed(4)}`;
  }
  return null;
};

const getDirectionsUrl = (trip, coords) => {
  if (coords && coords.length > 1) {
    const points = coords.map((c) => `${c.lat},${c.lon}`).join('/');
    return `https://www.google.com/maps/dir/${points}`;
  }
  if (coords && coords.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${coords[0].lat},${coords[0].lon}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.destination)}`;
};

const TripDetailsModal = ({
  context,
  isRefreshing,
  onClose,
  onDelete,
  onEdit,
  onRefreshContext,
  trip
}) => {
  if (!trip) return null;
  const weather = context?.weather;
  const risk = context?.risk;
  const airQuality = context?.airQuality;
  const disasters = context?.disasters;
  const news = context?.news;
  const lastRefreshed = context?.lastRefreshed;

  const coords = getTripCoordinates(trip);
  const mapUrl = getMapEmbedUrl(coords);
  const directionsUrl = getDirectionsUrl(trip, coords);

  const totalItemsCount =
    (trip.sections?.placesToVisit?.length || 0) +
    (trip.sections?.hotels?.length || 0) +
    (trip.sections?.restaurants?.length || 0) +
    (trip.sections?.transport?.length || 0);

  return (
    <div className="modal-backdrop-custom">
      <div className="modal-content-custom modal-xl-custom">
        {/* MODAL HEADER */}
        <div className="modal-header-custom">
          <div className="d-flex flex-column gap-1">
            <div className="d-flex align-items-center gap-2">
              <span className={`badge text-uppercase ${
                trip.status === 'Active'
                  ? 'bg-success'
                  : trip.status === 'Completed'
                  ? 'bg-secondary'
                  : 'bg-primary'
              }`}>
                {trip.status} Trip
              </span>
              <span className="text-muted small">
                Created on {formatDate(trip.createdAt)}
              </span>
            </div>
            <h2 className="mb-0">{trip.destination}</h2>
            <p className="mb-0 text-muted">
              <FaRegCalendarAlt className="me-1 text-primary" />
              {formatDate(trip.startDate)} to {formatDate(trip.endDate)} •{' '}
              <strong>{calculateDurationDays(trip.startDate, trip.endDate)}</strong> • {totalItemsCount} itinerary items
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
              disabled={isRefreshing}
              onClick={() => onRefreshContext(trip)}
              title="Refresh live weather, risk, AQI, news, and disaster data"
              type="button"
            >
              <FaSyncAlt className={isRefreshing ? 'spin-animation' : ''} />
              <span className="d-none d-sm-inline">{isRefreshing ? 'Refreshing...' : 'Refresh Live Data'}</span>
            </button>
            <button
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
              onClick={() => onEdit(trip)}
              title="Edit trip dates"
              type="button"
            >
              <FaEdit />
              <span className="d-none d-sm-inline">Edit</span>
            </button>
            <button
              className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
              onClick={() => onDelete(trip.id)}
              title="Delete this trip"
              type="button"
            >
              <FaTrash />
              <span className="d-none d-sm-inline">Delete</span>
            </button>
            <button className="btn-close-custom ms-1" onClick={onClose} type="button">
              <FaTimes />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="modal-body-custom">
          {/* 1. LIVE SAFETY & ENVIRONMENTAL CONTEXT TILES */}
          <div className="trip-live-metrics-grid mb-4">
            {/* WEATHER */}
            <div className="live-metric-card">
              <div className="metric-header">
                <FaCloudSun className="text-primary fs-5" />
                <span className="metric-title">Current Weather</span>
              </div>
              {weather ? (
                <div className="metric-body">
                  <div className="metric-primary-value">
                    {weather.temperature !== undefined ? `${Math.round(weather.temperature)}°C` : 'N/A'}
                  </div>
                  <div className="metric-sub-text text-capitalize">
                    {weather.description || weather.condition || weather.weather || 'Clear'}
                  </div>
                  <div className="metric-tags-row mt-2">
                    {weather.humidity !== undefined && (
                      <span className="badge bg-light text-dark border">
                        💧 {weather.humidity}% Humidity
                      </span>
                    )}
                    {weather.windSpeed !== undefined && (
                      <span className="badge bg-light text-dark border">
                        💨 {weather.windSpeed} km/h Wind
                      </span>
                    )}
                    {weather.uvIndex !== undefined && (
                      <span className="badge bg-light text-dark border">
                        ☀️ UV: {weather.uvIndex}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-muted small py-2">Weather data currently unavailable.</div>
              )}
            </div>

            {/* SAFETY / RISK SCORE */}
            <div className="live-metric-card">
              <div className="metric-header">
                <FaShieldAlt className={`fs-5 ${
                  (risk?.overallRiskLevel || '').toUpperCase() === 'LOW'
                    ? 'text-success'
                    : (risk?.overallRiskLevel || '').toUpperCase() === 'MODERATE'
                    ? 'text-warning'
                    : 'text-danger'
                }`} />
                <span className="metric-title">Safety Risk Assessment</span>
              </div>
              {risk ? (
                <div className="metric-body">
                  <div className="d-flex align-items-center gap-2">
                    <span className="metric-primary-value">
                      {risk.overallRiskScore !== undefined ? `${risk.overallRiskScore}/100` : `${risk.overallScore || 15}/100`}
                    </span>
                    <span className={`badge ${
                      (risk.overallRiskLevel || 'LOW').toUpperCase() === 'LOW'
                        ? 'bg-success'
                        : (risk.overallRiskLevel || 'MODERATE').toUpperCase() === 'MODERATE'
                        ? 'bg-warning text-dark'
                        : 'bg-danger'
                    }`}>
                      {risk.overallRiskLevel || 'Safe'} Level
                    </span>
                  </div>
                  <div className="metric-sub-text">
                    {risk.safetyIndex || risk.recommendation || 'Favorable travel safety posture for this region.'}
                  </div>
                  <small className="text-muted d-block mt-2">
                    Source: SafeRoute Global Intelligence Engine
                  </small>
                </div>
              ) : (
                <div className="text-muted small py-2">Safety risk metrics unavailable.</div>
              )}
            </div>

            {/* AIR QUALITY (AQI) */}
            <div className="live-metric-card">
              <div className="metric-header">
                <FaSmog className="text-info fs-5" />
                <span className="metric-title">Air Quality Index (AQI)</span>
              </div>
              {airQuality ? (
                <div className="metric-body">
                  <div className="d-flex align-items-center gap-2">
                    <span className="metric-primary-value">{airQuality.aqi || airQuality.score || 'N/A'}</span>
                    <span className={`badge ${
                      (airQuality.level || airQuality.status || '').toLowerCase() === 'good'
                        ? 'bg-success'
                        : (airQuality.level || airQuality.status || '').toLowerCase() === 'moderate'
                        ? 'bg-warning text-dark'
                        : 'bg-secondary'
                    }`}>
                      {airQuality.level || airQuality.status || 'Standard'}
                    </span>
                  </div>
                  <div className="metric-sub-text">
                    {airQuality.advisory || airQuality.mainPollutant ? `Main Pollutant: ${airQuality.mainPollutant || 'PM2.5'}` : 'Air quality index recorded.'}
                  </div>
                  <div className="metric-tags-row mt-2">
                    {airQuality.pm25 !== undefined && (
                      <span className="badge bg-light text-dark border">PM2.5: {airQuality.pm25} µg/m³</span>
                    )}
                    {airQuality.pm10 !== undefined && (
                      <span className="badge bg-light text-dark border">PM10: {airQuality.pm10} µg/m³</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-muted small py-2">Air quality data unavailable for this location.</div>
              )}
            </div>

            {/* DISASTER & SEISMIC ACTIVITY */}
            <div className="live-metric-card">
              <div className="metric-header">
                <FaExclamationTriangle className="text-warning fs-5" />
                <span className="metric-title">Disaster & Seismic Activity</span>
              </div>
              {disasters ? (
                <div className="metric-body">
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-light text-dark border">
                      {disasters.recentEarthquakes?.length || 0} Recent Events
                    </span>
                    <span className={`badge ${
                      (disasters.riskLevel || 'LOW').toUpperCase() === 'LOW'
                        ? 'bg-success'
                        : 'bg-warning text-dark'
                    }`}>
                      {disasters.riskLevel || 'Low'} Disaster Risk
                    </span>
                  </div>
                  {disasters.recentEarthquakes && disasters.recentEarthquakes.length > 0 ? (
                    <div className="mt-2">
                      <strong className="small text-dark d-block">
                        Latest: M{disasters.recentEarthquakes[0].magnitude} ({disasters.recentEarthquakes[0].distanceFromDestination} km away)
                      </strong>
                      <small className="text-muted">
                        {disasters.recentEarthquakes[0].place}
                      </small>
                    </div>
                  ) : (
                    <p className="metric-sub-text mt-2 mb-0">
                      No significant recent seismic events recorded within 500 km.
                    </p>
                  )}
                  <small className="text-muted d-block mt-2">
                    Source: USGS Earthquake Hazards Program
                  </small>
                </div>
              ) : (
                <div className="text-muted small py-2">Disaster event monitoring unavailable.</div>
              )}
            </div>
          </div>

          {/* 2. RELEVANT NEWS & TRAVEL ALERTS */}
          {news && news.length > 0 && (
            <div className="trip-news-section mb-4">
              <div className="d-flex align-items-center gap-2 mb-2">
                <FaNewspaper className="text-primary" />
                <h3 className="h6 fw-bold mb-0 text-dark">Live News & Safety Advisories</h3>
              </div>
              <div className="news-articles-row">
                {news.slice(0, 3).map((article, idx) => (
                  <div className="news-mini-card" key={article.url || idx}>
                    <strong className="news-title">{article.title}</strong>
                    <div className="d-flex justify-content-between align-items-center mt-2">
                      <small className="text-muted">{article.source?.name || article.source || 'News Desk'}</small>
                      {article.url && (
                        <a
                          className="news-read-link"
                          href={article.url}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Read <FaExternalLinkAlt className="ms-1" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. INTERACTIVE MAP & ROUTE DIRECTIONS */}
          <div className="trip-interactive-map-panel mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-2 gap-2">
              <div>
                <h3 className="h6 fw-bold mb-0 text-dark">
                  <FaMapMarkedAlt className="text-primary me-2" />
                  Interactive Itinerary Map & Location Pins ({coords.length} locations)
                </h3>
                <small className="text-muted">
                  Explore selected places and accommodations on OpenStreetMap.
                </small>
              </div>

              <div className="d-flex align-items-center gap-2">
                <a
                  className="btn btn-outline-primary btn-sm"
                  href={directionsUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <FaRoute className="me-1" /> Open Route Directions
                </a>
              </div>
            </div>

            {mapUrl ? (
              <div className="trip-map-container">
                <iframe
                  className="trip-osm-embed"
                  loading="lazy"
                  src={mapUrl}
                  title={`Map of ${trip.destination}`}
                />
                <div className="trip-map-overlay-pins">
                  {coords.map((c, idx) => (
                    <a
                      className="map-pin-pill"
                      href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=16/${c.lat}/${c.lon}`}
                      key={c.name + idx}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <FaMapMarkerAlt className="me-1 text-danger" />
                      <span>{c.name}</span>
                      <small className="text-muted ms-1">({c.type})</small>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <div className="dashboard-empty-state py-3">
                Location coordinates unavailable for embedded map.
              </div>
            )}
          </div>

          {/* 4. ITINERARY SECTIONS BREAKDOWN */}
          <div className="modal-sections-grid">
            {/* PLACES */}
            <div className="modal-detail-box">
              <h3>
                <FaMapMarkedAlt className="text-primary me-2" />
                Places to Visit ({trip.sections?.placesToVisit?.length || 0})
              </h3>
              {trip.sections?.placesToVisit?.length === 0 ? (
                <p className="text-muted small">No places selected for this trip.</p>
              ) : (
                <div className="modal-item-list">
                  {trip.sections.placesToVisit.map((place) => (
                    <div className="modal-item-card" key={place.id || place.sourceId || place.name}>
                      <div>
                        <strong>{place.name}</strong>
                        <small className="text-primary d-block">{place.category || place.type || 'Landmark'}</small>
                        <small className="text-muted d-block">{place.location || place.address}</small>
                      </div>
                      {(place.mapUrl || (place.latitude && place.longitude)) && (
                        <a
                          className="btn btn-sm btn-outline-secondary p-1"
                          href={place.mapUrl || `https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=16/${place.latitude}/${place.longitude}`}
                          rel="noopener noreferrer"
                          target="_blank"
                          title="View on OpenStreetMap"
                        >
                          <FaExternalLinkAlt />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* HOTELS */}
            <div className="modal-detail-box">
              <h3>
                <FaHotel className="text-primary me-2" />
                Hotels & Accommodation ({trip.sections?.hotels?.length || 0})
              </h3>
              {trip.sections?.hotels?.length === 0 ? (
                <p className="text-muted small">No hotels selected for this trip.</p>
              ) : (
                <div className="modal-item-list">
                  {trip.sections.hotels.map((hotel) => (
                    <div className="modal-item-card" key={hotel.id || hotel.sourceId || hotel.name}>
                      <div>
                        <strong>{hotel.name}</strong>
                        <small className="text-primary d-block">
                          {hotel.subCategory || hotel.type || 'Hotel'} {hotel.distanceText ? `• ${hotel.distanceText}` : ''}
                        </small>
                        <small className="text-muted d-block">{hotel.address || hotel.location}</small>
                      </div>
                      {(hotel.mapUrl || (hotel.latitude && hotel.longitude)) && (
                        <a
                          className="btn btn-sm btn-outline-secondary p-1"
                          href={hotel.mapUrl || `https://www.openstreetmap.org/?mlat=${hotel.latitude}&mlon=${hotel.longitude}#map=16/${hotel.latitude}/${hotel.longitude}`}
                          rel="noopener noreferrer"
                          target="_blank"
                          title="View on Map"
                        >
                          <FaExternalLinkAlt />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RESTAURANTS */}
            <div className="modal-detail-box">
              <h3>
                <FaUtensils className="text-primary me-2" />
                Restaurants & Dining ({trip.sections?.restaurants?.length || 0})
              </h3>
              {trip.sections?.restaurants?.length === 0 ? (
                <p className="text-muted small">No restaurants selected for this trip.</p>
              ) : (
                <div className="modal-item-list">
                  {trip.sections.restaurants.map((rest) => (
                    <div className="modal-item-card" key={rest.id || rest.sourceId || rest.name}>
                      <div>
                        <strong>{rest.name}</strong>
                        <small className="text-danger d-block">
                          {rest.cuisine || rest.subCategory || 'Dining'} {rest.distanceText ? `• ${rest.distanceText}` : ''}
                        </small>
                        <small className="text-muted d-block">{rest.address || rest.location}</small>
                      </div>
                      {(rest.mapUrl || (rest.latitude && rest.longitude)) && (
                        <a
                          className="btn btn-sm btn-outline-secondary p-1"
                          href={rest.mapUrl || `https://www.openstreetmap.org/?mlat=${rest.latitude}&mlon=${rest.longitude}#map=16/${rest.latitude}/${rest.longitude}`}
                          rel="noopener noreferrer"
                          target="_blank"
                          title="View on Map"
                        >
                          <FaExternalLinkAlt />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TRANSPORT */}
            <div className="modal-detail-box">
              <h3>
                <FaCarSide className="text-primary me-2" />
                Transport & Transit ({trip.sections?.transport?.length || 0})
              </h3>
              {trip.sections?.transport?.length === 0 ? (
                <p className="text-muted small">No transport options selected.</p>
              ) : (
                <div className="modal-item-list">
                  {trip.sections.transport.map((trans) => (
                    <div className="modal-item-card" key={trans.id || trans.sourceId || trans.name}>
                      <div>
                        <strong>{trans.name}</strong>
                        <small className="text-success d-block">
                          {trans.subCategory || trans.type || 'Transit Option'} {trans.distanceText ? `• ${trans.distanceText}` : ''}
                        </small>
                        <small className="text-muted d-block">{trans.address || trans.location}</small>
                      </div>
                      {(trans.mapUrl || (trans.latitude && trans.longitude)) && (
                        <a
                          className="btn btn-sm btn-outline-secondary p-1"
                          href={trans.mapUrl || `https://www.openstreetmap.org/?mlat=${trans.latitude}&mlon=${trans.longitude}#map=16/${trans.latitude}/${trans.longitude}`}
                          rel="noopener noreferrer"
                          target="_blank"
                          title="View on Map"
                        >
                          <FaExternalLinkAlt />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="modal-footer-custom d-flex justify-content-between align-items-center">
          <small className="text-muted">
            {lastRefreshed ? `Live context last refreshed at ${lastRefreshed}` : 'Live data loaded from OpenStreetMap & SafeRoute APIs.'}
          </small>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-outline-secondary" onClick={onClose} type="button">
              <FaArrowLeft className="me-1" /> Back to My Trips
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EditTripModal = ({ isSaving, onClose, onSave, trip }) => {
  const [editDates, setEditDates] = useState({
    startDate: trip?.startDate ? new Date(trip.startDate).toISOString().split('T')[0] : '',
    endDate: trip?.endDate ? new Date(trip.endDate).toISOString().split('T')[0] : ''
  });
  const [dateError, setDateError] = useState('');

  if (!trip) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!editDates.startDate || !editDates.endDate) {
      setDateError('Please provide both start and end dates.');
      return;
    }
    if (new Date(editDates.endDate) < new Date(editDates.startDate)) {
      setDateError('End date cannot be before start date.');
      return;
    }
    setDateError('');
    onSave(trip.id, {
      startDate: editDates.startDate,
      endDate: editDates.endDate
    });
  };

  return (
    <div className="modal-backdrop-custom">
      <div className="modal-content-custom modal-sm-custom">
        <form onSubmit={handleSubmit}>
          <div className="modal-header-custom">
            <div>
              <h2>Edit Trip Dates</h2>
              <p className="mb-0 text-muted">{trip.destination}</p>
            </div>
            <button className="btn-close-custom" onClick={onClose} type="button">
              <FaTimes />
            </button>
          </div>

          <div className="modal-body-custom">
            {dateError && <div className="alert alert-danger mb-3">{dateError}</div>}
            <div className="mb-3">
              <label className="form-label fw-bold" htmlFor="edit-start-date">
                Start Date
              </label>
              <input
                className="form-control"
                id="edit-start-date"
                onChange={(e) => setEditDates((prev) => ({ ...prev, startDate: e.target.value }))}
                required
                type="date"
                value={editDates.startDate}
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold" htmlFor="edit-end-date">
                End Date
              </label>
              <input
                className="form-control"
                id="edit-end-date"
                min={editDates.startDate}
                onChange={(e) => setEditDates((prev) => ({ ...prev, endDate: e.target.value }))}
                required
                type="date"
                value={editDates.endDate}
              />
            </div>
          </div>

          <div className="modal-footer-custom">
            <button className="btn btn-outline-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="btn btn-primary" disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : 'Update Dates'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MyTrips = () => {
  const [citySearch, setCitySearch] = useState('');
  const [dates, setDates] = useState({
    startDate: getFutureDateString(3),
    endDate: getFutureDateString(7)
  });
  const [destinationData, setDestinationData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingNearby, setIsLoadingNearby] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [nearbyActiveTab, setNearbyActiveTab] = useState('ALL');
  const [nearbyPageSize, setNearbyPageSize] = useState(9);
  const [nearbyError, setNearbyError] = useState('');
  const [placeCategoryFilter, setPlaceCategoryFilter] = useState('ALL');
  const [placesPageSize, setPlacesPageSize] = useState(9);
  const [plannerStep, setPlannerStep] = useState('search');
  const [selectedOptions, setSelectedOptions] = useState({
    hotels: [],
    restaurants: [],
    transport: []
  });
  const [selectedPlaces, setSelectedPlaces] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [travelOptions, setTravelOptions] = useState(null);
  const [tripContext, setTripContext] = useState({});
  const [trips, setTrips] = useState([]);
  const [viewingTrip, setViewingTrip] = useState(null);
  const [editingTrip, setEditingTrip] = useState(null);
  const [destinationContext, setDestinationContext] = useState(null);

  useEffect(() => {
    if (!destinationData?.city) {
      setDestinationContext(null);
      return;
    }
    const fetchDestContext = async () => {
      try {
        const [weatherRes, riskRes] = await Promise.allSettled([
          getWeatherByCity(destinationData.city),
          getDynamicRiskDashboard({ city: destinationData.city, country: destinationData.country })
        ]);
        setDestinationContext({
          weather: weatherRes.status === 'fulfilled' ? weatherRes.value : null,
          risk: riskRes.status === 'fulfilled' ? riskRes.value : null
        });
      } catch {
        // Non-blocking
      }
    };
    fetchDestContext();
  }, [destinationData]);

  const location = useLocation();

  useEffect(() => {
    if (location.state?.addPlace && location.state?.destination) {
      const targetCity = location.state.destination;
      const placeToAdd = location.state.addPlace;
      setCitySearch(targetCity);

      const initiateWithSavedPlace = async () => {
        setIsSaving(true);
        setError('');
        try {
          const data = await getDestinationPlaces(targetCity.trim());
          setDestinationData(data);
          const matchedPlace = (data.places || []).find(
            (p) => p.name?.toLowerCase().trim() === placeToAdd.name?.toLowerCase().trim()
          ) || placeToAdd;

          setSelectedPlaces([matchedPlace]);
          setPlannerStep('places');
        } catch {
          // Graceful fallback
        } finally {
          setIsSaving(false);
        }
      };

      initiateWithSavedPlace();
    }
  }, [location.state]);

  const groupedTrips = useMemo(
    () => ({
      Active: trips.filter((trip) => trip.status === 'Active'),
      Upcoming: trips.filter((trip) => trip.status === 'Upcoming'),
      Completed: trips.filter((trip) => trip.status === 'Completed')
    }),
    [trips]
  );

  const filteredPlaces = useMemo(() => {
    if (!destinationData?.places) return [];
    if (placeCategoryFilter === 'ALL') return destinationData.places;
    return destinationData.places.filter(
      (p) => (p.category || '').toLowerCase() === placeCategoryFilter.toLowerCase()
    );
  }, [destinationData, placeCategoryFilter]);

  const visiblePlaces = useMemo(() => {
    return filteredPlaces.slice(0, placesPageSize);
  }, [filteredPlaces, placesPageSize]);

  const categoryCounts = useMemo(() => {
    const counts = { ALL: destinationData?.places?.length || 0 };
    if (!destinationData?.places) return counts;
    destinationData.places.forEach((p) => {
      const cat = p.category || 'Tourist attractions';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [destinationData]);

  const displayedNearbyOptions = useMemo(() => {
    if (!travelOptions) return [];
    if (nearbyActiveTab === 'ALL') {
      return [
        ...(travelOptions.hotels || []),
        ...(travelOptions.restaurants || []),
        ...(travelOptions.transport || [])
      ];
    }
    return travelOptions[nearbyActiveTab] || [];
  }, [travelOptions, nearbyActiveTab]);

  const visibleNearbyOptions = useMemo(() => {
    return displayedNearbyOptions.slice(0, nearbyPageSize);
  }, [displayedNearbyOptions, nearbyPageSize]);

  const totalNearbyCount = useMemo(() => {
    if (!travelOptions) return 0;
    return (
      (travelOptions.hotels?.length || 0) +
      (travelOptions.restaurants?.length || 0) +
      (travelOptions.transport?.length || 0)
    );
  }, [travelOptions]);

  const totalSelectedNearbyCount = useMemo(() => {
    return (
      selectedOptions.hotels.length +
      selectedOptions.restaurants.length +
      selectedOptions.transport.length
    );
  }, [selectedOptions]);

  const dateValidationState = useMemo(() => {
    if (!dates.startDate || !dates.endDate) {
      return { isValid: false, message: 'Please select both start and end dates.' };
    }
    const today = getTodayString();
    if (dates.startDate < today) {
      return { isValid: false, message: 'Start date cannot be in the past.' };
    }
    if (dates.endDate < dates.startDate) {
      return { isValid: false, message: 'End date cannot be before start date.' };
    }
    return { isValid: true, message: '' };
  }, [dates]);

  const [isRefreshingContext, setIsRefreshingContext] = useState(false);

  const fetchFullTripContext = async (trip) => {
    if (!trip) return null;
    const destination = getDestinationParts(trip.destination);
    const [weatherRes, riskRes, aqiRes, disasterRes, newsRes] = await Promise.allSettled([
      getWeatherByCity(destination.city),
      getDynamicRiskDashboard(destination),
      getAirQualityByCity(destination.city),
      getDisasterRiskByCity(destination.city),
      getTravelSafetyNews(destination)
    ]);

    return {
      weather: weatherRes.status === 'fulfilled' ? weatherRes.value : null,
      risk: riskRes.status === 'fulfilled' ? riskRes.value : null,
      airQuality: aqiRes.status === 'fulfilled' ? aqiRes.value : null,
      disasters: disasterRes.status === 'fulfilled' ? disasterRes.value : null,
      news: newsRes.status === 'fulfilled' ? newsRes.value : null,
      lastRefreshed: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  };

  const loadTripContext = async (tripList) => {
    const entries = await Promise.all(
      tripList.map(async (trip) => {
        const ctx = await fetchFullTripContext(trip);
        return [trip.id, ctx];
      })
    );

    setTripContext(Object.fromEntries(entries));
  };

  const handleRefreshDetailsContext = async (targetTrip) => {
    if (!targetTrip) return;
    setIsRefreshingContext(true);
    try {
      const updatedCtx = await fetchFullTripContext(targetTrip);
      setTripContext((prev) => ({
        ...prev,
        [targetTrip.id]: updatedCtx
      }));
      setSuccessMessage(`Live data for ${targetTrip.destination} updated!`);
    } catch {
      setError('Unable to refresh live data.');
    } finally {
      setIsRefreshingContext(false);
    }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Are you sure you want to delete this saved trip?')) {
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await deleteTrip(tripId);
      setViewingTrip(null);
      setEditingTrip(null);
      setSuccessMessage('Trip deleted successfully.');
      await loadTrips();
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to delete trip.');
    } finally {
      setIsSaving(false);
    }
  };

  const loadTrips = async () => {
    setIsLoading(true);
    setError('');

    try {
      const savedTrips = await getTrips();
      setTrips(savedTrips);
      await loadTripContext(savedTrips);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to load trips.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const resetPlanner = () => {
    setCitySearch('');
    setDates({
      startDate: getFutureDateString(3),
      endDate: getFutureDateString(7)
    });
    setDestinationData(null);
    setIsLoadingNearby(false);
    setNearbyActiveTab('ALL');
    setNearbyError('');
    setPlaceCategoryFilter('ALL');
    setPlacesPageSize(12);
    setPlannerStep('search');
    setSelectedOptions({
      hotels: [],
      restaurants: [],
      transport: []
    });
    setSelectedPlaces([]);
    setTravelOptions(null);
  };

  const executeSearch = async (searchTerm) => {
    if (!searchTerm || !searchTerm.trim()) return;
    setError('');
    setIsSaving(true);
    setIsLoadingNearby(false);
    setNearbyError('');
    setPlaceCategoryFilter('ALL');
    setPlacesPageSize(12);
    setSelectedPlaces([]);
    setTravelOptions(null);
    setSelectedOptions({
      hotels: [],
      restaurants: [],
      transport: []
    });

    try {
      const data = await getDestinationPlaces(searchTerm.trim());
      setDestinationData(data);
      setPlannerStep('places');
    } catch (apiError) {
      setDestinationData(null);
      setError(
        apiError.response?.data?.message ||
          'Unable to load destination places right now. Please try another city.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    executeSearch(citySearch);
  };

  const handleQuickDestination = (cityName) => {
    setCitySearch(cityName);
    executeSearch(cityName);
  };

  const handleContinueToNearby = async () => {
    if (selectedPlaces.length === 0) return;
    setNearbyError('');
    setIsLoadingNearby(true);
    setPlannerStep('nearby');

    try {
      const options = await getTravelOptionsNearPlaces({
        city: destinationData.city,
        places: selectedPlaces
      });
      setTravelOptions(options);
    } catch (apiError) {
      setNearbyError(
        apiError.response?.data?.message ||
          'Unable to load nearby travel options right now. Please click Retry.'
      );
    } finally {
      setIsLoadingNearby(false);
    }
  };

  const handleOptionToggle = (category, option) => {
    const targetCat = category || option.category || 'hotels';
    setSelectedOptions((currentOptions) => ({
      ...currentOptions,
      [targetCat]: toggleItem(currentOptions[targetCat] || [], option)
    }));
  };

  const handleDateChange = (event) => {
    const { name, value } = event.target;
    setDates((currentDates) => ({
      ...currentDates,
      [name]: value
    }));
  };

  const applyDatePreset = (presetType) => {
    if (presetType === 'weekend') {
      const weekend = getWeekendDates();
      setDates(weekend);
    } else if (presetType === '3days') {
      setDates({
        startDate: getFutureDateString(1),
        endDate: getFutureDateString(3)
      });
    } else if (presetType === '5days') {
      setDates({
        startDate: getFutureDateString(1),
        endDate: getFutureDateString(5)
      });
    } else if (presetType === '1week') {
      setDates({
        startDate: getFutureDateString(1),
        endDate: getFutureDateString(7)
      });
    }
  };

  const handleCreateTrip = async () => {
    if (!dateValidationState.isValid) {
      setError(dateValidationState.message);
      return;
    }

    setError('');
    setIsSaving(true);

    try {
      await createTrip({
        destination: `${destinationData.city}, ${destinationData.country}`,
        startDate: dates.startDate,
        endDate: dates.endDate,
        sections: {
          placesToVisit: selectedPlaces,
          hotels: selectedOptions.hotels,
          restaurants: selectedOptions.restaurants,
          transport: selectedOptions.transport
        }
      });

      setSuccessMessage(
        `Trip to ${destinationData.city} created successfully with ${selectedPlaces.length} places and ${totalSelectedNearbyCount} nearby options!`
      );
      resetPlanner();
      await loadTrips();

      // Scroll to trips section
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to create trip.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTripDates = async (tripId, payload) => {
    setIsSaving(true);
    setError('');
    try {
      await updateTrip(tripId, payload);
      setEditingTrip(null);
      setSuccessMessage('Trip dates updated successfully!');
      await loadTrips();
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to update trip dates.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (tripId) => {
    if (!window.confirm('Are you sure you want to delete this trip?')) return;
    setError('');

    try {
      await deleteTrip(tripId);
      setSuccessMessage('Trip deleted successfully.');
      await loadTrips();
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to delete trip.');
    }
  };

  const stepsList = ['Search', 'Places', 'Nearby', 'Dates', 'Review'];
  const stepKeys = ['search', 'places', 'nearby', 'dates', 'review'];
  const currentStepIndex = stepKeys.indexOf(plannerStep);

  return (
    <section className="dashboard-content-page">
      <div className="dashboard-page-header">
        <div>
          <span>My Trips</span>
          <h1>Build trips from real destination places and nearby options.</h1>
        </div>
      </div>

      {successMessage && (
        <div className="alert alert-success d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center">
            <FaCheckCircle className="me-2 fs-5" />
            <span>{successMessage}</span>
          </div>
          <button
            className="btn-close"
            onClick={() => setSuccessMessage('')}
            type="button"
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center">
            <FaInfoCircle className="me-2 fs-5" />
            <span>{error}</span>
          </div>
          <button
            className="btn-close"
            onClick={() => setError('')}
            type="button"
          />
        </div>
      )}

      {/* TRIP PLANNER INTERACTIVE WIZARD */}
      <section className="dashboard-info-card trip-flow-panel">
        <div className="trip-flow-steps">
          {stepsList.map((stepLabel, index) => {
            const isActive = currentStepIndex === index;
            const isPassed = currentStepIndex > index;

            return (
              <span
                className={`${isActive ? 'active' : ''} ${isPassed ? 'passed' : ''}`}
                key={stepLabel}
                onClick={() => {
                  // Allow jumping to previously unlocked steps
                  if (isPassed) {
                    setPlannerStep(stepKeys[index]);
                  }
                }}
                style={{ cursor: isPassed ? 'pointer' : 'default' }}
              >
                <span className="step-num">{index + 1}</span> {stepLabel}
              </span>
            );
          })}
        </div>

        {/* STEP 1: SEARCH */}
        {plannerStep === 'search' && (
          <div className="planner-search-step">
            <form className="trip-destination-search" onSubmit={handleSearchSubmit}>
              <FaSearch />
              <input
                onChange={(event) => setCitySearch(event.target.value)}
                placeholder="Search destination, e.g. Delhi, Bhubaneswar, Tokyo..."
                required
                type="search"
                value={citySearch}
              />
              <button className="btn btn-primary" disabled={isSaving} type="submit">
                {isSaving ? 'Searching...' : 'Explore Destination'}
              </button>
            </form>

            <div className="quick-destination-pills mt-3">
              <span className="text-muted small me-2">Popular:</span>
              {quickDestinations.map((city) => (
                <button
                  className="btn btn-sm btn-outline-secondary quick-city-pill"
                  key={city}
                  onClick={() => handleQuickDestination(city)}
                  type="button"
                >
                  <FaCity className="me-1" /> {city}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: PLACES */}
        {plannerStep === 'places' && destinationData && (
          <div className="places-step-container">
            {/* COMPACT DESTINATION HEADER */}
            <div className="places-compact-header">
              <div className="places-header-info">
                <div className="places-header-top-tag">
                  <FaMapMarkerAlt className="me-1" /> Step 2: Choose Places to Visit
                </div>
                <div className="places-title-line">
                  <h2>
                    {destinationData.city}, {destinationData.country}
                  </h2>
                  <span className="places-count-pill">
                    {destinationData.places?.length || 0} places available
                  </span>
                </div>
                <p className="places-source-note">
                  Source: {destinationData.source || 'OpenStreetMap & Wikipedia Live Data'} • Showing{' '}
                  {Math.min(visiblePlaces.length, filteredPlaces.length)} of{' '}
                  {filteredPlaces.length} places in this category
                </p>
              </div>

              <div className="places-header-actions">
                <button
                  className="btn btn-outline-secondary btn-sm places-nav-btn"
                  onClick={() => setPlannerStep('search')}
                  type="button"
                >
                  <FaArrowLeft className="me-1" /> Change City
                </button>
                <button
                  className="btn btn-primary btn-sm places-nav-btn"
                  disabled={selectedPlaces.length === 0 || isSaving}
                  onClick={handleContinueToNearby}
                  type="button"
                >
                  Continue to Nearby ({selectedPlaces.length}) <FaChevronRight className="ms-1" />
                </button>
              </div>
            </div>

            {/* MODERN CATEGORY FILTERS WITH ICONS */}
            <div className="places-category-nav">
              {placeCategories.map((cat) => {
                const count = categoryCounts[cat.key] || 0;
                const isActive = placeCategoryFilter === cat.key;
                const IconComponent = cat.icon || FaCompass;
                if (cat.key !== 'ALL' && count === 0) return null;

                return (
                  <button
                    className={`places-category-chip ${isActive ? 'active' : ''}`}
                    key={cat.key}
                    onClick={() => {
                      setPlaceCategoryFilter(cat.key);
                      setPlacesPageSize(9);
                    }}
                    type="button"
                  >
                    <IconComponent className="category-chip-icon" />
                    <span>{cat.label}</span>
                    <span className="category-count-badge">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* 3-COLUMN PLACE CARDS GRID */}
            {filteredPlaces.length === 0 ? (
              <div className="dashboard-empty-state">
                <FaInfoCircle className="fs-3 text-muted mb-2" />
                <p className="mb-0">No places found in this category for {destinationData.city}.</p>
              </div>
            ) : (
              <>
                <div className="places-3col-grid">
                  {visiblePlaces.map((place) => (
                    <PlaceCard
                      isPicked={isSelected(selectedPlaces, place)}
                      key={place.sourceId || place.placeId || place.name}
                      onToggle={(selectedPlace) =>
                        setSelectedPlaces((currentPlaces) =>
                          toggleItem(currentPlaces, selectedPlace)
                        )
                      }
                      place={place}
                    />
                  ))}
                </div>

                {filteredPlaces.length > placesPageSize && (
                  <div className="places-pagination-wrap">
                    <button
                      className="btn btn-outline-primary btn-load-more"
                      onClick={() => setPlacesPageSize((prev) => prev + 9)}
                      type="button"
                    >
                      <FaPlus className="me-1" /> Load More Places (
                      {filteredPlaces.length - placesPageSize} remaining)
                    </button>
                  </div>
                )}
              </>
            )}

            {/* STICKY BOTTOM SELECTION BAR */}
            <div className={`places-sticky-bar ${selectedPlaces.length > 0 ? 'has-selections' : ''}`}>
              <div className="places-sticky-content">
                <div className="places-sticky-left">
                  <div className="places-sticky-count-pill">
                    <FaCheckCircle className="me-2 text-primary" />
                    <span>
                      <strong>{selectedPlaces.length}</strong> {selectedPlaces.length === 1 ? 'place' : 'places'} selected
                    </span>
                  </div>

                  {selectedPlaces.length > 0 ? (
                    <div className="places-sticky-chips d-none d-md-flex">
                      {selectedPlaces.slice(0, 3).map((p) => (
                        <span className="places-sticky-mini-tag" key={p.sourceId || p.placeId || p.name}>
                          {p.name}
                        </span>
                      ))}
                      {selectedPlaces.length > 3 && (
                        <span className="places-sticky-more-tag">
                          +{selectedPlaces.length - 3} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="places-sticky-hint d-none d-sm-inline">
                      Select one or more places to continue your trip planning
                    </span>
                  )}
                </div>

                <div className="places-sticky-right">
                  {selectedPlaces.length > 0 && (
                    <button
                      className="btn btn-sm btn-link text-muted places-clear-btn"
                      onClick={() => setSelectedPlaces([])}
                      type="button"
                    >
                      Clear all
                    </button>
                  )}
                  <button
                    className="btn btn-primary places-continue-sticky-btn"
                    disabled={selectedPlaces.length === 0 || isSaving}
                    onClick={handleContinueToNearby}
                    type="button"
                  >
                    <span>Continue to Nearby ({selectedPlaces.length})</span>
                    <FaChevronRight className="ms-2" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: NEARBY OPTIONS */}
        {plannerStep === 'nearby' && destinationData && (
          <div className="nearby-step-container">
            {/* COMPACT NEARBY HEADER */}
            <div className="places-compact-header">
              <div className="places-header-info">
                <div className="places-header-top-tag">
                  <FaSearchLocation className="me-1" /> Step 3: Nearby Options
                </div>
                <div className="places-title-line">
                  <h2>
                    Nearby in {destinationData.city}
                  </h2>
                  <span className="places-count-pill">
                    {totalNearbyCount} options found
                  </span>
                </div>
                <p className="places-source-note">
                  {travelOptions?.source
                    ? `Live data from ${travelOptions.source} relative to your ${selectedPlaces.length} selected places.`
                    : 'Discovering hotels, restaurants, and transit spots nearby...'}
                </p>
                <div className="nearby-focal-places mt-2 d-flex flex-wrap align-items-center gap-1">
                  <span className="text-muted small fw-bold me-1">Focal Places:</span>
                  {selectedPlaces.map((p) => (
                    <span className="badge bg-light text-dark border me-1" key={p.sourceId || p.placeId || p.name}>
                      <FaMapMarkerAlt className="text-primary me-1" />
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="places-header-actions">
                <button
                  className="btn btn-outline-secondary btn-sm places-nav-btn"
                  onClick={() => setPlannerStep('places')}
                  type="button"
                >
                  <FaArrowLeft className="me-1" /> Back to Places
                </button>
                <button
                  className="btn btn-primary btn-sm places-nav-btn"
                  disabled={isLoadingNearby || !travelOptions}
                  onClick={() => setPlannerStep('dates')}
                  type="button"
                >
                  Continue to Dates <FaChevronRight className="ms-1" />
                </button>
              </div>
            </div>

            {/* SELECTION SUMMARY RIBBON */}
            <div className="nearby-selection-ribbon">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="fw-bold text-dark me-2">Selected Options:</span>
                <span className={`badge ${selectedOptions.hotels.length > 0 ? 'bg-primary' : 'bg-light text-dark border'}`}>
                  🏨 {selectedOptions.hotels.length} Hotels
                </span>
                <span className={`badge ${selectedOptions.restaurants.length > 0 ? 'bg-primary' : 'bg-light text-dark border'}`}>
                  🍽️ {selectedOptions.restaurants.length} Restaurants
                </span>
                <span className={`badge ${selectedOptions.transport.length > 0 ? 'bg-primary' : 'bg-light text-dark border'}`}>
                  🚆 {selectedOptions.transport.length} Transport
                </span>
              </div>
              <small className="text-muted">
                {totalSelectedNearbyCount === 0
                  ? 'Click cards or select buttons to add accommodation, dining, and transit.'
                  : `${totalSelectedNearbyCount} total options added to your trip.`}
              </small>
            </div>

            {nearbyError && (
              <div className="alert alert-danger d-flex justify-content-between align-items-center mb-3">
                <div>{nearbyError}</div>
                <button
                  className="btn btn-primary btn-sm ms-3"
                  disabled={isLoadingNearby}
                  onClick={handleContinueToNearby}
                  type="button"
                >
                  <FaRedo className="me-1" /> Retry
                </button>
              </div>
            )}

            {isLoadingNearby && (
              <div className="dashboard-empty-state">
                <div className="spinner-border text-primary mb-3" role="status" />
                <h3 className="h5 text-dark">Fetching live OpenStreetMap nearby data...</h3>
                <p className="text-muted">
                  Searching hotels, food spots, and transit hubs near{' '}
                  {selectedPlaces.map((p) => p.name).join(', ')}...
                </p>
              </div>
            )}

            {!isLoadingNearby && travelOptions && (
              <>
                <div className="nearby-category-tabs">
                  {nearbyTabs.map((tab) => {
                    const Icon = tab.icon;
                    const count =
                      tab.key === 'ALL'
                        ? totalNearbyCount
                        : travelOptions[tab.key]?.length || 0;
                    const selectedCount =
                      tab.key === 'ALL'
                        ? totalSelectedNearbyCount
                        : selectedOptions[tab.key]?.length || 0;

                    return (
                      <button
                        className={`nearby-tab-btn ${nearbyActiveTab === tab.key ? 'active' : ''}`}
                        key={tab.key}
                        onClick={() => {
                          setNearbyActiveTab(tab.key);
                          setNearbyPageSize(9);
                        }}
                        type="button"
                      >
                        <Icon className="me-1" /> {tab.label}
                        <span className="tab-count-pill">{count}</span>
                        {selectedCount > 0 && (
                          <span className="tab-selected-pill">{selectedCount}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {displayedNearbyOptions.length === 0 ? (
                  <div className="dashboard-empty-state">
                    No options found in this category from OpenStreetMap.
                  </div>
                ) : (
                  <>
                    <div className="nearby-card-grid">
                      {visibleNearbyOptions.map((option) => (
                        <NearbyOptionCard
                          isPicked={isSelected(
                            selectedOptions[option.category] || [],
                            option
                          )}
                          key={option.sourceId || option.name}
                          onToggle={handleOptionToggle}
                          option={option}
                        />
                      ))}
                    </div>

                    {displayedNearbyOptions.length > nearbyPageSize && (
                      <div className="places-pagination-wrap">
                        <button
                          className="btn btn-outline-primary btn-load-more"
                          onClick={() => setNearbyPageSize((prev) => prev + 9)}
                          type="button"
                        >
                          <FaPlus className="me-1" /> Load More Options (
                          {displayedNearbyOptions.length - nearbyPageSize} remaining)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* STEP 4: DATES */}
        {plannerStep === 'dates' && destinationData && (
          <div className="planner-dates-step">
            {/* COMPACT DESTINATION & DATES HEADER */}
            <div className="places-compact-header">
              <div className="places-header-info">
                <div className="places-header-top-tag">
                  <FaRegCalendarAlt className="me-1" /> Step 4: Select Trip Dates
                </div>
                <div className="places-title-line">
                  <h2>
                    When are you visiting {destinationData.city}?
                  </h2>
                  {calculateDurationDays(dates.startDate, dates.endDate) && (
                    <span className="places-count-pill">
                      {calculateDurationDays(dates.startDate, dates.endDate)}
                    </span>
                  )}
                </div>
                <p className="places-source-note">
                  Set departure and return dates. All selected places, hotels, dining, and transit are preserved.
                </p>
              </div>

              <div className="places-header-actions">
                <button
                  className="btn btn-outline-secondary btn-sm places-nav-btn"
                  onClick={() => setPlannerStep('nearby')}
                  type="button"
                >
                  <FaArrowLeft className="me-1" /> Back to Nearby
                </button>
                <button
                  className="btn btn-primary btn-sm places-nav-btn"
                  disabled={!dateValidationState.isValid}
                  onClick={() => setPlannerStep('review')}
                  type="button"
                >
                  Continue to Review <FaChevronRight className="ms-1" />
                </button>
              </div>
            </div>

            {/* DATE SELECTION FORM */}
            <div className="trip-date-form-panel">
              <div className="date-presets-row mb-4">
                <span className="fw-bold text-muted me-2">Quick Presets:</span>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => applyDatePreset('3days')}
                  type="button"
                >
                  3 Days
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => applyDatePreset('5days')}
                  type="button"
                >
                  5 Days
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => applyDatePreset('1week')}
                  type="button"
                >
                  1 Week
                </button>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => applyDatePreset('weekend')}
                  type="button"
                >
                  This Weekend
                </button>
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-bold text-dark" htmlFor="trip-start-date">
                    <FaRegCalendarAlt className="me-2 text-primary" />
                    Start Date (Departure)
                  </label>
                  <input
                    className="form-control form-control-lg"
                    id="trip-start-date"
                    min={getTodayString()}
                    name="startDate"
                    onChange={handleDateChange}
                    required
                    type="date"
                    value={dates.startDate}
                  />
                  <small className="text-muted d-block mt-1">Cannot be in the past.</small>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label fw-bold text-dark" htmlFor="trip-end-date">
                    <FaCalendarAlt className="me-2 text-primary" />
                    End Date (Return)
                  </label>
                  <input
                    className="form-control form-control-lg"
                    id="trip-end-date"
                    min={dates.startDate || getTodayString()}
                    name="endDate"
                    onChange={handleDateChange}
                    required
                    type="date"
                    value={dates.endDate}
                  />
                  <small className="text-muted d-block mt-1">Must be on or after start date.</small>
                </div>
              </div>

              {!dateValidationState.isValid && (
                <div className="alert alert-warning mt-3 mb-0">
                  <FaInfoCircle className="me-2" />
                  {dateValidationState.message}
                </div>
              )}

              {dateValidationState.isValid && (
                <div className="trip-duration-summary-box mt-4">
                  <FaClock className="text-primary fs-4" />
                  <div>
                    <strong>{calculateDurationDays(dates.startDate, dates.endDate)}</strong>
                    <p className="mb-0 text-muted">
                      From {formatDate(dates.startDate)} to {formatDate(dates.endDate)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* COMPACT TRIP SELECTIONS SUMMARY */}
            <div className="trip-summary-preview-card mt-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h6 fw-bold mb-0 text-dark">
                  <FaMapMarkedAlt className="text-primary me-2" />
                  Trip Itinerary Summary Preview
                </h3>
                <span className="badge bg-light text-muted border">
                  {destinationData.city}, {destinationData.country}
                </span>
              </div>

              <div className="row g-3">
                {/* Selected Places */}
                <div className="col-12 col-md-6 col-lg-3">
                  <div className="summary-section-box">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="summary-box-title">
                        <FaMapMarkerAlt className="me-1 text-primary" /> Places ({selectedPlaces.length})
                      </span>
                      <button
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        onClick={() => setPlannerStep('places')}
                        type="button"
                      >
                        Edit
                      </button>
                    </div>
                    {selectedPlaces.length === 0 ? (
                      <span className="text-muted small">No places selected</span>
                    ) : (
                      <div className="summary-chip-list">
                        {selectedPlaces.map((p) => (
                          <span className="summary-mini-pill" key={p.sourceId || p.placeId || p.name}>
                            {p.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Hotels */}
                <div className="col-12 col-md-6 col-lg-3">
                  <div className="summary-section-box">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="summary-box-title">
                        <FaHotel className="me-1 text-primary" /> Hotels ({selectedOptions.hotels.length})
                      </span>
                      <button
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        onClick={() => {
                          setNearbyActiveTab('hotels');
                          setPlannerStep('nearby');
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                    </div>
                    {selectedOptions.hotels.length === 0 ? (
                      <span className="text-muted small">None selected (optional)</span>
                    ) : (
                      <div className="summary-chip-list">
                        {selectedOptions.hotels.map((h) => (
                          <span className="summary-mini-pill" key={h.sourceId || h.name}>
                            {h.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Restaurants */}
                <div className="col-12 col-md-6 col-lg-3">
                  <div className="summary-section-box">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="summary-box-title">
                        <FaUtensils className="me-1 text-primary" /> Dining ({selectedOptions.restaurants.length})
                      </span>
                      <button
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        onClick={() => {
                          setNearbyActiveTab('restaurants');
                          setPlannerStep('nearby');
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                    </div>
                    {selectedOptions.restaurants.length === 0 ? (
                      <span className="text-muted small">None selected (optional)</span>
                    ) : (
                      <div className="summary-chip-list">
                        {selectedOptions.restaurants.map((r) => (
                          <span className="summary-mini-pill" key={r.sourceId || r.name}>
                            {r.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Transport */}
                <div className="col-12 col-md-6 col-lg-3">
                  <div className="summary-section-box">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="summary-box-title">
                        <FaCarSide className="me-1 text-primary" /> Transport ({selectedOptions.transport.length})
                      </span>
                      <button
                        className="btn btn-link btn-sm p-0 text-decoration-none"
                        onClick={() => {
                          setNearbyActiveTab('transport');
                          setPlannerStep('nearby');
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                    </div>
                    {selectedOptions.transport.length === 0 ? (
                      <span className="text-muted small">None selected (optional)</span>
                    ) : (
                      <div className="summary-chip-list">
                        {selectedOptions.transport.map((t) => (
                          <span className="summary-mini-pill" key={t.sourceId || t.name}>
                            {t.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM CONTINUE ACTION */}
            <div className="d-flex justify-content-end mt-4">
              <button
                className="btn btn-primary btn-lg px-4 shadow-sm"
                disabled={!dateValidationState.isValid}
                onClick={() => setPlannerStep('review')}
                type="button"
              >
                <span>Continue to Review</span>
                <FaChevronRight className="ms-2" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: REVIEW */}
        {plannerStep === 'review' && destinationData && (
          <div className="planner-review-step">
            {/* COMPACT REVIEW HEADER */}
            <div className="places-compact-header">
              <div className="places-header-info">
                <div className="places-header-top-tag">
                  <FaCheckCircle className="me-1" /> Step 5: Review & Save Trip
                </div>
                <div className="places-title-line">
                  <h2>
                    Trip to {destinationData.city}, {destinationData.country}
                  </h2>
                  <span className="places-count-pill">
                    {calculateDurationDays(dates.startDate, dates.endDate)}
                  </span>
                </div>
                <p className="places-source-note">
                  {formatDate(dates.startDate)} to {formatDate(dates.endDate)} • {selectedPlaces.length} places, {selectedOptions.hotels.length} hotels, {selectedOptions.restaurants.length} dining, {selectedOptions.transport.length} transit options
                </p>
              </div>

              <div className="places-header-actions">
                <button
                  className="btn btn-outline-secondary btn-sm places-nav-btn"
                  onClick={() => setPlannerStep('dates')}
                  type="button"
                >
                  <FaArrowLeft className="me-1" /> Edit Dates
                </button>
                <button
                  className="btn btn-success btn-sm places-nav-btn"
                  disabled={isSaving}
                  onClick={handleCreateTrip}
                  type="button"
                >
                  {isSaving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaCheck className="me-1" /> Create Trip
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* LIVE WEATHER & SAFETY SUMMARY IF AVAILABLE */}
            {destinationContext && (
              <div className="review-context-strip">
                {destinationContext.weather && (
                  <div className="context-strip-item">
                    <FaCloudSun className="text-primary fs-4" />
                    <div>
                      <strong>
                        {destinationContext.weather.temperature !== undefined
                          ? `${Math.round(destinationContext.weather.temperature)}°C`
                          : 'Live Weather'}
                      </strong>
                      <span className="text-muted small d-block">
                        {destinationContext.weather.description || destinationContext.weather.condition || 'Clear & Pleasant'}
                      </span>
                    </div>
                  </div>
                )}

                {destinationContext.risk && (
                  <div className="context-strip-item">
                    <FaShieldAlt
                      className={`fs-4 ${
                        destinationContext.risk.overallRiskLevel === 'Low'
                          ? 'text-success'
                          : destinationContext.risk.overallRiskLevel === 'Moderate'
                          ? 'text-warning'
                          : 'text-danger'
                      }`}
                    />
                    <div>
                      <strong>
                        {destinationContext.risk.overallRiskLevel || 'Safe'} Safety Posture
                      </strong>
                      <span className="text-muted small d-block">
                        Risk Score: {destinationContext.risk.overallRiskScore || 15}/100 • {destinationContext.risk.safetyIndex || 'Favorable'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* FOUR SECTION REVIEW GRID */}
            <div className="review-itinerary-grid mt-3">
              {/* PLACES */}
              <div className="review-section-card">
                <div className="review-section-header">
                  <FaMapMarkedAlt className="text-primary" />
                  <h3>Places to Visit ({selectedPlaces.length})</h3>
                  <button
                    className="btn btn-sm btn-link text-decoration-none"
                    onClick={() => setPlannerStep('places')}
                    type="button"
                  >
                    <FaEdit className="me-1" /> Edit
                  </button>
                </div>
                {selectedPlaces.length === 0 ? (
                  <p className="text-muted small mb-0 py-2">No places selected.</p>
                ) : (
                  <div className="review-items-list">
                    {selectedPlaces.map((place) => (
                      <div className="review-item-row" key={place.sourceId || place.placeId || place.name}>
                        <div>
                          <strong>{place.name}</strong>
                          <small>{place.category || place.type || 'Landmark'}</small>
                        </div>
                        <button
                          className="btn btn-sm text-danger p-0"
                          onClick={() => setSelectedPlaces((prev) => toggleItem(prev, place))}
                          title="Remove place"
                          type="button"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* HOTELS */}
              <div className="review-section-card">
                <div className="review-section-header">
                  <FaHotel className="text-primary" />
                  <h3>Hotels & Accommodation ({selectedOptions.hotels.length})</h3>
                  <button
                    className="btn btn-sm btn-link text-decoration-none"
                    onClick={() => {
                      setNearbyActiveTab('hotels');
                      setPlannerStep('nearby');
                    }}
                    type="button"
                  >
                    <FaEdit className="me-1" /> Edit
                  </button>
                </div>
                {selectedOptions.hotels.length === 0 ? (
                  <p className="text-muted small mb-0 py-2">No hotels selected (optional).</p>
                ) : (
                  <div className="review-items-list">
                    {selectedOptions.hotels.map((hotel) => (
                      <div className="review-item-row" key={hotel.sourceId || hotel.name}>
                        <div>
                          <strong>{hotel.name}</strong>
                          <small>
                            {hotel.subCategory || hotel.type || 'Hotel'} {hotel.distanceText ? `(${hotel.distanceText})` : ''}
                          </small>
                        </div>
                        <button
                          className="btn btn-sm text-danger p-0"
                          onClick={() => handleOptionToggle('hotels', hotel)}
                          title="Remove hotel"
                          type="button"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* RESTAURANTS */}
              <div className="review-section-card">
                <div className="review-section-header">
                  <FaUtensils className="text-primary" />
                  <h3>Restaurants & Food ({selectedOptions.restaurants.length})</h3>
                  <button
                    className="btn btn-sm btn-link text-decoration-none"
                    onClick={() => {
                      setNearbyActiveTab('restaurants');
                      setPlannerStep('nearby');
                    }}
                    type="button"
                  >
                    <FaEdit className="me-1" /> Edit
                  </button>
                </div>
                {selectedOptions.restaurants.length === 0 ? (
                  <p className="text-muted small mb-0 py-2">No dining spots selected (optional).</p>
                ) : (
                  <div className="review-items-list">
                    {selectedOptions.restaurants.map((rest) => (
                      <div className="review-item-row" key={rest.sourceId || rest.name}>
                        <div>
                          <strong>{rest.name}</strong>
                          <small>
                            {rest.cuisine || rest.subCategory || 'Dining'} {rest.distanceText ? `(${rest.distanceText})` : ''}
                          </small>
                        </div>
                        <button
                          className="btn btn-sm text-danger p-0"
                          onClick={() => handleOptionToggle('restaurants', rest)}
                          title="Remove restaurant"
                          type="button"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* TRANSPORT */}
              <div className="review-section-card">
                <div className="review-section-header">
                  <FaCarSide className="text-primary" />
                  <h3>Transport & Transit ({selectedOptions.transport.length})</h3>
                  <button
                    className="btn btn-sm btn-link text-decoration-none"
                    onClick={() => {
                      setNearbyActiveTab('transport');
                      setPlannerStep('nearby');
                    }}
                    type="button"
                  >
                    <FaEdit className="me-1" /> Edit
                  </button>
                </div>
                {selectedOptions.transport.length === 0 ? (
                  <p className="text-muted small mb-0 py-2">No transport options selected (optional).</p>
                ) : (
                  <div className="review-items-list">
                    {selectedOptions.transport.map((trans) => (
                      <div className="review-item-row" key={trans.sourceId || trans.name}>
                        <div>
                          <strong>{trans.name}</strong>
                          <small>
                            {trans.subCategory || trans.type || 'Transit'} {trans.distanceText ? `(${trans.distanceText})` : ''}
                          </small>
                        </div>
                        <button
                          className="btn btn-sm text-danger p-0"
                          onClick={() => handleOptionToggle('transport', trans)}
                          title="Remove transport"
                          type="button"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* BOTTOM CREATE ACTION */}
            <div className="text-center mt-4">
              <button
                className="btn btn-success btn-lg px-5 py-3 shadow"
                disabled={isSaving}
                onClick={handleCreateTrip}
                type="button"
              >
                {isSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Saving Trip to MongoDB...
                  </>
                ) : (
                  <>
                    <FaCheck className="me-2" /> Save & Create Trip
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SAVED TRIPS LIST BOARD */}
      <div className="d-flex justify-content-between align-items-center mb-3 mt-5">
        <div>
          <h2>Your Saved Trips</h2>
          <p className="text-muted mb-0">Manage, view details, and monitor live risk for your itineraries.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="dashboard-empty-state">Loading your travel planner...</div>
      ) : trips.length === 0 ? (
        <div className="dashboard-empty-state">
          No trips saved yet. Search a destination above to create your first trip.
        </div>
      ) : (
        <div className="trip-status-board">
          {Object.entries(groupedTrips).map(([status, statusTrips]) => (
            <section className="trip-status-column" key={status}>
              <div className="trip-status-heading">
                <h2>{status}</h2>
                <span>{statusTrips.length}</span>
              </div>
              {statusTrips.length === 0 ? (
                <div className="dashboard-empty-state compact-empty-state">
                  No {status.toLowerCase()} trips.
                </div>
              ) : (
                <div className="trip-timeline">
                  {statusTrips.map((trip) => (
                    <TripCard
                      context={tripContext[trip.id]}
                      key={trip.id}
                      onDelete={handleDelete}
                      onEdit={(targetTrip) => setEditingTrip(targetTrip)}
                      onOpenDetails={(targetTrip) => setViewingTrip(targetTrip)}
                      trip={trip}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {/* DETAILS MODAL */}
      {viewingTrip && (
        <TripDetailsModal
          context={tripContext[viewingTrip.id]}
          isRefreshing={isRefreshingContext}
          onClose={() => setViewingTrip(null)}
          onDelete={handleDeleteTrip}
          onEdit={(targetTrip) => {
            setViewingTrip(null);
            setEditingTrip(targetTrip);
          }}
          onRefreshContext={handleRefreshDetailsContext}
          trip={viewingTrip}
        />
      )}

      {/* EDIT MODAL */}
      {editingTrip && (
        <EditTripModal
          isSaving={isSaving}
          onClose={() => setEditingTrip(null)}
          onSave={handleUpdateTripDates}
          trip={editingTrip}
        />
      )}
    </section>
  );
};

export default MyTrips;
