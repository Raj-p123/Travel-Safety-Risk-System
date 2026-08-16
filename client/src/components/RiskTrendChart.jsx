import React, { useEffect, useMemo, useState } from 'react';
import {
  FaArrowDown,
  FaArrowUp,
  FaChartLine,
  FaCloudSun,
  FaExclamationTriangle,
  FaHeartbeat,
  FaInfoCircle,
  FaMinus,
  FaShieldAlt,
  FaSmog,
  FaUserShield
} from 'react-icons/fa';

import { getRiskHistory } from '../services/destinationService';

const CATEGORIES = [
  { key: 'overall', label: 'Overall Safety', icon: FaShieldAlt, color: '#0d6efd' },
  { key: 'weather', label: 'Weather', icon: FaCloudSun, color: '#f59e0b' },
  { key: 'airQuality', label: 'Air Quality', icon: FaSmog, color: '#8b5cf6' },
  { key: 'health', label: 'Health', icon: FaHeartbeat, color: '#ef4444' },
  { key: 'security', label: 'Security', icon: FaUserShield, color: '#0284c7' },
  { key: 'disaster', label: 'Natural Disaster', icon: FaExclamationTriangle, color: '#d97706' }
];

const TIME_RANGES = [
  { key: '24h', label: '24 Hours' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: 'all', label: 'All' }
];

const formatDateTime = (timestamp) => {
  if (!timestamp) return 'N/A';
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatShortDate = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const getCategoryScore = (item, catKey) => {
  if (!item) return null;
  switch (catKey) {
    case 'overall':
      return typeof item.overallScore === 'number'
        ? item.overallScore
        : typeof item.safetyScore === 'number'
          ? item.safetyScore
          : null;
    case 'weather':
      return typeof item.weatherRisk === 'number'
        ? item.weatherRisk
        : typeof item.weatherScore === 'number'
          ? item.weatherScore
          : null;
    case 'airQuality':
      return typeof item.airQualityRisk === 'number'
        ? item.airQualityRisk
        : typeof item.airQualityScore === 'number'
          ? item.airQualityScore
          : null;
    case 'health':
      return typeof item.healthRisk === 'number'
        ? item.healthRisk
        : typeof item.healthScore === 'number'
          ? item.healthScore
          : null;
    case 'security':
      return typeof item.politicalSecurityRisk === 'number'
        ? item.politicalSecurityRisk
        : typeof item.politicalScore === 'number'
          ? item.politicalScore
          : null;
    case 'disaster':
      return typeof item.naturalDisasterRisk === 'number'
        ? item.naturalDisasterRisk
        : typeof item.disasterScore === 'number'
          ? item.disasterScore
          : null;
    default:
      return item.overallScore || null;
  }
};

const RiskTrendChart = ({ destinationName, country, trend, currentScore }) => {
  const [timeRange, setTimeRange] = useState('7d');
  const [activeCategory, setActiveCategory] = useState('overall');
  const [history, setHistory] = useState(trend?.history || []);
  const [summary, setSummary] = useState(trend?.summary || null);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Sync initial trend prop
  useEffect(() => {
    if (trend?.history) {
      setHistory(trend.history);
      setSummary(trend.summary || null);
    }
  }, [trend]);

  // Fetch when timeRange or destination changes
  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      if (!destinationName) return;
      setIsLoading(true);
      try {
        const data = await getRiskHistory({
          destination: destinationName,
          country,
          range: timeRange
        });
        if (isMounted && data) {
          setHistory(data.history || []);
          setSummary(data.summary || null);
        }
      } catch {
        // Non-blocking fallback
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, [timeRange, destinationName, country]);

  const activeCatConfig = useMemo(
    () => CATEGORIES.find((c) => c.key === activeCategory) || CATEGORIES[0],
    [activeCategory]
  );

  // SVG dimensions
  const width = 760;
  const height = 240;
  const paddingLeft = 45;
  const paddingRight = 35;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Process data points for the active category
  const validPoints = useMemo(() => {
    if (!history || history.length === 0) return [];

    return history.map((item, index) => {
      const score = getCategoryScore(item, activeCategory);
      const x =
        history.length === 1
          ? paddingLeft + chartWidth / 2
          : paddingLeft + (index / (history.length - 1)) * chartWidth;
      const y =
        score !== null && score !== undefined
          ? paddingTop + (1 - score / 100) * chartHeight
          : null;

      return {
        ...item,
        score,
        x,
        y,
        index
      };
    });
  }, [history, activeCategory, chartWidth, chartHeight]);

  // Extract points that have valid numeric scores
  const plottedPoints = useMemo(
    () => validPoints.filter((p) => typeof p.score === 'number' && p.y !== null),
    [validPoints]
  );

  // Calculate SVG paths (handles discontinuous data if category has gaps)
  const { pathD, areaD } = useMemo(() => {
    if (plottedPoints.length === 0) return { pathD: '', areaD: '' };
    if (plottedPoints.length === 1) return { pathD: '', areaD: '' };

    let pD = '';
    plottedPoints.forEach((pt, i) => {
      if (i === 0) {
        pD = `M ${pt.x} ${pt.y}`;
      } else {
        pD += ` L ${pt.x} ${pt.y}`;
      }
    });

    const first = plottedPoints[0];
    const last = plottedPoints[plottedPoints.length - 1];
    const aD = `${pD} L ${last.x} ${paddingTop + chartHeight} L ${first.x} ${paddingTop + chartHeight} Z`;

    return { pathD: pD, areaD: aD };
  }, [plottedPoints, chartHeight]);

  // Statistics calculation for active view
  const categoryStats = useMemo(() => {
    if (plottedPoints.length === 0) return null;
    const scores = plottedPoints.map((p) => p.score);
    const curr = scores[scores.length - 1];
    const prev = scores.length > 1 ? scores[scores.length - 2] : curr;
    const diff = curr - prev;
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

    // In SafeRoute: 100 = safer, 0 = higher risk
    const trendText =
      diff > 0 ? 'Safety Improved' : diff < 0 ? 'Risk Increased' : 'Stable';

    return {
      current: curr,
      previous: prev,
      change: diff,
      trend: trendText,
      min,
      max,
      avg,
      lastUpdated: plottedPoints[plottedPoints.length - 1].timestamp
    };
  }, [plottedPoints]);

  const yTicks = [100, 75, 50, 25, 0];

  return (
    <section className="dashboard-panel risk-trend-panel mt-4">
      {/* Panel Header */}
      <div className="risk-trend-header-row">
        <div className="trend-title-group">
          <div className="d-flex align-items-center gap-2">
            <FaChartLine className="text-primary trend-header-icon" />
            <h2 className="trend-main-heading">
              Historical Risk Tracking{' '}
              {destinationName ? `(${destinationName})` : ''}
            </h2>
          </div>
          <p className="trend-subheading">
            Safety and risk score trends tracked chronologically over time.
          </p>
        </div>

        {/* Time Range Filter Buttons */}
        <div className="trend-range-filter-group">
          {TIME_RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`trend-range-btn ${timeRange === r.key ? 'active' : ''}`}
              onClick={() => setTimeRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* History Summary Statistics Bar */}
      {categoryStats && (
        <div className="risk-trend-summary-strip">
          <div className="summary-stat-card">
            <span className="stat-label">Current Score</span>
            <div className="stat-value-row">
              <strong className="stat-value text-primary">
                {categoryStats.current}/100
              </strong>
            </div>
          </div>

          <div className="summary-stat-card">
            <span className="stat-label">Previous Score</span>
            <strong className="stat-value text-dark">
              {categoryStats.previous}/100
            </strong>
          </div>

          <div className="summary-stat-card">
            <span className="stat-label">Change</span>
            <div className="stat-value-row">
              <span
                className={`trend-delta-pill ${
                  categoryStats.change > 0
                    ? 'delta-positive'
                    : categoryStats.change < 0
                      ? 'delta-negative'
                      : 'delta-neutral'
                }`}
              >
                {categoryStats.change > 0 ? (
                  <FaArrowUp className="delta-icon" />
                ) : categoryStats.change < 0 ? (
                  <FaArrowDown className="delta-icon" />
                ) : (
                  <FaMinus className="delta-icon" />
                )}
                {categoryStats.change > 0
                  ? `+${categoryStats.change}`
                  : categoryStats.change}
              </span>
            </div>
          </div>

          <div className="summary-stat-card">
            <span className="stat-label">Trend Direction</span>
            <strong
              className={`stat-value ${
                categoryStats.change > 0
                  ? 'text-success'
                  : categoryStats.change < 0
                    ? 'text-danger'
                    : 'text-muted'
              }`}
            >
              {categoryStats.trend}
            </strong>
          </div>

          <div className="summary-stat-card d-none d-md-flex">
            <span className="stat-label">Safety Range</span>
            <strong className="stat-value text-dark">
              {categoryStats.min} - {categoryStats.max}
            </strong>
          </div>

          <div className="summary-stat-card d-none d-lg-flex">
            <span className="stat-label">Last Updated</span>
            <span className="stat-time-val">
              {formatDateTime(categoryStats.lastUpdated)}
            </span>
          </div>
        </div>
      )}

      {/* Category Selection Tabs */}
      <div className="trend-category-tabs-bar">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              className={`trend-category-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.key)}
              style={{
                '--cat-accent': cat.color
              }}
            >
              <Icon className="cat-tab-icon" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chart Wrapper / Empty / Loading States */}
      <div className="risk-chart-container-box">
        {isLoading && (
          <div className="trend-loading-overlay">
            <div className="spinner-border spinner-border-sm text-primary" role="status" />
            <span className="small text-muted">Updating trend data...</span>
          </div>
        )}

        {plottedPoints.length === 0 ? (
          <div className="trend-empty-state-box">
            <FaInfoCircle className="empty-icon text-muted" />
            <div>
              <h3 className="empty-heading">No historical risk data available yet.</h3>
              <p className="empty-text">
                Load this destination again as new risk updates are recorded to view historical trend curves.
              </p>
            </div>
          </div>
        ) : (
          <>
            {plottedPoints.length === 1 && (
              <div className="trend-single-point-banner">
                <FaInfoCircle />
                <span>
                  Historical trend will become more meaningful as more risk updates are recorded.
                </span>
              </div>
            )}

            <div className="risk-chart-svg-wrapper">
              <svg
                className="risk-trend-svg"
                preserveAspectRatio="xMidYMid meet"
                viewBox={`0 0 ${width} ${height}`}
              >
                <defs>
                  <linearGradient
                    id={`gradient-${activeCategory}`}
                    x1="0%"
                    x2="0%"
                    y1="0%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor={activeCatConfig.color}
                      stopOpacity="0.32"
                    />
                    <stop
                      offset="100%"
                      stopColor={activeCatConfig.color}
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>

                {/* Y-Axis Gridlines & Labels */}
                {yTicks.map((tick) => {
                  const y = paddingTop + (1 - tick / 100) * chartHeight;
                  return (
                    <g className="chart-gridline-group" key={tick}>
                      <line
                        stroke="#e9f1fa"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                        x1={paddingLeft}
                        x2={width - paddingRight}
                        y1={y}
                        y2={y}
                      />
                      <text
                        alignmentBaseline="middle"
                        className="chart-axis-label"
                        fill="#74859b"
                        fontSize="11"
                        fontWeight="700"
                        textAnchor="end"
                        x={paddingLeft - 8}
                        y={y}
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                {areaD && (
                  <path
                    d={areaD}
                    fill={`url(#gradient-${activeCategory})`}
                  />
                )}

                {/* Line Path */}
                {pathD && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={activeCatConfig.color}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="3"
                  />
                )}

                {/* Single Point Pulse Ring if only 1 point */}
                {plottedPoints.length === 1 && (
                  <circle
                    cx={plottedPoints[0].x}
                    cy={plottedPoints[0].y}
                    fill="none"
                    r="12"
                    stroke={activeCatConfig.color}
                    strokeOpacity="0.4"
                    strokeWidth="2"
                  />
                )}

                {/* Data Points */}
                {plottedPoints.map((point) => {
                  const isHovered = hoveredPoint?.index === point.index;
                  return (
                    <g
                      className="chart-point-group"
                      key={point.id || point.index}
                      onMouseEnter={() => setHoveredPoint(point)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle
                        cx={point.x}
                        cy={point.y}
                        fill={isHovered ? '#ffffff' : activeCatConfig.color}
                        r={isHovered ? 6.5 : 4.5}
                        stroke={activeCatConfig.color}
                        strokeWidth={isHovered ? 3.5 : 2}
                      />
                    </g>
                  );
                })}

                {/* X-Axis Labels */}
                {plottedPoints.length > 0 && (
                  <>
                    <text
                      alignmentBaseline="hanging"
                      className="chart-axis-label"
                      fill="#74859b"
                      fontSize="11"
                      fontWeight="600"
                      textAnchor="start"
                      x={plottedPoints[0].x}
                      y={height - paddingBottom + 12}
                    >
                      {formatShortDate(plottedPoints[0].timestamp)}
                    </text>

                    {plottedPoints.length >= 3 && (
                      <text
                        alignmentBaseline="hanging"
                        className="chart-axis-label"
                        fill="#74859b"
                        fontSize="11"
                        fontWeight="600"
                        textAnchor="middle"
                        x={
                          plottedPoints[Math.floor(plottedPoints.length / 2)].x
                        }
                        y={height - paddingBottom + 12}
                      >
                        {formatShortDate(
                          plottedPoints[Math.floor(plottedPoints.length / 2)]
                            .timestamp
                        )}
                      </text>
                    )}

                    {plottedPoints.length > 1 && (
                      <text
                        alignmentBaseline="hanging"
                        className="chart-axis-label"
                        fill="#74859b"
                        fontSize="11"
                        fontWeight="600"
                        textAnchor="end"
                        x={plottedPoints[plottedPoints.length - 1].x}
                        y={height - paddingBottom + 12}
                      >
                        {formatShortDate(
                          plottedPoints[plottedPoints.length - 1].timestamp
                        )}
                      </text>
                    )}
                  </>
                )}
              </svg>

              {/* Hover Tooltip display */}
              {hoveredPoint && (
                <div
                  className="chart-interactive-tooltip"
                  style={{
                    left: `${(hoveredPoint.x / width) * 100}%`,
                    top: `${(hoveredPoint.y / height) * 100}%`
                  }}
                >
                  <div className="tooltip-cat-label" style={{ color: activeCatConfig.color }}>
                    {activeCatConfig.label}
                  </div>
                  <strong className="tooltip-score-val">
                    {hoveredPoint.score}/100
                  </strong>
                  <div className="tooltip-time-val">
                    {formatDateTime(hoveredPoint.timestamp)}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default RiskTrendChart;
