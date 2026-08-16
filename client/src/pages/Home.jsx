import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaShieldAlt,
  FaSearch,
  FaCloudSun,
  FaWind,
  FaExclamationTriangle,
  FaGlobeAmericas,
  FaMapMarkerAlt,
  FaHeartbeat,
  FaCheckCircle,
  FaArrowRight,
  FaBars,
  FaTimes,
  FaLock,
  FaChartLine,
  FaLandmark,
  FaPassport,
  FaChevronRight
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search-destination?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/search-destination');
    }
  };

  const destinations = [
    {
      city: 'Delhi',
      country: 'India',
      score: 60,
      risk: 'Moderate Risk',
      riskClass: 'moderate',
      weather: '33°C Clear',
      aqi: 'AQI 142',
      tag: 'Cultural Hub'
    },
    {
      city: 'Tokyo',
      country: 'Japan',
      score: 28,
      risk: 'Low Risk',
      riskClass: 'low',
      weather: '22°C Fair',
      aqi: 'AQI 28',
      tag: 'Global Safe Haven'
    },
    {
      city: 'Bangkok',
      country: 'Thailand',
      score: 57,
      risk: 'Moderate Risk',
      riskClass: 'moderate',
      weather: '31°C Humid',
      aqi: 'AQI 86',
      tag: 'Popular Destination'
    },
    {
      city: 'Reykjavik',
      country: 'Iceland',
      score: 34,
      risk: 'Low Risk',
      riskClass: 'low',
      weather: '12°C Crisp',
      aqi: 'AQI 15',
      tag: 'Nordic Sanctuary'
    }
  ];

  return (
    <div className="landing-root" id="home">
      {/* ====================================================================
          NAVBAR: STICKY, CLEAN, BRANDED
          ==================================================================== */}
      <header className={`landing-navbar-wrapper ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="landing-nav-container">
          {/* Logo */}
          <Link to="/" className="landing-nav-brand">
            <div className="landing-brand-icon">
              <FaShieldAlt />
            </div>
            <span className="landing-brand-name">
              Safe<span className="text-primary-accent">Route</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="landing-desktop-nav" aria-label="Main Navigation">
            <a href="#home" className="landing-nav-link active">Home</a>
            <a href="#why-saferoute" className="landing-nav-link">Features</a>
            <a href="#how-it-works" className="landing-nav-link">How It Works</a>
            <a href="#safety-intelligence" className="landing-nav-link">Safety Intelligence</a>
            <a href="#about" className="landing-nav-link">About</a>
          </nav>

          {/* Right Action Buttons */}
          <div className="landing-nav-actions">
            {isAuthenticated ? (
              <>
                <Link to="/account" className="btn-landing-nav-secondary">
                  Dashboard
                </Link>
                <button onClick={logout} type="button" className="btn-landing-nav-primary">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-landing-nav-secondary">
                  Login
                </Link>
                <Link to="/register" className="btn-landing-nav-primary">
                  Get Started
                </Link>
              </>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              className="landing-hamburger-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              type="button"
            >
              {mobileMenuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="landing-mobile-menu">
            <div className="landing-mobile-links">
              <a
                href="#home"
                className="landing-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </a>
              <a
                href="#why-saferoute"
                className="landing-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="landing-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                How It Works
              </a>
              <a
                href="#safety-intelligence"
                className="landing-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Safety Intelligence
              </a>
              <a
                href="#about"
                className="landing-mobile-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                About
              </a>
            </div>
            <div className="landing-mobile-actions">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    className="btn-landing-mobile-secondary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    type="button"
                    className="btn-landing-mobile-primary"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-landing-mobile-secondary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="btn-landing-mobile-primary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ====================================================================
          HERO SECTION: TWO-COLUMN, INTELLIGENCE CARD, TRUST METRICS
          ==================================================================== */}
      <section className="landing-hero-v2">
        <div className="landing-hero-glow" aria-hidden="true" />
        <div className="landing-container">
          <div className="landing-hero-grid">
            {/* Left Hero Content */}
            <div className="landing-hero-left">
              <div className="landing-hero-badge">
                <span className="badge-pulse-dot" />
                <span className="badge-text">REAL-TIME TRAVEL SAFETY INTELLIGENCE</span>
              </div>

              <h1 className="landing-hero-title">
                Travel Smarter.
                <br />
                <span className="text-gradient-blue">Travel Safer.</span>
              </h1>

              <p className="landing-hero-subtitle">
                SafeRoute combines real-time safety intelligence, weather, air quality,
                security alerts, natural-disaster data and destination insights to help you
                make safer travel decisions.
              </p>

              {/* Quick Search & Actions */}
              <form className="landing-hero-search-form" onSubmit={handleHeroSearch}>
                <div className="hero-search-input-wrap">
                  <FaSearch className="hero-search-icon" />
                  <input
                    type="text"
                    placeholder="Search any destination... (e.g. Tokyo, Delhi, Paris)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="hero-search-field"
                    aria-label="Destination search"
                  />
                </div>
                <button type="submit" className="btn-hero-search-submit">
                  Explore
                </button>
              </form>

              <div className="landing-hero-cta-group">
                <Link to="/search-destination" className="btn-landing-hero-primary">
                  Explore Destinations
                  <FaArrowRight className="btn-icon-right" />
                </Link>
                <Link to="/risk-dashboard" className="btn-landing-hero-secondary">
                  <FaShieldAlt className="btn-icon-left" />
                  Check Safety Risk
                </Link>
              </div>

              {/* Trust Line */}
              <div className="landing-hero-trust-bar">
                <div className="trust-item">
                  <FaCheckCircle className="trust-icon" />
                  <span>Real-time data</span>
                </div>
                <span className="trust-separator">•</span>
                <div className="trust-item">
                  <FaShieldAlt className="trust-icon" />
                  <span>Safety intelligence</span>
                </div>
                <span className="trust-separator">•</span>
                <div className="trust-item">
                  <FaGlobeAmericas className="trust-icon" />
                  <span>Destination insights</span>
                </div>
              </div>
            </div>

            {/* Right Hero Intelligence Card Visual */}
            <div className="landing-hero-right">
              <div className="landing-preview-window">
                <div className="preview-window-topbar">
                  <div className="preview-dots">
                    <span className="dot dot-red" />
                    <span className="dot dot-yellow" />
                    <span className="dot dot-green" />
                  </div>
                  <div className="preview-address-pill">
                    <FaLock className="lock-icon" />
                    <span>saferoute.internal/live-intelligence</span>
                  </div>
                  <div className="live-pill-tag">
                    <span className="live-radar-dot" />
                    LIVE
                  </div>
                </div>

                {/* Main Visual Board */}
                <div className="preview-window-body">
                  {/* Top Map Context & Risk Summary */}
                  <div className="preview-active-city-card">
                    <div className="preview-city-header">
                      <div>
                        <span className="preview-country-tag">CURRENTLY MONITORING</span>
                        <h3 className="preview-city-name">Delhi, India</h3>
                      </div>
                      <div className="preview-score-badge moderate">
                        <div className="score-num">60</div>
                        <div className="score-denom">/100</div>
                      </div>
                    </div>

                    <div className="preview-metrics-row">
                      <div className="preview-mini-metric">
                        <FaCloudSun className="metric-ico text-primary" />
                        <div>
                          <strong>33°C</strong>
                          <span>Scattered clouds</span>
                        </div>
                      </div>
                      <div className="preview-mini-metric">
                        <FaWind className="metric-ico text-warning" />
                        <div>
                          <strong>AQI 142</strong>
                          <span>Moderate</span>
                        </div>
                      </div>
                      <div className="preview-mini-metric">
                        <FaExclamationTriangle className="metric-ico text-danger" />
                        <div>
                          <strong>2 Active</strong>
                          <span>Local alerts</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stylized Destination Comparison Grid */}
                  <div className="preview-comparison-label">
                    <span>LIVE GLOBAL BENCHMARKS</span>
                  </div>

                  <div className="preview-destinations-stack">
                    <div className="preview-destination-row">
                      <div className="dest-info">
                        <FaMapMarkerAlt className="dest-pin" />
                        <div>
                          <strong>Tokyo, Japan</strong>
                          <span>Low environmental & safety risk</span>
                        </div>
                      </div>
                      <div className="dest-badge-col">
                        <span className="risk-chip low">28/100 • Low</span>
                      </div>
                    </div>

                    <div className="preview-destination-row active-focus">
                      <div className="dest-info">
                        <FaMapMarkerAlt className="dest-pin text-primary" />
                        <div>
                          <strong>Delhi, India</strong>
                          <span>Elevated weather & air signals</span>
                        </div>
                      </div>
                      <div className="dest-badge-col">
                        <span className="risk-chip moderate">60/100 • Moderate</span>
                      </div>
                    </div>

                    <div className="preview-destination-row">
                      <div className="dest-info">
                        <FaMapMarkerAlt className="dest-pin" />
                        <div>
                          <strong>Bangkok, Thailand</strong>
                          <span>Monsoon & regional health caution</span>
                        </div>
                      </div>
                      <div className="dest-badge-col">
                        <span className="risk-chip moderate">57/100 • Moderate</span>
                      </div>
                    </div>
                  </div>

                  {/* Micro Footer Indicator */}
                  <div className="preview-card-footer">
                    <div className="footer-status-pill">
                      <FaShieldAlt className="text-primary" />
                      <span>Safety Model v4.2 Active</span>
                    </div>
                    <span className="footer-timestamp">Auto-refreshed 2m ago</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 2 — WHY SAFEROUTE: 4 FEATURE CARDS
          ==================================================================== */}
      <section className="landing-section bg-white" id="why-saferoute">
        <div className="landing-container">
          <div className="landing-section-header text-center">
            <span className="section-eyebrow">WHY SAFEROUTE</span>
            <h2 className="section-main-title">Know the risk before you go.</h2>
            <p className="section-subtitle">
              Everything you need to understand a destination before planning your journey.
            </p>
          </div>

          <div className="landing-features-4col-grid">
            {/* Card 1 */}
            <div className="landing-feature-card">
              <div className="feature-icon-bubble">
                <FaChartLine />
              </div>
              <h3 className="feature-title">Real-Time Risk Intelligence</h3>
              <p className="feature-desc">
                Monitor destination safety using live algorithmic scoring from multi-sourced
                safety indicators.
              </p>
              <div className="feature-meta-pill">
                <FaCheckCircle className="pill-check" />
                <span>Continuous data streams</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="landing-feature-card">
              <div className="feature-icon-bubble">
                <FaCloudSun />
              </div>
              <h3 className="feature-title">Weather & Air Quality</h3>
              <p className="feature-desc">
                Check current weather conditions, storm disruptions, and real-time AQI pollutant
                levels before travel.
              </p>
              <div className="feature-meta-pill">
                <FaCheckCircle className="pill-check" />
                <span>Live OpenWeather integration</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="landing-feature-card">
              <div className="feature-icon-bubble">
                <FaExclamationTriangle />
              </div>
              <h3 className="feature-title">Security & Safety Alerts</h3>
              <p className="feature-desc">
                Stay informed about relevant security notices, civic unrest, and localized safety
                advisories.
              </p>
              <div className="feature-meta-pill">
                <FaCheckCircle className="pill-check" />
                <span>Verified threat intelligence</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="landing-feature-card">
              <div className="feature-icon-bubble">
                <FaGlobeAmericas />
              </div>
              <h3 className="feature-title">Natural Disaster Monitoring</h3>
              <p className="feature-desc">
                Track real-time seismic activities, earthquakes, and seasonal natural hazard events
                around the globe.
              </p>
              <div className="feature-meta-pill">
                <FaCheckCircle className="pill-check" />
                <span>USGS global seismic feeds</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 3 — SAFETY INTELLIGENCE: LARGE DASHBOARD PREVIEW
          ==================================================================== */}
      <section className="landing-section bg-subtle-blue" id="safety-intelligence">
        <div className="landing-container">
          <div className="landing-section-header text-center">
            <span className="section-eyebrow">LIVE DESTINATION INTELLIGENCE</span>
            <h2 className="section-main-title">One destination. Complete safety intelligence.</h2>
            <p className="section-subtitle">
              Interactive breakdown of composite risk factors to give you actionable clarity on
              every trip.
            </p>
          </div>

          {/* Large Dashboard Preview Box */}
          <div className="landing-intelligence-dashboard-box">
            {/* Header Strip */}
            <div className="intelligence-box-header">
              <div className="intelligence-dest-info">
                <div className="dest-flag-badge">
                  <FaGlobeAmericas />
                </div>
                <div>
                  <span className="dest-tagline">ANALYZE DESTINATION</span>
                  <h3 className="dest-name">Delhi, India</h3>
                </div>
              </div>

              <div className="intelligence-score-wrapper">
                <div className="score-badge-main">
                  <span className="score-label">Overall Safety Score</span>
                  <div className="score-value-row">
                    <strong className="score-number">60</strong>
                    <span className="score-total">/100</span>
                    <span className="risk-level-tag moderate">Moderate Risk</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5 Risk Categories Breakdown Grid */}
            <div className="intelligence-categories-grid">
              {/* Category 1: Weather */}
              <div className="category-risk-card">
                <div className="category-card-top">
                  <div className="cat-icon-wrap text-primary">
                    <FaCloudSun />
                  </div>
                  <span className="category-status-pill low">Low Risk</span>
                </div>
                <h4 className="category-name">Weather</h4>
                <div className="category-score-bar">
                  <div className="score-bar-track">
                    <div className="score-bar-fill low" style={{ width: '24%' }} />
                  </div>
                  <div className="category-score-labels">
                    <span>Impact Score</span>
                    <strong>24 / 100</strong>
                  </div>
                </div>
                <p className="category-desc">33°C, scattered clouds, minimal rain risk.</p>
              </div>

              {/* Category 2: Air Quality */}
              <div className="category-risk-card">
                <div className="category-card-top">
                  <div className="cat-icon-wrap text-warning">
                    <FaWind />
                  </div>
                  <span className="category-status-pill moderate">Moderate</span>
                </div>
                <h4 className="category-name">Air Quality</h4>
                <div className="category-score-bar">
                  <div className="score-bar-track">
                    <div className="score-bar-fill moderate" style={{ width: '68%' }} />
                  </div>
                  <div className="category-score-labels">
                    <span>AQI Index</span>
                    <strong>68 / 100</strong>
                  </div>
                </div>
                <p className="category-desc">PM2.5 elevated; sensitive groups use masks.</p>
              </div>

              {/* Category 3: Health */}
              <div className="category-risk-card">
                <div className="category-card-top">
                  <div className="cat-icon-wrap text-success">
                    <FaHeartbeat />
                  </div>
                  <span className="category-status-pill low">Low Risk</span>
                </div>
                <h4 className="category-name">Health</h4>
                <div className="category-score-bar">
                  <div className="score-bar-track">
                    <div className="score-bar-fill low" style={{ width: '35%' }} />
                  </div>
                  <div className="category-score-labels">
                    <span>Advisory Score</span>
                    <strong>35 / 100</strong>
                  </div>
                </div>
                <p className="category-desc">Standard routine travel health precautions.</p>
              </div>

              {/* Category 4: Political & Security */}
              <div className="category-risk-card">
                <div className="category-card-top">
                  <div className="cat-icon-wrap text-warning">
                    <FaShieldAlt />
                  </div>
                  <span className="category-status-pill moderate">Moderate</span>
                </div>
                <h4 className="category-name">Political & Security</h4>
                <div className="category-score-bar">
                  <div className="score-bar-track">
                    <div className="score-bar-fill moderate" style={{ width: '52%' }} />
                  </div>
                  <div className="category-score-labels">
                    <span>Security Index</span>
                    <strong>52 / 100</strong>
                  </div>
                </div>
                <p className="category-desc">Occasional civil assemblies in central zones.</p>
              </div>

              {/* Category 5: Natural Disaster */}
              <div className="category-risk-card">
                <div className="category-card-top">
                  <div className="cat-icon-wrap text-success">
                    <FaGlobeAmericas />
                  </div>
                  <span className="category-status-pill low">Low Risk</span>
                </div>
                <h4 className="category-name">Natural Disaster</h4>
                <div className="category-score-bar">
                  <div className="score-bar-track">
                    <div className="score-bar-fill low" style={{ width: '18%' }} />
                  </div>
                  <div className="category-score-labels">
                    <span>Seismic Risk</span>
                    <strong>18 / 100</strong>
                  </div>
                </div>
                <p className="category-desc">No significant seismic incidents recorded.</p>
              </div>
            </div>

            {/* Dashboard Action Footer */}
            <div className="intelligence-box-bottom">
              <div className="intel-bottom-left">
                <FaCheckCircle className="text-success" />
                <span>Real-time intelligence generated by SafeRoute Risk Engine v4.2</span>
              </div>
              <Link to="/risk-dashboard" className="btn-explore-intelligence">
                Explore Full Risk Dashboard
                <FaChevronRight className="ms-2" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 4 — HOW IT WORKS: 3 SIMPLE STEPS
          ==================================================================== */}
      <section className="landing-section bg-white" id="how-it-works">
        <div className="landing-container">
          <div className="landing-section-header text-center">
            <span className="section-eyebrow">WORKFLOW</span>
            <h2 className="section-main-title">Plan your journey in 3 simple steps.</h2>
            <p className="section-subtitle">
              Seamlessly transition from destination curiosity to confident, well-prepared travel.
            </p>
          </div>

          <div className="landing-steps-connector-wrapper">
            <div className="landing-steps-line" aria-hidden="true" />

            <div className="landing-steps-grid">
              {/* Step 1 */}
              <div className="landing-step-card">
                <div className="step-number-badge">01</div>
                <div className="step-card-content">
                  <div className="step-icon-wrap">
                    <FaSearch />
                  </div>
                  <h3 className="step-title">Search</h3>
                  <p className="step-desc">
                    Search any destination around the world by city name or country to access
                    live telemetry.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="landing-step-card">
                <div className="step-number-badge">02</div>
                <div className="step-card-content">
                  <div className="step-icon-wrap">
                    <FaChartLine />
                  </div>
                  <h3 className="step-title">Analyze</h3>
                  <p className="step-desc">
                    Review safety, weather, air quality, alerts, earthquakes and destination
                    information in one dashboard.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="landing-step-card">
                <div className="step-number-badge">03</div>
                <div className="step-card-content">
                  <div className="step-icon-wrap">
                    <FaShieldAlt />
                  </div>
                  <h3 className="step-title">Decide</h3>
                  <p className="step-desc">
                    Use the intelligence to plan safer routes, choose ideal travel dates, and
                    secure peace of mind.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 5 — LIVE TRAVEL DATA: 6-GRID PILLARS
          ==================================================================== */}
      <section className="landing-section bg-subtle-blue">
        <div className="landing-container">
          <div className="landing-section-header text-center">
            <span className="section-eyebrow">COMPREHENSIVE TELEMETRY</span>
            <h2 className="section-main-title">Everything that matters before you travel.</h2>
            <p className="section-subtitle">
              SafeRoute unifies 6 core layers of vital destination intelligence into one cohesive
              platform.
            </p>
          </div>

          <div className="landing-data-grid-6">
            {/* 1. Weather */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaCloudSun />
              </div>
              <h3 className="data-pillar-title">🌤 Weather</h3>
              <p className="data-pillar-desc">
                Current conditions, temperature trends, wind, humidity, and storm forecasts.
              </p>
            </div>

            {/* 2. Air Quality */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaWind />
              </div>
              <h3 className="data-pillar-title">🌫 Air Quality</h3>
              <p className="data-pillar-desc">
                Real-time AQI ratings and fine particulate (PM2.5 / PM10) pollutant levels.
              </p>
            </div>

            {/* 3. Safety Risk */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaShieldAlt />
              </div>
              <h3 className="data-pillar-title">🛡 Safety Risk</h3>
              <p className="data-pillar-desc">
                Composite 0-100 destination risk scoring weighted across five essential metrics.
              </p>
            </div>

            {/* 4. Security Alerts */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaExclamationTriangle />
              </div>
              <h3 className="data-pillar-title">⚠ Security Alerts</h3>
              <p className="data-pillar-desc">
                Relevant safety, political warnings, health alerts, and active travel advisories.
              </p>
            </div>

            {/* 5. Destination Insights */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaPassport />
              </div>
              <h3 className="data-pillar-title">🌍 Destination Insights</h3>
              <p className="data-pillar-desc">
                Country demographics, official currency, local timezones, and emergency services.
              </p>
            </div>

            {/* 6. Attractions */}
            <div className="data-pillar-card">
              <div className="data-pillar-icon-box">
                <FaLandmark />
              </div>
              <h3 className="data-pillar-title">📍 Attractions</h3>
              <p className="data-pillar-desc">
                Popular historical places, landmarks, and curated spots for your itinerary.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 6 — DESTINATION EXPLORER: POPULAR CARDS
          ==================================================================== */}
      <section className="landing-section bg-white" id="destinations">
        <div className="landing-container">
          <div className="landing-section-header text-center">
            <span className="section-eyebrow">GLOBAL HUBS</span>
            <h2 className="section-main-title">Explore the world with confidence.</h2>
            <p className="section-subtitle">
              Live intelligence snapshots across top destinations searched by our community.
            </p>
          </div>

          <div className="landing-destinations-4col-grid">
            {destinations.map((d) => (
              <div className="landing-destination-card" key={d.city}>
                <div className="dest-card-top">
                  <span className="dest-tag-pill">{d.tag}</span>
                  <span className={`risk-chip ${d.riskClass}`}>{d.risk}</span>
                </div>

                <div className="dest-card-main">
                  <h3 className="dest-card-city">{d.city}</h3>
                  <span className="dest-card-country">{d.country}</span>
                </div>

                <div className="dest-card-score-box">
                  <div className="score-row">
                    <span>Safety Score</span>
                    <strong>{d.score} / 100</strong>
                  </div>
                  <div className="score-progress-track">
                    <div
                      className={`score-progress-fill ${d.riskClass}`}
                      style={{ width: `${d.score}%` }}
                    />
                  </div>
                </div>

                <div className="dest-card-metrics-row">
                  <div className="micro-metric">
                    <FaCloudSun className="me-1 text-primary" />
                    <span>{d.weather}</span>
                  </div>
                  <div className="micro-metric">
                    <FaWind className="me-1 text-info" />
                    <span>{d.aqi}</span>
                  </div>
                </div>

                <div className="dest-card-actions">
                  <Link
                    to={`/search-destination?q=${encodeURIComponent(d.city)}`}
                    className="btn-dest-explore"
                  >
                    Explore {d.city}
                    <FaArrowRight className="ms-2" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 7 — SAFETY-FIRST MESSAGE: WIDE BLUE BANNER
          ==================================================================== */}
      <section className="landing-safety-banner-section">
        <div className="landing-container">
          <div className="landing-safety-banner-card">
            <div className="banner-glow-circle" aria-hidden="true" />
            <div className="banner-content">
              <span className="banner-eyebrow">SAFER JOURNEYS START HERE</span>
              <h2 className="banner-heading">Your journey deserves better information.</h2>
              <p className="banner-text">
                Don't rely on guesswork. Check the conditions, understand the risks and make
                informed travel decisions with SafeRoute.
              </p>
              <Link to="/search-destination" className="btn-banner-action">
                Start Exploring
                <FaArrowRight className="ms-2" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 8 — FINAL CTA: CONVERT & SIGN UP
          ==================================================================== */}
      <section className="landing-section bg-subtle-blue" id="about">
        <div className="landing-container">
          <div className="landing-final-cta-card">
            <div className="final-cta-icon-wrapper">
              <FaShieldAlt />
            </div>
            <h2 className="final-cta-title">Ready to travel smarter?</h2>
            <p className="final-cta-text">
              Explore destinations and discover the safety intelligence you need before your next
              journey.
            </p>
            <div className="final-cta-buttons">
              <Link to="/search-destination" className="btn-final-cta-primary">
                Explore Destinations
              </Link>
              <Link to="/register" className="btn-final-cta-secondary">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 9 — FOOTER: PROFESSIONAL & COMPLETE
          ==================================================================== */}
      <footer className="landing-footer-v2">
        <div className="landing-container">
          <div className="landing-footer-grid">
            {/* Brand column */}
            <div className="footer-brand-col">
              <Link to="/" className="footer-brand-logo">
                <div className="footer-brand-icon">
                  <FaShieldAlt />
                </div>
                <span className="footer-brand-name">SafeRoute</span>
              </Link>
              <p className="footer-brand-desc">
                Travel safety intelligence for smarter journeys. Real-time predictive risk scoring
                and destination clarity.
              </p>
              <div className="footer-trust-badge">
                <FaCheckCircle className="text-success me-2" />
                <span>Trusted by travelers worldwide</span>
              </div>
            </div>

            {/* Links column 1: Product */}
            <div className="footer-links-col">
              <h4 className="footer-col-title">Product</h4>
              <ul className="footer-links-list">
                <li>
                  <Link to="/search-destination">Search Destination</Link>
                </li>
                <li>
                  <Link to="/risk-dashboard">Risk Dashboard</Link>
                </li>
                <li>
                  <Link to="/my-trips">My Trips</Link>
                </li>
                <li>
                  <Link to="/alerts-notifications">Alerts</Link>
                </li>
              </ul>
            </div>

            {/* Links column 2: Company */}
            <div className="footer-links-col">
              <h4 className="footer-col-title">Company</h4>
              <ul className="footer-links-list">
                <li>
                  <a href="#about">About</a>
                </li>
                <li>
                  <a href="#home">Contact</a>
                </li>
                <li>
                  <a href="#home">Privacy</a>
                </li>
                <li>
                  <a href="#home">Terms</a>
                </li>
              </ul>
            </div>

            {/* Links column 3: Support */}
            <div className="footer-links-col">
              <h4 className="footer-col-title">Support</h4>
              <ul className="footer-links-list">
                <li>
                  <a href="#home">Help Center</a>
                </li>
                <li>
                  <Link to="/emergency-contacts">Emergency Contacts</Link>
                </li>
                <li>
                  <Link to="/settings">System Status</Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="landing-footer-bottom-bar">
            <p className="footer-copyright">
              © 2026 SafeRoute. Travel Safety Risk Prediction System. All rights reserved.
            </p>
            <div className="footer-bottom-links">
              <a href="#home">Privacy Policy</a>
              <a href="#home">Terms of Service</a>
              <a href="#home">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
