import React, { useEffect, useState } from 'react';
import {
  FaAmbulance,
  FaCheck,
  FaClock,
  FaCopy,
  FaExclamationTriangle,
  FaFireExtinguisher,
  FaGlobeAsia,
  FaHeadset,
  FaInfoCircle,
  FaPhoneAlt,
  FaSearch,
  FaShieldAlt,
  FaUserShield
} from 'react-icons/fa';

import { getEmergencyContacts } from '../services/emergencyService';

const DEFAULT_POPULAR_DESTINATIONS = [
  { city: 'Delhi', country: 'IN' },
  { city: 'Bhubaneswar', country: 'IN' },
  { city: 'Tokyo', country: 'JP' },
  { city: 'Paris', country: 'FR' },
  { city: 'London', country: 'GB' },
  { city: 'New York', country: 'US' },
  { city: 'Bangkok', country: 'TH' },
  { city: 'Singapore', country: 'SG' },
  { city: 'Dubai', country: 'AE' },
  { city: 'Sydney', country: 'AU' }
];

const categoryIcons = {
  Police: FaUserShield,
  Ambulance: FaAmbulance,
  Fire: FaFireExtinguisher,
  'Tourist Assistance': FaHeadset,
  'Local Emergency Services': FaShieldAlt
};

const categoryBadgeStyles = {
  Police: 'bg-primary text-white',
  Ambulance: 'bg-danger text-white',
  Fire: 'bg-danger text-white',
  'Tourist Assistance': 'bg-success text-white',
  'Local Emergency Services': 'bg-warning text-dark'
};

const EmergencyContacts = () => {
  const [searchQuery, setSearchQuery] = useState('Delhi');
  const [emergencyData, setEmergencyData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(null);

  const loadContacts = async (cityOrCountry = 'Delhi', explicitCountry = '') => {
    setIsLoading(true);
    setError('');

    try {
      const data = await getEmergencyContacts({
        city: cityOrCountry,
        country: explicitCountry
      });
      setEmergencyData(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load emergency contacts. Please check the destination query.'
      );
      setEmergencyData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadContacts('Delhi', 'IN');
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    loadContacts(query);
  };

  const handleChipClick = (chip) => {
    setSearchQuery(chip.city);
    loadContacts(chip.city, chip.country);
  };

  const handleCopyNumber = (number, key) => {
    if (!number) return;
    navigator.clipboard.writeText(number);
    setCopiedNumber(key);
    setTimeout(() => {
      setCopiedNumber(null);
    }, 2000);
  };

  const destination = emergencyData?.destination;
  const contacts = emergencyData?.contacts || [];
  const universalNumber = emergencyData?.universal || '112 / 911';

  return (
    <section className="dashboard-content-page emergency-contacts-page">
      {/* PAGE HEADER */}
      <div className="dashboard-page-header">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <FaPhoneAlt className="text-danger fs-5" />
            <span className="text-danger fw-bold text-uppercase small">
              Emergency Services & Hotlines
            </span>
          </div>
          <h1>Access critical support & emergency numbers during travel.</h1>
          <p className="text-muted mb-0">
            Real-time emergency dispatch numbers for police, medical, fire rescue, civil defense, and tourist assistance.
          </p>
        </div>
      </div>

      {/* SEARCH BAR & QUICK DESTINATION CHIPS */}
      <div className="emergency-search-panel mb-4">
        <form className="dashboard-search-panel" onSubmit={handleSearchSubmit}>
          <FaSearch />
          <input
            aria-label="Search destination city or country"
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search destination city or country (e.g. Delhi, Paris, Tokyo, London, Bangkok)..."
            type="search"
            value={searchQuery}
          />
          <button className="btn btn-danger" disabled={isLoading} type="submit">
            {isLoading ? 'Searching...' : 'Find Numbers'}
          </button>
        </form>

        <div className="quick-chips-row mt-2 d-flex flex-wrap align-items-center gap-2">
          <span className="small text-muted fw-bold">Popular:</span>
          {DEFAULT_POPULAR_DESTINATIONS.map((chip) => (
            <button
              className={`btn btn-sm ${
                destination?.city?.toLowerCase() === chip.city.toLowerCase() ||
                searchQuery.toLowerCase() === chip.city.toLowerCase()
                  ? 'btn-danger'
                  : 'btn-outline-secondary'
              }`}
              key={chip.city}
              onClick={() => handleChipClick(chip)}
              type="button"
            >
              {chip.city}
            </button>
          ))}
        </div>
      </div>

      {/* ERROR ALERT */}
      {error && <div className="alert alert-danger mb-4">{error}</div>}

      {/* LOADING STATE */}
      {isLoading && (
        <div className="dashboard-info-card text-center py-5 mb-4">
          <div className="spinner-border text-danger mb-3" role="status" />
          <h3 className="h6 fw-bold text-dark mb-1">
            Loading Emergency Contacts for {searchQuery}...
          </h3>
          <p className="text-muted small mb-0">
            Verifying verified local emergency dispatch hotlines, hospital EMS, and tourist police.
          </p>
        </div>
      )}

      {!isLoading && emergencyData && (
        <>
          {/* DESTINATION & UNIVERSAL EMERGENCY BANNER */}
          <div className="dashboard-info-card emergency-hero-banner mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div className="d-flex align-items-center gap-3">
                {destination?.flag && (
                  <img
                    alt=""
                    className="rounded shadow-sm"
                    src={destination.flag}
                    style={{ width: '48px', height: '32px', objectFit: 'cover' }}
                  />
                )}
                <div>
                  <span className="badge bg-light text-dark border mb-1">
                    {destination?.countryCode || 'GLOBAL'} · {destination?.country || 'Destination'}
                  </span>
                  <h2 className="h3 fw-bold text-dark mb-0">
                    {destination?.city || destination?.country || searchQuery}
                  </h2>
                  <small className="text-muted">Verified Emergency Dispatch Services</small>
                </div>
              </div>

              {/* UNIVERSAL EMERGENCY BADGE */}
              <div className="universal-emergency-box p-3 rounded-3 border d-flex align-items-center gap-3 bg-danger-subtle border-danger">
                <div>
                  <span className="small text-danger fw-bold d-block text-uppercase">
                    Universal Emergency Number
                  </span>
                  <strong className="fs-2 text-danger fw-bold">{universalNumber}</strong>
                </div>
                <a
                  className="btn btn-danger btn-sm d-flex align-items-center gap-1"
                  href={`tel:${universalNumber.split('/')[0].trim()}`}
                >
                  <FaPhoneAlt /> Call
                </a>
              </div>
            </div>
          </div>

          {/* EMERGENCY CONTACTS CARDS GRID */}
          <div className="row g-3 mb-4">
            {contacts.map((contact, index) => {
              const IconComponent = categoryIcons[contact.category] || FaShieldAlt;
              const badgeClassStyle = categoryBadgeStyles[contact.category] || 'bg-secondary text-white';
              const cardKey = `${contact.category}-${contact.number}-${index}`;
              const isCopied = copiedNumber === cardKey;

              return (
                <div className="col-md-6 col-lg-4" key={cardKey}>
                  <div className="dashboard-info-card emergency-contact-card h-100 d-flex flex-column justify-content-between border rounded-3 p-3">
                    <div>
                      {/* Header with Icon & Category Badge */}
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <div className="emergency-icon-pill p-2 rounded-2 bg-light text-dark">
                            <IconComponent className="fs-5 text-danger" />
                          </div>
                          <div>
                            <h3 className="h6 fw-bold text-dark mb-0">{contact.serviceName}</h3>
                            <span className={`badge ${badgeClassStyle} small mt-1`}>
                              {contact.category}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Main Phone Number Display */}
                      <div className="emergency-number-display p-2 bg-light rounded-3 my-2 d-flex justify-content-between align-items-center">
                        <div>
                          <span className="small text-muted d-block">Primary Number</span>
                          <strong className="fs-4 text-dark">{contact.number}</strong>
                        </div>
                        <div className="d-flex align-items-center gap-1">
                          <button
                            aria-label={`Copy ${contact.serviceName} number`}
                            className={`btn btn-sm ${isCopied ? 'btn-success' : 'btn-outline-secondary'}`}
                            onClick={() => handleCopyNumber(contact.number, cardKey)}
                            title="Copy number to clipboard"
                            type="button"
                          >
                            {isCopied ? <FaCheck /> : <FaCopy />}
                          </button>
                          <a
                            aria-label={`Call ${contact.number}`}
                            className="btn btn-sm btn-danger d-inline-flex align-items-center gap-1"
                            href={`tel:${contact.number.replace(/[^0-9+]/g, '')}`}
                          >
                            <FaPhoneAlt /> Call
                          </a>
                        </div>
                      </div>

                      {/* Alternate Number if available */}
                      {contact.altNumber && (
                        <div className="small text-secondary mb-2 d-flex justify-content-between align-items-center">
                          <span>
                            <strong>Alt:</strong> {contact.altNumber}
                          </span>
                          <button
                            className="btn btn-link btn-sm p-0 text-decoration-none"
                            onClick={() => handleCopyNumber(contact.altNumber, `${cardKey}-alt`)}
                            type="button"
                          >
                            {copiedNumber === `${cardKey}-alt` ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                      )}

                      {/* Description */}
                      <p className="small text-muted mb-2">{contact.description}</p>
                    </div>

                    {/* Footer Tags */}
                    <div className="d-flex flex-wrap align-items-center gap-2 pt-2 border-top mt-2">
                      {contact.available24x7 && (
                        <span className="badge bg-light text-secondary border small d-inline-flex align-items-center gap-1">
                          <FaClock className="small text-success" /> 24/7 Available
                        </span>
                      )}
                      {contact.isFree && (
                        <span className="badge bg-light text-secondary border small">
                          Toll-Free / Emergency Rate
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* OFFICIAL VERIFICATION DISCLAIMER */}
          <div className="dashboard-info-card emergency-disclaimer-card border-warning bg-warning-subtle text-dark p-3 rounded-3 mb-4">
            <div className="d-flex align-items-start gap-3">
              <FaExclamationTriangle className="text-warning fs-4 mt-1 flex-shrink-0" />
              <div>
                <h4 className="h6 fw-bold mb-1">Official Verification & Safety Notice</h4>
                <p className="small text-dark mb-0">
                  {emergencyData.disclaimer ||
                    'Emergency numbers and local dispatch protocols are based on official public records. Always verify contact details with local municipal authorities or your national embassy upon arrival.'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default EmergencyContacts;
