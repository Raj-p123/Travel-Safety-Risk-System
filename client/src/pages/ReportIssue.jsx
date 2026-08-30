import React, { useEffect, useState } from 'react';
import {
  FaBell,
  FaBuilding,
  FaCheckCircle,
  FaClock,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaHistory,
  FaInfoCircle,
  FaMapMarkedAlt,
  FaPaperPlane,
  FaRedo,
  FaRegComments,
  FaShieldAlt,
  FaTimesCircle,
  FaWrench
} from 'react-icons/fa';

import {
  getMyIssueReports,
  submitIssueReport
} from '../services/issueReportService';

const CATEGORIES = [
  {
    id: 'Incorrect risk information',
    label: 'Incorrect Risk Info',
    icon: FaShieldAlt,
    desc: 'Outdated or inaccurate safety score or category risk level'
  },
  {
    id: 'Incorrect destination information',
    label: 'Destination Data Issue',
    icon: FaMapMarkedAlt,
    desc: 'Wrong city name, geography, or country data'
  },
  {
    id: 'Incorrect alert',
    label: 'Incorrect Alert',
    icon: FaBell,
    desc: 'False, expired, or misplaced safety alert'
  },
  {
    id: 'Place/data issue',
    label: 'Place / POI Issue',
    icon: FaBuilding,
    desc: 'Inaccurate hotel, restaurant, transport, or attraction detail'
  },
  {
    id: 'Technical problem',
    label: 'Technical Problem',
    icon: FaWrench,
    desc: 'Bug, rendering glitch, or feature performance issue'
  }
];

const getStatusBadge = (status = 'Pending') => {
  switch (status) {
    case 'Resolved':
      return {
        className: 'badge bg-success-subtle text-success border border-success',
        icon: FaCheckCircle,
        label: 'Resolved'
      };
    case 'Reviewing':
      return {
        className: 'badge bg-primary-subtle text-primary border border-primary',
        icon: FaClock,
        label: 'Under Review'
      };
    case 'Rejected':
      return {
        className: 'badge bg-secondary-subtle text-secondary border border-secondary',
        icon: FaTimesCircle,
        label: 'Declined'
      };
    case 'Pending':
    default:
      return {
        className: 'badge bg-warning-subtle text-warning-emphasis border border-warning',
        icon: FaClock,
        label: 'Pending'
      };
  }
};

const ReportIssue = () => {
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [destination, setDestination] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [reports, setReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadReports = async () => {
    setIsLoadingReports(true);
    try {
      const data = await getMyIssueReports();
      setReports(data);
    } catch {
      setReports([]);
    } finally {
      setIsLoadingReports(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please provide a title for your report.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please provide a detailed description.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await submitIssueReport({
        category,
        title: title.trim(),
        description: description.trim(),
        destination: destination.trim()
      });

      setSuccessMsg(res.message || 'Your report has been submitted successfully.');
      setTitle('');
      setDescription('');
      setDestination('');
      await loadReports();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Failed to submit report. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="report-issue-page p-3 p-md-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-2 border-bottom">
        <div>
          <h2 className="fs-4 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
            <FaExclamationCircle className="text-primary" />
            Report an Issue & Data Feedback
          </h2>
          <p className="text-muted small mb-0">
            Help us maintain accurate, up-to-date travel safety intelligence by reporting errors, inaccurate advisories, or technical issues.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
          onClick={loadReports}
          disabled={isLoadingReports}
        >
          <FaRedo className={isLoadingReports ? 'fa-spin' : ''} />
          Refresh My Reports
        </button>
      </div>

      {/* Alerts */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center gap-2 py-2" role="alert">
          <FaCheckCircle className="text-success flex-shrink-0" />
          <div className="small">{successMsg}</div>
          <button
            type="button"
            className="btn-close py-2"
            onClick={() => setSuccessMsg('')}
            aria-label="Close"
          />
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger alert-dismissible fade show d-flex align-items-center gap-2 py-2" role="alert">
          <FaExclamationTriangle className="text-danger flex-shrink-0" />
          <div className="small">{errorMsg}</div>
          <button
            type="button"
            className="btn-close py-2"
            onClick={() => setErrorMsg('')}
            aria-label="Close"
          />
        </div>
      )}

      <div className="row g-4">
        {/* LEFT: Submission Form */}
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 h-100 bg-white">
            <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
              <FaPaperPlane className="text-primary" />
              <h3 className="fs-6 fw-bold mb-0">Submit New Issue Report</h3>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Category Picker */}
              <div className="mb-3">
                <label className="form-label small fw-bold text-secondary mb-2">
                  1. Select Category *
                </label>
                <div className="d-flex flex-column gap-2">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = category === cat.id;
                    return (
                      <label
                        key={cat.id}
                        className={`d-flex align-items-start gap-2 p-2 rounded-2 border cursor-pointer transition-all ${
                          isSelected
                            ? 'border-primary bg-primary-subtle text-primary'
                            : 'border-light-subtle bg-light text-dark'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        <input
                          type="radio"
                          name="category"
                          value={cat.id}
                          checked={isSelected}
                          onChange={() => setCategory(cat.id)}
                          className="form-check-input mt-1"
                        />
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center gap-2 small fw-bold">
                            <Icon />
                            {cat.label}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {cat.desc}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Destination (Optional) */}
              <div className="mb-3">
                <label htmlFor="report-destination" className="form-label small fw-bold text-secondary mb-1">
                  2. Relevant Destination (Optional)
                </label>
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light text-muted border-end-0">
                    <FaMapMarkedAlt />
                  </span>
                  <input
                    id="report-destination"
                    type="text"
                    className="form-control border-start-0"
                    placeholder="e.g. Delhi, Tokyo, Paris..."
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    maxLength={120}
                  />
                </div>
              </div>

              {/* Title */}
              <div className="mb-3">
                <label htmlFor="report-title" className="form-label small fw-bold text-secondary mb-1">
                  3. Summary Title *
                </label>
                <input
                  id="report-title"
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g. Risk score for Jaipur is outdated..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  required
                />
              </div>

              {/* Description */}
              <div className="mb-3">
                <label htmlFor="report-description" className="form-label small fw-bold text-secondary mb-1">
                  4. Detailed Description *
                </label>
                <textarea
                  id="report-description"
                  className="form-control form-control-sm"
                  rows="4"
                  placeholder="Please provide details, official links, or evidence regarding the inaccurate information or problem..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  required
                />
                <div className="d-flex justify-content-end text-muted" style={{ fontSize: '0.72rem' }}>
                  {description.length}/2000
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2 fw-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                    Submitting Report...
                  </>
                ) : (
                  <>
                    <FaPaperPlane />
                    Submit Report
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: User Submitted Reports */}
        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 h-100 bg-white">
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <FaHistory className="text-primary" />
                <h3 className="fs-6 fw-bold mb-0">My Submitted Reports</h3>
              </div>
              <span className="badge bg-light text-dark border">
                {reports.length} Total
              </span>
            </div>

            {isLoadingReports ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary spinner-border-sm mb-2" role="status" />
                <div className="text-muted small">Loading your reports...</div>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <FaInfoCircle className="fs-3 text-muted mb-2 opacity-50" />
                <p className="small mb-0">You haven't submitted any issue reports yet.</p>
                <p className="small text-secondary">
                  If you notice inaccurate safety data or technical issues, use the form on the left to notify our team.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3 overflow-auto" style={{ maxHeight: '680px' }}>
                {reports.map((r) => {
                  const badge = getStatusBadge(r.status);
                  const BadgeIcon = badge.icon;
                  const formattedDate = new Date(r.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  });

                  return (
                    <div
                      key={r.id || r._id}
                      className="border rounded-3 p-3 bg-light-subtle transition-all hover-shadow-sm"
                    >
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <span className="badge bg-secondary-subtle text-secondary-emphasis border me-2" style={{ fontSize: '0.72rem' }}>
                            {r.category}
                          </span>
                          {r.destination && (
                            <span className="badge bg-info-subtle text-info-emphasis border me-2" style={{ fontSize: '0.72rem' }}>
                              📍 {r.destination}
                            </span>
                          )}
                        </div>

                        <div className="d-flex align-items-center gap-2">
                          <span className={`${badge.className} d-inline-flex align-items-center gap-1`} style={{ fontSize: '0.75rem', padding: '3px 8px' }}>
                            <BadgeIcon style={{ fontSize: '0.7rem' }} />
                            {badge.label}
                          </span>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {formattedDate}
                          </span>
                        </div>
                      </div>

                      <h4 className="fs-6 fw-bold text-dark mb-1">{r.title}</h4>
                      <p className="text-muted small mb-2 text-break" style={{ lineHeight: '1.45' }}>
                        {r.description}
                      </p>

                      {/* Admin Response Section */}
                      {r.adminNotes ? (
                        <div className="p-2 mt-2 rounded-2 bg-white border border-primary-subtle">
                          <div className="d-flex align-items-center gap-1 text-primary small fw-bold mb-1">
                            <FaRegComments />
                            Admin Intelligence Response:
                          </div>
                          <p className="text-dark small mb-0 fst-italic">
                            "{r.adminNotes}"
                          </p>
                        </div>
                      ) : r.status === 'Pending' ? (
                        <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                          ⏳ Awaiting safety intelligence review.
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportIssue;
