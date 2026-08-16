import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import RiskBadge from '../components/RiskBadge';
import { getDestination } from '../services/destinationService';

const DestinationDetails = () => {
  const { id } = useParams();
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDestination = async () => {
      try {
        const result = await getDestination(id);
        setDestination(result);
      } catch (apiError) {
        setError(
          apiError.response?.data?.message || 'Unable to load destination details.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadDestination();
  }, [id]);

  return (
    <main className="page-shell">
      <section className="container py-4 py-lg-5">
        <Link className="text-decoration-none" to="/destinations">
          Back to search
        </Link>

        {isLoading && (
          <div className="text-center py-5 text-secondary">
            Loading destination...
          </div>
        )}

        {error && <div className="alert alert-danger mt-4">{error}</div>}

        {destination && (
          <div className="row g-4 mt-2">
            <div className="col-lg-8">
              <div className="border rounded-3 bg-white p-4">
                <div className="d-flex justify-content-between gap-3 mb-3">
                  <div>
                    <p className="text-uppercase text-primary fw-semibold mb-2">
                      Destination Details
                    </p>
                    <h1 className="h2 fw-bold mb-1">{destination.name}</h1>
                    <p className="text-secondary mb-0">
                      {destination.country} · {destination.region}
                    </p>
                  </div>
                  <RiskBadge level={destination.riskLevel} />
                </div>
                <p className="lead text-secondary">{destination.description}</p>
                <h2 className="h5 fw-bold mt-4">Travel Advice</h2>
                <p className="mb-0">{destination.travelAdvice}</p>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="border rounded-3 bg-white p-4">
                <h2 className="h5 fw-bold mb-3">Overall Risk Score</h2>
                <div className="score-display mb-3">
                  {destination.overallRiskScore}
                  <span>/100</span>
                </div>
                <div className="risk-meter mb-4">
                  <div
                    className="risk-meter-fill"
                    style={{ width: `${destination.overallRiskScore}%` }}
                  />
                </div>
                <Link
                  className="btn btn-primary w-100"
                  to={`/risk-dashboard/${destination._id}`}
                >
                  Open risk dashboard
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
};

export default DestinationDetails;
