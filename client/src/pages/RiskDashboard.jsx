import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import RiskBadge from '../components/RiskBadge';
import RiskTrendChart from '../components/RiskTrendChart';
import { getRiskDashboard } from '../services/destinationService';

const AlertList = ({ emptyText, items, renderItem, title }) => (
  <section className="border rounded-3 bg-white p-4 h-100">
    <h2 className="h5 fw-bold mb-3">{title}</h2>
    {items.length === 0 ? (
      <p className="text-secondary mb-0">{emptyText}</p>
    ) : (
      <div className="vstack gap-3">
        {items.map((item) => (
          <div className="alert-row border rounded-3 p-3" key={item._id}>
            {renderItem(item)}
          </div>
        ))}
      </div>
    )}
  </section>
);

const RiskDashboard = () => {
  const { id } = useParams();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadRiskDashboard = async () => {
      try {
        const result = await getRiskDashboard(id);
        setDashboard(result);
      } catch (apiError) {
        setError(
          apiError.response?.data?.message || 'Unable to load risk dashboard.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadRiskDashboard();
  }, [id]);

  const destination = dashboard?.destination;

  return (
    <main className="page-shell">
      <section className="container py-4 py-lg-5">
        <Link className="text-decoration-none" to={`/destinations/${id}`}>
          Back to destination
        </Link>

        {isLoading && (
          <div className="text-center py-5 text-secondary">
            Loading risk dashboard...
          </div>
        )}

        {error && <div className="alert alert-danger mt-4">{error}</div>}

        {dashboard && (
          <>
            <div className="risk-hero border rounded-3 bg-white p-4 my-4">
              <div className="row align-items-center g-4">
                <div className="col-lg-8">
                  <p className="text-uppercase text-primary fw-semibold mb-2">
                    Risk Dashboard
                  </p>
                  <h1 className="h2 fw-bold mb-1">{destination.name}</h1>
                  <p className="text-secondary mb-3">
                    {destination.country} · {destination.region}
                  </p>
                  <p className="mb-0">{destination.travelAdvice}</p>
                </div>
                <div className="col-lg-4">
                  <div className="score-display text-lg-end">
                    {destination.overallRiskScore}
                    <span>/100</span>
                  </div>
                  <div className="text-lg-end mt-2">
                    <RiskBadge level={destination.riskLevel} />
                  </div>
                </div>
              </div>
            </div>

            <div className="row g-4">
              <div className="col-lg-6">
                <AlertList
                  emptyText="No weather alerts available."
                  items={dashboard.weatherAlerts}
                  title="Weather Alerts"
                  renderItem={(alert) => (
                    <>
                      <div className="d-flex justify-content-between gap-3 mb-2">
                        <strong>{alert.condition}</strong>
                        <RiskBadge level={alert.severity} />
                      </div>
                      <p className="mb-1">{alert.message}</p>
                      <small className="text-secondary">
                        Temperature: {alert.temperatureCelsius}°C
                      </small>
                    </>
                  )}
                />
              </div>
              <div className="col-lg-6">
                <AlertList
                  emptyText="No health advisories available."
                  items={dashboard.healthAlerts}
                  title="Health Advisories"
                  renderItem={(alert) => (
                    <>
                      <div className="d-flex justify-content-between gap-3 mb-2">
                        <strong>{alert.diseaseRisk}</strong>
                        <RiskBadge level={alert.severity} />
                      </div>
                      <p className="mb-0">{alert.recommendation}</p>
                    </>
                  )}
                />
              </div>
              <div className="col-lg-6">
                <AlertList
                  emptyText="No political alerts available."
                  items={dashboard.politicalAlerts}
                  title="Political Alerts"
                  renderItem={(alert) => (
                    <>
                      <div className="d-flex justify-content-between gap-3 mb-2">
                        <strong>{alert.advisoryType}</strong>
                        <RiskBadge level={alert.severity} />
                      </div>
                      <p className="mb-0">{alert.summary}</p>
                    </>
                  )}
                />
              </div>
              <div className="col-lg-6">
                <AlertList
                  emptyText="No risk alerts available."
                  items={dashboard.riskAlerts}
                  title="Risk Alerts"
                  renderItem={(alert) => (
                    <>
                      <div className="d-flex justify-content-between gap-3 mb-2">
                        <strong>{alert.title}</strong>
                        <RiskBadge level={alert.severity} />
                      </div>
                      <p className="text-secondary mb-1">{alert.category}</p>
                      <p className="mb-0">{alert.description}</p>
                    </>
                  )}
                />
              </div>
            </div>

            {/* RISK TREND SECTION */}
            <RiskTrendChart
              destinationName={destination.name || destination.city}
              country={destination.country}
              trend={dashboard.riskTrend}
              currentScore={destination.overallRiskScore}
            />
          </>
        )}
      </section>
    </main>
  );
};

export default RiskDashboard;
