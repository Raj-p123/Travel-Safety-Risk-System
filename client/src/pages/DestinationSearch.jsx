import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaClock, FaCloudSun, FaSync } from 'react-icons/fa';

import RiskBadge from '../components/RiskBadge';
import { searchDestinations } from '../services/destinationService';

const DestinationSearch = () => {
  const [search, setSearch] = useState('');
  const [destinations, setDestinations] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDestinations = async (query = '', isSilent = false) => {
    if (isSilent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError('');

    try {
      const results = await searchDestinations(query);
      setDestinations(results);
    } catch (apiError) {
      if (!isSilent) {
        setError(
          apiError.response?.data?.message ||
            'Unable to load destinations right now.'
        );
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDestinations();

    // Auto-refresh every 5 minutes (300,000 ms)
    const intervalId = setInterval(() => {
      loadDestinations('', true);
    }, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    loadDestinations(search);
  };

  return (
    <main className="page-shell">
      <section className="container py-4 py-lg-5">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
          <div>
            <p className="text-uppercase text-primary fw-semibold mb-2">
              Destination Directory
            </p>
            <h1 className="h2 fw-bold mb-1">Live Travel Risk Intelligence</h1>
            <p className="text-secondary mb-0">
              Real-time weather, temperature, and live safety risk scores (refreshes automatically every 5 mins).
            </p>
          </div>
          <div>
            <button
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
              disabled={isLoading || isRefreshing}
              onClick={() => loadDestinations(search, true)}
              type="button"
            >
              <FaSync className={isRefreshing ? 'fa-spin' : ''} /> {isRefreshing ? 'Updating...' : 'Refresh'}
            </button>
          </div>
        </div>

        <form className="search-bar mb-4" onSubmit={handleSubmit}>
          <div className="input-group input-group-lg">
            <input
              className="form-control"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by city, country, or region"
              type="search"
              value={search}
            />
            <button className="btn btn-primary" disabled={isLoading} type="submit">
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        {error && <div className="alert alert-danger">{error}</div>}

        {isLoading ? (
          <div className="text-center py-5 text-secondary">
            Loading destinations with real-time risk telemetry...
          </div>
        ) : (
          <div className="row g-3">
            {destinations.map((destination) => (
              <div className="col-md-6 col-xl-4" key={destination._id}>
                <article className="destination-card border rounded-3 bg-white p-4 h-100">
                  <div className="d-flex justify-content-between gap-3 mb-3">
                    <div>
                      <h2 className="h5 fw-bold mb-1">{destination.name}</h2>
                      <p className="text-secondary mb-0">
                        {destination.country} · {destination.region}
                      </p>
                    </div>
                    <RiskBadge level={destination.riskLevel} />
                  </div>

                  {/* Weather & Live Condition */}
                  <div className="d-flex align-items-center gap-2 mb-2 text-dark small fw-semibold">
                    <FaCloudSun className="text-warning fs-6" />
                    <span>{destination.weatherSummary || (destination.weatherCondition ? `${destination.weatherCondition}, ${destination.temperature}°C` : 'Live climate active')}</span>
                  </div>

                  <p className="text-secondary small mb-3">{destination.description}</p>

                  <div className="risk-meter mb-2">
                    <div
                      className="risk-meter-fill"
                      style={{ width: `${destination.overallRiskScore}%` }}
                    />
                  </div>

                  {/* Last updated timestamp */}
                  <div className="text-muted small mb-3 d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                    <FaClock className="text-secondary" />
                    <span>Last updated: {destination.lastUpdated ? new Date(destination.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}</span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">
                      Score {destination.overallRiskScore}/100
                    </span>
                    <Link
                      className="btn btn-outline-primary btn-sm"
                      to={`/destinations/${destination._id}`}
                    >
                      View details
                    </Link>
                  </div>
                </article>
              </div>
            ))}

            {destinations.length === 0 && (
              <div className="col-12">
                <div className="border rounded-3 bg-white p-4 text-center text-secondary">
                  No destinations matched your search.
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
};

export default DestinationSearch;
