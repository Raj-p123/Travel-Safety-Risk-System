import React, { useEffect, useMemo, useState } from 'react';
import {
  FaBookmark,
  FaCalendarPlus,
  FaCheck,
  FaCompass,
  FaExternalLinkAlt,
  FaFilter,
  FaLandmark,
  FaMapMarkerAlt,
  FaPlus,
  FaSearch,
  FaStar,
  FaTrashAlt
} from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';

import {
  getSavedPlaces,
  removeSavedPlace
} from '../services/savedPlaceService';

const SavedPlaces = () => {
  const [places, setPlaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [actionNotice, setActionNotice] = useState('');

  const navigate = useNavigate();

  const loadPlaces = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getSavedPlaces();
      setPlaces(data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load saved places.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlaces();
  }, []);

  const handleRemove = async (placeId, placeName) => {
    try {
      await removeSavedPlace(placeId);
      setPlaces((prev) => prev.filter((p) => p._id !== placeId));
      setActionNotice(`Removed "${placeName}" from your saved places.`);
      setTimeout(() => setActionNotice(''), 3000);
    } catch {
      setError('Unable to remove place. Please try again.');
    }
  };

  const handleAddToTrip = (place) => {
    navigate('/my-trips', {
      state: {
        addPlace: {
          id: place.placeId || place._id,
          name: place.name,
          category: place.category,
          subCategory: place.subCategory,
          description: place.description,
          address: place.location,
          location: place.location,
          city: place.city,
          country: place.country,
          imageUrl: place.imageUrl,
          rating: place.rating,
          latitude: place.latitude,
          longitude: place.longitude
        },
        destination: place.city
      }
    });
  };

  // Distinct cities and categories for filter pills
  const cities = useMemo(() => {
    const citySet = new Set();
    places.forEach((p) => {
      if (p.city) citySet.add(p.city);
    });
    return ['ALL', ...Array.from(citySet)];
  }, [places]);

  const categories = useMemo(() => {
    const catSet = new Set();
    places.forEach((p) => {
      if (p.category) catSet.add(p.category);
    });
    return ['ALL', ...Array.from(catSet)];
  }, [places]);

  // Filtered places
  const filteredPlaces = useMemo(() => {
    return places.filter((place) => {
      const matchesSearch =
        !searchQuery ||
        place.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCity =
        selectedCity === 'ALL' ||
        place.city?.toLowerCase() === selectedCity.toLowerCase();

      const matchesCategory =
        selectedCategory === 'ALL' ||
        place.category?.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCity && matchesCategory;
    });
  }, [places, searchQuery, selectedCity, selectedCategory]);

  return (
    <section className="dashboard-content-page saved-places-page">
      {/* PAGE HEADER */}
      <div className="dashboard-page-header">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <FaBookmark className="text-primary fs-5" />
            <span className="text-primary fw-bold text-uppercase small">
              Favorites & Bookmarks
            </span>
          </div>
          <h1>Saved Places & Attractions</h1>
          <p className="text-muted mb-0">
            Keep your favorite destinations, heritage monuments, and attractions organized and add them to your trips anytime.
          </p>
        </div>

        <Link className="btn btn-outline-primary d-inline-flex align-items-center gap-2" to="/search-destination">
          <FaCompass /> Explore More Places
        </Link>
      </div>

      {/* NOTICES & ALERTS */}
      {actionNotice && (
        <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3">
          <FaCheck className="text-success" />
          <span>{actionNotice}</span>
        </div>
      )}

      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {/* FILTER & SEARCH BAR */}
      <div className="dashboard-info-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0">
                <FaSearch className="text-muted" />
              </span>
              <input
                aria-label="Filter saved places"
                className="form-control border-start-0 ps-0"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter saved places by name, city, or description..."
                type="search"
                value={searchQuery}
              />
            </div>
          </div>

          <div className="col-md-6">
            <div className="d-flex flex-wrap align-items-center justify-content-md-end gap-2">
              <span className="small text-muted fw-bold">City:</span>
              <select
                aria-label="Filter by destination city"
                className="form-select form-select-sm w-auto"
                onChange={(e) => setSelectedCity(e.target.value)}
                value={selectedCity}
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Destinations' : c}
                  </option>
                ))}
              </select>

              <span className="small text-muted fw-bold ms-2">Category:</span>
              <select
                aria-label="Filter by category"
                className="form-select form-select-sm w-auto"
                onChange={(e) => setSelectedCategory(e.target.value)}
                value={selectedCategory}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Category Chips if multiple available */}
        {categories.length > 2 && (
          <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
            <span className="small text-muted align-self-center">Categories:</span>
            {categories.map((cat) => (
              <button
                className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-outline-secondary'}`}
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                type="button"
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* LOADING STATE */}
      {isLoading && (
        <div className="dashboard-info-card text-center py-5">
          <div className="spinner-border text-primary mb-3" role="status" />
          <h3 className="h6 fw-bold text-dark mb-1">Loading your saved places...</h3>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && places.length === 0 && (
        <div className="dashboard-info-card text-center py-5">
          <div className="mb-3">
            <FaBookmark className="text-muted display-4 opacity-50" />
          </div>
          <h3 className="h5 fw-bold text-dark mb-2">No Saved Places Yet</h3>
          <p className="text-muted small mb-4" style={{ maxWidth: '480px', margin: '0 auto' }}>
            Discover temples, historic sites, parks, and attractions in Destination Explorer and bookmark your favorites to access them here anytime.
          </p>
          <Link className="btn btn-primary" to="/search-destination">
            Explore Destinations & Places
          </Link>
        </div>
      )}

      {/* NO MATCHES FOR SEARCH FILTER */}
      {!isLoading && places.length > 0 && filteredPlaces.length === 0 && (
        <div className="dashboard-info-card text-center py-4">
          <p className="text-muted mb-2">No saved places matched your filter criteria.</p>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
              setSelectedCity('ALL');
            }}
            type="button"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* SAVED PLACES CARDS GRID */}
      {!isLoading && filteredPlaces.length > 0 && (
        <div className="row g-3">
          {filteredPlaces.map((place) => (
            <div className="col-md-6 col-lg-4" key={place._id}>
              <div className="card h-100 border rounded-3 shadow-sm overflow-hidden d-flex flex-column justify-content-between">
                {/* Place Image */}
                {place.imageUrl ? (
                  <img
                    alt={place.name}
                    src={place.imageUrl}
                    style={{ height: '150px', width: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="d-flex align-items-center justify-content-center bg-light text-muted"
                    style={{ height: '120px' }}
                  >
                    <FaLandmark className="fs-1 opacity-25" />
                  </div>
                )}

                {/* Card Body */}
                <div className="card-body p-3 d-flex flex-column justify-content-between">
                  <div>
                    {/* Header: Name & Rating */}
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <h3 className="h6 fw-bold text-dark mb-0">{place.name}</h3>
                      {place.rating && (
                        <span className="badge bg-warning text-dark d-flex align-items-center gap-1 small">
                          <FaStar className="small" /> {place.rating}
                        </span>
                      )}
                    </div>

                    {/* Destination City & Category */}
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle small">
                        {place.city}{place.country ? `, ${place.country}` : ''}
                      </span>
                      <span className="badge bg-light text-secondary border small">
                        {place.category || 'Attraction'}
                      </span>
                    </div>

                    {/* Description */}
                    {place.description && (
                      <p
                        className="small text-muted mb-2"
                        style={{
                          display: '-webkit-box',
                          WebKitLineClamp: 2,
                          WebKitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {place.description}
                      </p>
                    )}

                    {/* Address */}
                    {place.location && (
                      <p className="small text-secondary mb-2">
                        <FaMapMarkerAlt className="text-danger me-1" /> {place.location}
                      </p>
                    )}
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-3 border-top mt-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    {/* Map Link */}
                    {(place.latitude && place.longitude) ? (
                      <a
                        className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                        href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Map <FaExternalLinkAlt className="small" />
                      </a>
                    ) : (
                      <a
                        className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.city}`)}`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Map <FaExternalLinkAlt className="small" />
                      </a>
                    )}

                    <div className="d-flex align-items-center gap-2">
                      {/* Remove Button */}
                      <button
                        aria-label={`Remove ${place.name}`}
                        className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                        onClick={() => handleRemove(place._id, place.name)}
                        title="Remove from Saved Places"
                        type="button"
                      >
                        <FaTrashAlt />
                      </button>

                      {/* Add to Trip Button */}
                      <button
                        className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
                        onClick={() => handleAddToTrip(place)}
                        title="Add this place to My Trips"
                        type="button"
                      >
                        <FaCalendarPlus /> Add to Trip
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default SavedPlaces;
