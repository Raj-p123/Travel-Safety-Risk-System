import React, { useEffect, useMemo, useState } from 'react';
import {
  FaArrowUp,
  FaBell,
  FaBookmark,
  FaBuilding,
  FaCalendarAlt,
  FaCheck,
  FaCheckCircle,
  FaChevronRight,
  FaCity,
  FaClock,
  FaCloudSun,
  FaDatabase,
  FaEdit,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaEye,
  FaEyeSlash,
  FaFilter,
  FaGlobeAmericas,
  FaHeart,
  FaHistory,
  FaKey,
  FaLayerGroup,
  FaMapMarkedAlt,
  FaMicrochip,
  FaPlane,
  FaPlus,
  FaRedo,
  FaRegCalendarAlt,
  FaRegComments,
  FaSearch,
  FaServer,
  FaShieldAlt,
  FaSync,
  FaTimes,
  FaTimesCircle,
  FaToggleOff,
  FaToggleOn,
  FaTrashAlt,
  FaUserCheck,
  FaUsers,
  FaUserShield
} from 'react-icons/fa';

import {
  createAdminAlert,
  deleteAdminAlert,
  getAdminAlerts,
  getAdminDestinationsMonitoring,
  getAdminOverview,
  getAdminReports,
  getAdminTrips,
  getAdminUsers,
  updateAdminAlert
} from '../services/adminService';
import {
  getAdminIssueReports,
  updateAdminIssueReport
} from '../services/issueReportService';

const ALERT_CATEGORIES = [
  'Weather',
  'Health',
  'Security',
  'Political',
  'Natural Disaster'
];

const ALERT_SEVERITIES = ['Low', 'Moderate', 'High'];

/* --- COMPACT SVG CHARTS --- */

// 1. User Growth Chart (Pure SVG)
const UserGrowthChart = ({ data = [] }) => {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-4 text-muted small">
        Not enough historical registration data yet.
      </div>
    );
  }

  const height = 120;
  const width = 360;
  const padding = 20;

  const maxVal = Math.max(...data.map((d) => d.count), 5);
  const points = data.map((d, index) => {
    const x = padding + (index / Math.max(data.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - (d.count / maxVal) * (height - padding * 2);
    return { x, y, ...d };
  });

  const pathD = points.length === 1
    ? `M ${points[0].x} ${points[0].y} L ${width - padding} ${points[0].y}`
    : points.reduce((acc, curr, idx) => `${acc} ${idx === 0 ? 'M' : 'L'} ${curr.x} ${curr.y}`, '');

  const areaD = points.length === 1
    ? `M ${points[0].x} ${points[0].y} L ${width - padding} ${points[0].y} L ${width - padding} ${height - padding} L ${points[0].x} ${height - padding} Z`
    : `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  return (
    <div className="admin-chart-card p-3 bg-white border rounded-3">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="small fw-bold text-dark">Traveler Registrations</span>
        <span className="badge bg-primary-subtle text-primary">Cumulative</span>
      </div>
      <svg className="w-100" height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="userGrad" x1="0%" x2="0%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line stroke="#e2e8f0" strokeDasharray="3 3" x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} />
        <path d={areaD} fill="url(#userGrad)" />
        <path d={pathD} fill="none" stroke="#2563eb" strokeLinecap="round" strokeWidth="2.5" />
        {points.map((p, idx) => (
          <circle
            cx={p.x}
            cy={p.y}
            fill="#2563eb"
            key={idx}
            r="3.5"
            stroke="#ffffff"
            strokeWidth="1.5"
          >
            <title>{`${p.date}: ${p.count} users`}</title>
          </circle>
        ))}
      </svg>
      <div className="d-flex justify-content-between text-muted small mt-1">
        <span>{data[0]?.date || 'Start'}</span>
        <span>{data[data.length - 1]?.date || 'Current'}</span>
      </div>
    </div>
  );
};

// 2. Risk Distribution Bar Meter
const RiskDistributionMeter = ({ distribution = {} }) => {
  const low = distribution.Low || 0;
  const moderate = distribution.Moderate || 0;
  const high = distribution.High || 0;
  const total = Math.max(low + moderate + high, 1);

  const lowPct = Math.round((low / total) * 100);
  const modPct = Math.round((moderate / total) * 100);
  const highPct = Math.round((high / total) * 100);

  return (
    <div className="admin-chart-card p-3 bg-white border rounded-3 h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="small fw-bold text-dark">Monitored Risk Profile</span>
          <span className="badge bg-light text-secondary border">{total} Total</span>
        </div>
        <div className="progress mb-3" style={{ height: '12px', borderRadius: '6px' }}>
          <div className="progress-bar bg-success" style={{ width: `${lowPct}%` }} title={`Low Risk: ${low}`} />
          <div className="progress-bar bg-warning" style={{ width: `${modPct}%` }} title={`Moderate Risk: ${moderate}`} />
          <div className="progress-bar bg-danger" style={{ width: `${highPct}%` }} title={`High Risk: ${high}`} />
        </div>
      </div>
      <div className="row g-2 text-center small">
        <div className="col-4">
          <div className="p-1 rounded bg-success-subtle border border-success-subtle">
            <span className="d-block text-success fw-bold">{low}</span>
            <span className="text-muted" style={{ fontSize: '11px' }}>Low</span>
          </div>
        </div>
        <div className="col-4">
          <div className="p-1 rounded bg-warning-subtle border border-warning-subtle">
            <span className="d-block text-warning fw-bold">{moderate}</span>
            <span className="text-muted" style={{ fontSize: '11px' }}>Moderate</span>
          </div>
        </div>
        <div className="col-4">
          <div className="p-1 rounded bg-danger-subtle border border-danger-subtle">
            <span className="d-block text-danger fw-bold">{high}</span>
            <span className="text-muted" style={{ fontSize: '11px' }}>High</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. Trips Status Mini Breakdown
const TripsStatusCard = ({ tripsByStatus = {} }) => {
  const active = tripsByStatus.Active || 0;
  const upcoming = tripsByStatus.Upcoming || 0;
  const completed = tripsByStatus.Completed || 0;
  const total = active + upcoming + completed;

  return (
    <div className="admin-chart-card p-3 bg-white border rounded-3 h-100 d-flex flex-column justify-content-between">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="small fw-bold text-dark">Trip Operations Status</span>
        <span className="badge bg-primary text-white">{total} Registered</span>
      </div>
      <div className="row g-2 text-center small mt-1">
        <div className="col-4">
          <div className="p-2 border rounded-3 bg-light">
            <span className="fs-5 fw-bold text-success d-block">{active}</span>
            <span className="text-muted small">Active</span>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 border rounded-3 bg-light">
            <span className="fs-5 fw-bold text-primary d-block">{upcoming}</span>
            <span className="text-muted small">Upcoming</span>
          </div>
        </div>
        <div className="col-4">
          <div className="p-2 border rounded-3 bg-light">
            <span className="fs-5 fw-bold text-secondary d-block">{completed}</span>
            <span className="text-muted small">Completed</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. Alerts by Category Visual
const AlertsBreakdownCard = ({ byCategory = {} }) => {
  const catEntries = Object.entries(byCategory);
  return (
    <div className="admin-chart-card p-3 bg-white border rounded-3 h-100">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="small fw-bold text-dark">Safety Alerts by Category</span>
        <span className="badge bg-danger-subtle text-danger">Active Broadcasts</span>
      </div>
      {catEntries.length === 0 ? (
        <div className="text-muted small py-3 text-center">No active categorical alerts.</div>
      ) : (
        <div className="space-y-2">
          {catEntries.slice(0, 4).map(([cat, count]) => (
            <div className="mb-2" key={cat}>
              <div className="d-flex justify-content-between small mb-1">
                <span className="text-secondary">{cat}</span>
                <strong>{count}</strong>
              </div>
              <div className="progress" style={{ height: '6px' }}>
                <div className="progress-bar bg-danger" style={{ width: `${Math.min(count * 20, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* --- MAIN ADMIN DASHBOARD COMPONENT --- */

const AdminDashboard = () => {
  const [adminSection, setAdminSection] = useState('dashboard');
  const [overviewData, setOverviewData] = useState(null);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // User Management State
  const [usersList, setUsersList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Trip Management State
  const [tripsList, setTripsList] = useState([]);
  const [tripSearch, setTripSearch] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState('ALL');
  const [isLoadingTrips, setIsLoadingTrips] = useState(false);

  // Safety Alerts State
  const [alertsList, setAlertsList] = useState([]);
  const [alertSearch, setAlertSearch] = useState('');
  const [alertCategoryFilter, setAlertCategoryFilter] = useState('ALL');
  const [alertSeverityFilter, setAlertSeverityFilter] = useState('ALL');
  const [alertStatusFilter, setAlertStatusFilter] = useState('ALL');
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);

  // Destination & Risk Monitoring State
  const [destinationsMonitoringList, setDestinationsMonitoringList] = useState([]);
  const [destinationSearch, setDestinationSearch] = useState('');
  const [destinationRiskFilter, setDestinationRiskFilter] = useState('ALL');
  const [isLoadingDestinations, setIsLoadingDestinations] = useState(false);

  // Reports & Analytics State
  const [reportsData, setReportsData] = useState(null);
  const [reportsTimeframe, setReportsTimeframe] = useState('ALL');
  const [reportsMetricTab, setReportsMetricTab] = useState('users');
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  // User Issue Reports State
  const [userReportsData, setUserReportsData] = useState({
    reports: [],
    stats: { total: 0, pending: 0, reviewing: 0, resolved: 0, rejected: 0 }
  });
  const [userReportStatusFilter, setUserReportStatusFilter] = useState('ALL');
  const [userReportCategoryFilter, setUserReportCategoryFilter] = useState('ALL');
  const [userReportSearch, setUserReportSearch] = useState('');
  const [isLoadingUserReports, setIsLoadingUserReports] = useState(false);
  const [selectedUserReport, setSelectedUserReport] = useState(null);
  const [reportReviewStatus, setReportReviewStatus] = useState('Pending');
  const [reportReviewNotes, setReportReviewNotes] = useState('');
  const [isSavingReportReview, setIsSavingReportReview] = useState(false);

  // Alert Form Modal State
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [editingAlertId, setEditingAlertId] = useState(null);
  const [isSubmittingAlert, setIsSubmittingAlert] = useState(false);
  const [alertForm, setAlertForm] = useState({
    title: '',
    description: '',
    advice: '',
    category: 'Weather',
    severity: 'Moderate',
    destination: '',
    source: 'Official Safety Intelligence',
    date: new Date().toISOString().split('T')[0],
    status: 'Active'
  });

  const notifySuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  const loadOverview = async () => {
    setIsLoadingOverview(true);
    setError('');
    try {
      const data = await getAdminOverview();
      setOverviewData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load administration telemetry.');
    } finally {
      setIsLoadingOverview(false);
    }
  };

  const loadUserReports = async () => {
    setIsLoadingUserReports(true);
    try {
      const data = await getAdminIssueReports({
        status: userReportStatusFilter,
        category: userReportCategoryFilter,
        search: userReportSearch
      });
      setUserReportsData(
        data || {
          reports: [],
          stats: { total: 0, pending: 0, reviewing: 0, resolved: 0, rejected: 0 }
        }
      );
    } catch {
      setError('Unable to load user issue reports.');
    } finally {
      setIsLoadingUserReports(false);
    }
  };

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const data = await getAdminUsers({ search: userSearch });
      setUsersList(data.users || []);
    } catch {
      setError('Unable to load users.');
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const loadTrips = async () => {
    setIsLoadingTrips(true);
    try {
      const data = await getAdminTrips({
        search: tripSearch,
        status: tripStatusFilter
      });
      setTripsList(data.trips || []);
    } catch {
      setError('Unable to load trips.');
    } finally {
      setIsLoadingTrips(false);
    }
  };

  const loadAlerts = async () => {
    setIsLoadingAlerts(true);
    try {
      const data = await getAdminAlerts({
        search: alertSearch,
        category: alertCategoryFilter,
        severity: alertSeverityFilter,
        status: alertStatusFilter
      });
      setAlertsList(data.alerts || []);
    } catch {
      setError('Unable to load alerts.');
    } finally {
      setIsLoadingAlerts(false);
    }
  };

  const loadDestinationsMonitoring = async () => {
    setIsLoadingDestinations(true);
    try {
      const data = await getAdminDestinationsMonitoring({
        search: destinationSearch,
        riskLevel: destinationRiskFilter
      });
      setDestinationsMonitoringList(data.destinations || []);
    } catch {
      setError('Unable to load destination risk telemetry.');
    } finally {
      setIsLoadingDestinations(false);
    }
  };

  const loadReports = async () => {
    setIsLoadingReports(true);
    try {
      const data = await getAdminReports({ timeframe: reportsTimeframe });
      setReportsData(data);
    } catch {
      setError('Unable to load analytics reports.');
    } finally {
      setIsLoadingReports(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (adminSection === 'users') loadUsers();
    if (adminSection === 'trips') loadTrips();
    if (adminSection === 'alerts') loadAlerts();
    if (adminSection === 'risk') loadDestinationsMonitoring();
    if (adminSection === 'reports') loadReports();
    if (adminSection === 'user-reports') loadUserReports();
  }, [
    adminSection,
    alertCategoryFilter,
    alertSeverityFilter,
    alertStatusFilter,
    destinationRiskFilter,
    reportsTimeframe,
    userReportStatusFilter,
    userReportCategoryFilter
  ]);

  const handleOpenReviewReport = (report) => {
    setSelectedUserReport(report);
    setReportReviewStatus(report.status || 'Pending');
    setReportReviewNotes(report.adminNotes || '');
  };

  const handleSaveReportReview = async (e) => {
    e.preventDefault();
    if (!selectedUserReport) return;

    setIsSavingReportReview(true);
    try {
      await updateAdminIssueReport(selectedUserReport.id || selectedUserReport._id, {
        status: reportReviewStatus,
        adminNotes: reportReviewNotes
      });
      notifySuccess(`Report status updated to ${reportReviewStatus}.`);
      setSelectedUserReport(null);
      await loadUserReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update issue report.');
    } finally {
      setIsSavingReportReview(false);
    }
  };

  const handleOpenCreateAlert = () => {
    setEditingAlertId(null);
    setAlertForm({
      title: '',
      description: '',
      advice: '',
      category: 'Weather',
      severity: 'Moderate',
      destination: '',
      source: 'Official Safety Intelligence',
      date: new Date().toISOString().split('T')[0],
      status: 'Active'
    });
    setShowAlertModal(true);
  };

  const handleOpenEditAlert = (alert) => {
    setEditingAlertId(alert.id);
    const dateFormatted = alert.issuedAt
      ? new Date(alert.issuedAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0];

    setAlertForm({
      title: alert.title,
      description: alert.description,
      advice: alert.advice || '',
      category: alert.category || 'Security',
      severity: alert.severity || 'Moderate',
      destination: alert.destination || 'Global',
      source: alert.source || 'Official Safety Intelligence',
      date: dateFormatted,
      status: alert.status || 'Active'
    });
    setShowAlertModal(true);
  };

  const handleToggleAlertStatus = async (alert) => {
    const nextStatus = alert.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateAdminAlert(alert.id, { status: nextStatus, isActive: nextStatus === 'Active' });
      notifySuccess(`Alert status updated to ${nextStatus}.`);
      setAlertsList((prev) =>
        prev.map((a) => (a.id === alert.id ? { ...a, status: nextStatus } : a))
      );
      loadOverview();
    } catch {
      setError('Unable to update alert status.');
    }
  };

  const handleSaveAlert = async (e) => {
    e.preventDefault();
    if (!alertForm.title.trim() || !alertForm.description.trim()) {
      setError('Alert title and description are required.');
      return;
    }

    setIsSubmittingAlert(true);
    setError('');

    try {
      const payload = {
        title: alertForm.title,
        description: alertForm.description,
        advice: alertForm.advice,
        category: alertForm.category,
        severity: alertForm.severity,
        destination: alertForm.destination || 'Global',
        source: alertForm.source || 'Official Safety Intelligence',
        issuedAt: alertForm.date,
        status: alertForm.status,
        isActive: alertForm.status === 'Active'
      };

      if (editingAlertId) {
        await updateAdminAlert(editingAlertId, payload);
        notifySuccess('Safety alert updated.');
      } else {
        await createAdminAlert(payload);
        notifySuccess('Safety alert broadcasted and saved to database.');
      }

      setShowAlertModal(false);
      loadAlerts();
      loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save alert.');
    } finally {
      setIsSubmittingAlert(false);
    }
  };

  const handleDeleteAlert = async (alertId, title) => {
    if (!window.confirm(`Delete safety alert "${title}" from the database?`)) return;

    try {
      await deleteAdminAlert(alertId);
      notifySuccess(`Deleted safety alert "${title}".`);
      setAlertsList((prev) => prev.filter((a) => a.id !== alertId));
      loadOverview();
    } catch {
      setError('Unable to delete alert.');
    }
  };

  const metrics = overviewData?.metrics || {};
  const systemStatus = overviewData?.systemStatus || {};
  const charts = overviewData?.charts || {};
  const monitored = overviewData?.monitoredDestinations || [];
  const topSearches = overviewData?.topSearchedDestinations || [];
  const recent = overviewData?.recentActivity || {};

  return (
    <div className="admin-console-wrapper p-3 p-md-4">
      {/* 1. DISTINCT ADMIN COMMAND CONSOLE HEADER */}
      <div className="admin-console-header d-flex flex-wrap justify-content-between align-items-center gap-3 p-3 bg-dark text-white rounded-3 shadow-sm mb-4">
        <div className="d-flex align-items-center gap-3">
          <div className="p-3 bg-danger text-white rounded-3 fs-4">
            <FaUserShield />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <h1 className="h4 fw-bold text-white mb-0">SafeRoute Administration Console</h1>
              <span className="badge bg-danger">ADMIN MODE</span>
              <span className="badge bg-success d-inline-flex align-items-center gap-1">
                <span className="p-1 rounded-circle bg-white" style={{ width: '6px', height: '6px' }} /> Live Telemetry
              </span>
            </div>
            <p className="text-secondary small mb-0 mt-1">
              Global threat monitoring, travel operations governance, user management, and safety advisory dispatch.
            </p>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            className="btn btn-outline-light btn-sm d-inline-flex align-items-center gap-1"
            disabled={isLoadingOverview}
            onClick={() => {
              loadOverview();
              if (adminSection === 'users') loadUsers();
              if (adminSection === 'trips') loadTrips();
              if (adminSection === 'alerts') loadAlerts();
            }}
            type="button"
          >
            <FaSync className={isLoadingOverview ? 'fa-spin' : ''} /> Refresh
          </button>
          <button
            className="btn btn-danger btn-sm d-inline-flex align-items-center gap-1"
            onClick={handleOpenCreateAlert}
            type="button"
          >
            <FaPlus /> Broadcast Alert
          </button>
        </div>
      </div>

      {/* FEEDBACK ALERTS */}
      {successMessage && (
        <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3">
          <FaCheckCircle className="text-success" />
          <span>{successMessage}</span>
        </div>
      )}
      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {/* 2. TOP KPI BAR: 5 REQUIRED METRICS */}
      <div className="row g-3 mb-4">
        {/* Total Users */}
        <div className="col">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 h-100 border-start border-4 ${adminSection === 'users' ? 'border-primary bg-primary-subtle' : 'border-primary bg-white'}`}
            onClick={() => setAdminSection('users')}
            style={{ cursor: 'pointer', minWidth: '170px' }}
          >
            <div className="d-flex justify-content-between align-items-center text-muted small mb-1">
              <span className="fw-bold">TOTAL USERS</span>
              <FaUsers className="text-primary fs-5" />
            </div>
            <div className="fs-3 fw-bold text-dark">{metrics.totalUsers ?? '...'}</div>
            <small className="text-muted">Registered travelers</small>
          </div>
        </div>

        {/* Active Trips */}
        <div className="col">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 h-100 border-start border-4 ${adminSection === 'trips' ? 'border-success bg-success-subtle' : 'border-success bg-white'}`}
            onClick={() => setAdminSection('trips')}
            style={{ cursor: 'pointer', minWidth: '170px' }}
          >
            <div className="d-flex justify-content-between align-items-center text-muted small mb-1">
              <span className="fw-bold">ACTIVE TRIPS</span>
              <FaPlane className="text-success fs-5" />
            </div>
            <div className="fs-3 fw-bold text-success">
              {metrics.activeTrips ?? '...'}
              <span className="fs-6 fw-normal text-muted ms-1">/ {metrics.totalTrips ?? 0}</span>
            </div>
            <small className="text-muted">Live itineraries</small>
          </div>
        </div>

        {/* Destinations Searched */}
        <div className="col">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 h-100 border-start border-4 ${adminSection === 'reports' ? 'border-info bg-info-subtle' : 'border-info bg-white'}`}
            onClick={() => setAdminSection('reports')}
            style={{ cursor: 'pointer', minWidth: '170px' }}
          >
            <div className="d-flex justify-content-between align-items-center text-muted small mb-1">
              <span className="fw-bold">DESTINATIONS</span>
              <FaSearch className="text-info fs-5" />
            </div>
            <div className="fs-3 fw-bold text-dark">{metrics.destinationsSearched ?? '...'}</div>
            <small className="text-muted">Search telemetry queries</small>
          </div>
        </div>

        {/* Active Alerts */}
        <div className="col">
          <div
            className={`card border-0 shadow-sm rounded-3 p-3 h-100 border-start border-4 ${adminSection === 'alerts' ? 'border-danger bg-danger-subtle' : 'border-danger bg-white'}`}
            onClick={() => setAdminSection('alerts')}
            style={{ cursor: 'pointer', minWidth: '170px' }}
          >
            <div className="d-flex justify-content-between align-items-center text-muted small mb-1">
              <span className="fw-bold">ACTIVE ALERTS</span>
              <FaExclamationTriangle className="text-danger fs-5" />
            </div>
            <div className="fs-3 fw-bold text-danger">
              {metrics.activeAlerts ?? '...'}
              <span className="fs-6 fw-normal text-muted ms-1">/ {metrics.totalAlerts ?? 0}</span>
            </div>
            <small className="text-muted">Broadcast advisories</small>
          </div>
        </div>

        {/* Saved Places */}
        <div className="col">
          <div
            className="card border-0 shadow-sm rounded-3 p-3 h-100 border-start border-warning border-4 bg-white"
            style={{ minWidth: '170px' }}
          >
            <div className="d-flex justify-content-between align-items-center text-muted small mb-1">
              <span className="fw-bold">SAVED PLACES</span>
              <FaBookmark className="text-warning fs-5" />
            </div>
            <div className="fs-3 fw-bold text-dark">{metrics.totalSavedPlaces ?? '...'}</div>
            <small className="text-muted">Attraction bookmarks</small>
          </div>
        </div>
      </div>

      {/* 3. DEDICATED ADMIN NAVIGATION TOOLBAR */}
      <div className="admin-nav-bar d-flex flex-wrap gap-2 mb-4 p-2 bg-white border rounded-3 shadow-sm">
        <button
          className={`btn btn-sm ${adminSection === 'dashboard' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('dashboard')}
          type="button"
        >
          <FaLayerGroup className="me-1" /> Dashboard Overview
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'users' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('users')}
          type="button"
        >
          <FaUsers className="me-1" /> User Management
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'trips' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('trips')}
          type="button"
        >
          <FaPlane className="me-1" /> Trip Management
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'alerts' ? 'btn-danger' : 'btn-light border'}`}
          onClick={() => setAdminSection('alerts')}
          type="button"
        >
          <FaExclamationTriangle className="me-1" /> Safety Alert Management
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'risk' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('risk')}
          type="button"
        >
          <FaShieldAlt className="me-1" /> Destination & Risk Monitoring
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'reports' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('reports')}
          type="button"
        >
          <FaHistory className="me-1" /> Reports & Analytics
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'user-reports' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('user-reports')}
          type="button"
        >
          <FaRegComments className="me-1" /> User Reports {userReportsData?.stats?.pending > 0 && (
            <span className="badge bg-warning text-dark ms-1">{userReportsData.stats.pending}</span>
          )}
        </button>
        <button
          className={`btn btn-sm ${adminSection === 'system' ? 'btn-primary' : 'btn-light border'}`}
          onClick={() => setAdminSection('system')}
          type="button"
        >
          <FaServer className="me-1" /> System & API Status
        </button>
      </div>

      {/* 4. SECTION CONTENT */}

      {/* SECTION A: DASHBOARD OVERVIEW + COMPACT CHARTS */}
      {adminSection === 'dashboard' && (
        <div className="row g-4">
          {/* Chart 1: User Growth */}
          <div className="col-lg-6">
            <UserGrowthChart data={charts.userGrowth} />
          </div>

          {/* Chart 2: Monitored Risk Distribution */}
          <div className="col-lg-6">
            <RiskDistributionMeter distribution={charts.riskDistribution} />
          </div>

          {/* Chart 3: Trips Status */}
          <div className="col-lg-6">
            <TripsStatusCard tripsByStatus={charts.tripsByStatus} />
          </div>

          {/* Chart 4: Alerts Breakdown */}
          <div className="col-lg-6">
            <AlertsBreakdownCard byCategory={charts.alertsByCategory} />
          </div>

          {/* Live Recent Activity Grid */}
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <FaPlane className="text-success" /> Live Traveler Operations Stream
                </h3>
                <button className="btn btn-sm btn-link text-decoration-none p-0" onClick={() => setAdminSection('trips')} type="button">
                  Manage Trips →
                </button>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Destination</th>
                      <th>Traveler</th>
                      <th>Dates</th>
                      <th>Places</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.trips?.length === 0 ? (
                      <tr><td className="text-center text-muted py-3" colSpan="5">No active itineraries.</td></tr>
                    ) : (
                      recent.trips?.map((t) => (
                        <tr key={t.id}>
                          <td><strong>{t.destination}</strong></td>
                          <td>
                            <div>{t.userName}</div>
                            <small className="text-muted">{t.userEmail}</small>
                          </td>
                          <td>{t.startDate} → {t.endDate}</td>
                          <td><span className="badge bg-light text-dark border">{t.placesCount}</span></td>
                          <td>
                            <span className={`badge ${t.status === 'Active' ? 'bg-success' : t.status === 'Upcoming' ? 'bg-primary' : 'bg-secondary'}`}>
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* System Quick Diagnostics */}
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
              <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                <FaServer className="text-primary" /> API & Engine Health
              </h3>

              <div className="list-group list-group-flush small">
                <div className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                  <span className="d-flex align-items-center gap-2"><FaDatabase className="text-primary" /> MongoDB Database</span>
                  <span className="badge bg-success">{systemStatus.database || 'Operational'}</span>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                  <span className="d-flex align-items-center gap-2"><FaCloudSun className="text-warning" /> OpenWeather API</span>
                  <span className={`badge ${systemStatus.openWeatherApi === 'Connected' ? 'bg-success' : 'bg-warning text-dark'}`}>
                    {systemStatus.openWeatherApi || 'Connected'}
                  </span>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                  <span className="d-flex align-items-center gap-2"><FaGlobeAmericas className="text-info" /> OpenStreetMap POI</span>
                  <span className="badge bg-success">{systemStatus.osmService || 'Connected'}</span>
                </div>
                <div className="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                  <span className="d-flex align-items-center gap-2"><FaShieldAlt className="text-danger" /> Risk Calculation Engine</span>
                  <span className="badge bg-success">{systemStatus.riskEngine || 'Operational'}</span>
                </div>
              </div>

              <div className="p-2 bg-light rounded-3 mt-3 text-muted" style={{ fontSize: '11px' }}>
                <div><strong>Node Runtime:</strong> {systemStatus.nodeVersion || 'v20.x'}</div>
                <div><strong>Server Uptime:</strong> {systemStatus.uptimeSeconds || 0} seconds</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: USER MANAGEMENT */}
      {adminSection === 'users' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h3 className="h6 fw-bold text-dark mb-0">Platform User Directory & Role Governance</h3>
              <small className="text-muted">Manage authenticated user accounts, traveler roles, and trip volume.</small>
            </div>
          </div>

          <div className="input-group input-group-sm mb-3" style={{ maxWidth: '360px' }}>
            <input
              className="form-control"
              onChange={(e) => setUserSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadUsers(); }}
              placeholder="Search by name, email, or country..."
              type="search"
              value={userSearch}
            />
            <button className="btn btn-primary" onClick={loadUsers} type="button">Search</button>
          </div>

          {isLoadingUsers ? (
            <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Traveler Name</th>
                    <th>Email Address</th>
                    <th>Assigned Role</th>
                    <th>Origin Country</th>
                    <th>Registration Date</th>
                    <th>Trips Planned</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${u.role === 'admin' ? 'bg-danger' : 'bg-primary'}`}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td>{u.country || 'India'}</td>
                      <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td><span className="badge bg-light text-dark border">{u.tripsCount} trips</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION C: TRIP MANAGEMENT */}
      {adminSection === 'trips' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h3 className="h6 fw-bold text-dark mb-0">Travel Itineraries & Operations Audit</h3>
              <small className="text-muted">Audit travel dates, destinations, and selected POI services.</small>
            </div>
          </div>

          <div className="row g-2 align-items-center mb-3">
            <div className="col-md-5">
              <div className="input-group input-group-sm">
                <input
                  className="form-control"
                  onChange={(e) => setTripSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') loadTrips(); }}
                  placeholder="Search destination..."
                  type="search"
                  value={tripSearch}
                />
                <button className="btn btn-primary" onClick={loadTrips} type="button">Filter</button>
              </div>
            </div>
            <div className="col-md-7 text-md-end">
              <select
                className="form-select form-select-sm w-auto d-inline-block"
                onChange={(e) => { setTripStatusFilter(e.target.value); }}
                value={tripStatusFilter}
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {isLoadingTrips ? (
            <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Destination</th>
                    <th>Traveler</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Attractions</th>
                    <th>Hotel & Transit</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tripsList.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.destination}</strong></td>
                      <td>
                        <div>{t.user?.name}</div>
                        <small className="text-muted">{t.user?.email}</small>
                      </td>
                      <td>{t.startDate}</td>
                      <td>{t.endDate}</td>
                      <td><span className="badge bg-light text-dark border">{t.placesCount} selected</span></td>
                      <td>
                        <small className="text-muted">
                          {t.hotelName || 'None'} · {t.transportName || 'Transit'}
                        </small>
                      </td>
                      <td>
                        <span className={`badge ${t.status === 'Active' ? 'bg-success' : t.status === 'Upcoming' ? 'bg-primary' : 'bg-secondary'}`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION D: SAFETY ALERT MANAGEMENT (CRUD) */}
      {adminSection === 'alerts' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h3 className="h6 fw-bold text-dark mb-0">Safety Alert Management & Broadcast Center</h3>
              <small className="text-muted">
                Create, edit, toggle, and delete emergency advisories. Active alerts display on traveler Risk Dashboards.
              </small>
            </div>
            <button className="btn btn-danger btn-sm d-inline-flex align-items-center gap-1" onClick={handleOpenCreateAlert} type="button">
              <FaPlus /> Create Safety Alert
            </button>
          </div>

          <div className="row g-2 align-items-center mb-3">
            <div className="col-md-4">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
                <input
                  className="form-control"
                  onChange={(e) => setAlertSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') loadAlerts(); }}
                  placeholder="Search alert, destination, or keyword..."
                  type="search"
                  value={alertSearch}
                />
                <button className="btn btn-outline-secondary" onClick={loadAlerts} type="button">Search</button>
              </div>
            </div>

            <div className="col-md-8 d-flex flex-wrap justify-content-md-end gap-2">
              <select
                className="form-select form-select-sm w-auto"
                onChange={(e) => setAlertCategoryFilter(e.target.value)}
                value={alertCategoryFilter}
              >
                <option value="ALL">All Categories</option>
                {ALERT_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>

              <select
                className="form-select form-select-sm w-auto"
                onChange={(e) => setAlertSeverityFilter(e.target.value)}
                value={alertSeverityFilter}
              >
                <option value="ALL">All Severities</option>
                {ALERT_SEVERITIES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>

              <select
                className="form-select form-select-sm w-auto"
                onChange={(e) => setAlertStatusFilter(e.target.value)}
                value={alertStatusFilter}
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
              </select>
            </div>
          </div>

          {isLoadingAlerts ? (
            <div className="text-center py-4"><div className="spinner-border text-danger" /></div>
          ) : alertsList.length === 0 ? (
            <div className="dashboard-empty-state text-center py-4">
              <p className="text-muted mb-2">No safety advisories matching filters.</p>
              <button className="btn btn-sm btn-outline-danger" onClick={handleOpenCreateAlert} type="button">
                Create Safety Alert Now
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Alert Title & Details</th>
                    <th>Destination</th>
                    <th>Category</th>
                    <th>Severity</th>
                    <th>Source & Date</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {alertsList.map((alert) => (
                    <tr key={alert.id}>
                      <td>
                        <strong>{alert.title}</strong>
                        <p className="text-muted mb-1 text-truncate" style={{ maxWidth: '280px' }}>
                          {alert.description}
                        </p>
                        {alert.advice && (
                          <div className="small text-primary fst-italic">
                            Protocol: {alert.advice}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          <FaCity className="me-1 text-muted" /> {alert.destination}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${alert.category === 'Weather' ? 'bg-info text-dark' : alert.category === 'Health' ? 'bg-success' : alert.category === 'Security' ? 'bg-warning text-dark' : alert.category === 'Natural Disaster' ? 'bg-danger' : 'bg-primary'}`}>
                          {alert.category}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${alert.severity === 'High' || alert.severity === 'Critical' ? 'bg-danger' : alert.severity === 'Moderate' ? 'bg-warning text-dark' : 'bg-success'}`}>
                          {alert.severity}
                        </span>
                      </td>
                      <td>
                        <div><small className="fw-semibold">{alert.source || 'Official Advisory'}</small></div>
                        <small className="text-muted">{new Date(alert.issuedAt).toLocaleDateString()}</small>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm border-0 d-inline-flex align-items-center gap-1 ${alert.status === 'Active' ? 'text-success' : 'text-secondary'}`}
                          onClick={() => handleToggleAlertStatus(alert)}
                          title={`Click to mark ${alert.status === 'Active' ? 'Inactive' : 'Active'}`}
                          type="button"
                        >
                          {alert.status === 'Active' ? <FaToggleOn className="fs-5" /> : <FaToggleOff className="fs-5" />}
                          <span className={`badge ${alert.status === 'Active' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                            {alert.status}
                          </span>
                        </button>
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <button
                            aria-label="Edit alert"
                            className="btn btn-outline-secondary"
                            onClick={() => handleOpenEditAlert(alert)}
                            title="Edit Alert"
                            type="button"
                          >
                            <FaEdit />
                          </button>
                          <button
                            aria-label="Delete alert"
                            className="btn btn-outline-danger"
                            onClick={() => handleDeleteAlert(alert.id, alert.title)}
                            title="Delete Alert"
                            type="button"
                          >
                            <FaTrashAlt />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION E: DESTINATION & RISK MONITORING */}
      {adminSection === 'risk' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h3 className="h6 fw-bold text-dark mb-0">Destination Risk Telemetry & Monitoring Center</h3>
              <small className="text-muted">
                Aggregated live safety scores, multi-factor risk sub-indexes, and active advisory counts across all searched destinations.
              </small>
            </div>
            <button
              className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
              disabled={isLoadingDestinations}
              onClick={loadDestinationsMonitoring}
              type="button"
            >
              <FaSync className={isLoadingDestinations ? 'fa-spin' : ''} /> Refresh Telemetry
            </button>
          </div>

          <div className="row g-2 align-items-center mb-3">
            <div className="col-md-5">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white"><FaSearch className="text-muted" /></span>
                <input
                  className="form-control"
                  onChange={(e) => setDestinationSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') loadDestinationsMonitoring(); }}
                  placeholder="Search destination or country..."
                  type="search"
                  value={destinationSearch}
                />
                <button className="btn btn-outline-secondary" onClick={loadDestinationsMonitoring} type="button">
                  Filter
                </button>
              </div>
            </div>

            <div className="col-md-7 d-flex justify-content-md-end gap-2">
              <select
                className="form-select form-select-sm w-auto"
                onChange={(e) => setDestinationRiskFilter(e.target.value)}
                value={destinationRiskFilter}
              >
                <option value="ALL">All Risk Levels</option>
                <option value="Low">Low Risk Only</option>
                <option value="Moderate">Moderate Risk Only</option>
                <option value="High">High Risk Only</option>
              </select>
            </div>
          </div>

          {isLoadingDestinations ? (
            <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
          ) : destinationsMonitoringList.length === 0 ? (
            <div className="dashboard-empty-state text-center py-4">
              <p className="text-muted mb-0">No searched destinations matching the specified criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Destination & Country</th>
                    <th>Current Safety Score</th>
                    <th>Risk Level</th>
                    <th>Weather Risk</th>
                    <th>Air Quality</th>
                    <th>Health Risk</th>
                    <th>Security / Political</th>
                    <th>Natural Disaster</th>
                    <th>Active Alerts</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {destinationsMonitoringList.map((dest, idx) => (
                    <tr key={dest.id || idx}>
                      <td>
                        <strong>{dest.name}</strong>
                        {dest.country && <div className="text-muted small">{dest.country}</div>}
                      </td>
                      <td>
                        <strong className="fs-6 text-dark">{dest.overallScore ?? 'N/A'}/100</strong>
                      </td>
                      <td>
                        <span className={`badge ${dest.riskLevel === 'Low' ? 'bg-success' : dest.riskLevel === 'Moderate' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                          {dest.riskLevel}
                        </span>
                      </td>
                      <td>
                        {dest.weatherScore !== null ? (
                          <span className={`badge ${dest.weatherScore < 35 ? 'bg-success-subtle text-success' : dest.weatherScore < 65 ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {dest.weatherScore}/100
                          </span>
                        ) : (
                          <span className="text-muted">Live Active</span>
                        )}
                      </td>
                      <td>
                        {dest.airQualityScore !== null ? (
                          <span className={`badge ${dest.airQualityScore < 35 ? 'bg-success-subtle text-success' : dest.airQualityScore < 65 ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {dest.airQualityScore}/100
                          </span>
                        ) : (
                          <span className="text-muted">Live Active</span>
                        )}
                      </td>
                      <td>
                        {dest.healthScore !== null ? (
                          <span className={`badge ${dest.healthScore < 35 ? 'bg-success-subtle text-success' : dest.healthScore < 65 ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {dest.healthScore}/100
                          </span>
                        ) : (
                          <span className="text-muted">Monitored</span>
                        )}
                      </td>
                      <td>
                        {dest.politicalScore !== null ? (
                          <span className={`badge ${dest.politicalScore < 35 ? 'bg-success-subtle text-success' : dest.politicalScore < 65 ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {dest.politicalScore}/100
                          </span>
                        ) : (
                          <span className="text-muted">Monitored</span>
                        )}
                      </td>
                      <td>
                        {dest.disasterScore !== null ? (
                          <span className={`badge ${dest.disasterScore < 35 ? 'bg-success-subtle text-success' : dest.disasterScore < 65 ? 'bg-warning-subtle text-warning' : 'bg-danger-subtle text-danger'}`}>
                            {dest.disasterScore}/100
                          </span>
                        ) : (
                          <span className="text-muted">USGS Live</span>
                        )}
                      </td>
                      <td>
                        {dest.activeAlertsCount > 0 ? (
                          <span className="badge bg-danger">
                            <FaExclamationTriangle className="me-1" /> {dest.activeAlertsCount} Active
                          </span>
                        ) : (
                          <span className="badge bg-light text-muted border">0 Alerts</span>
                        )}
                      </td>
                      <td>
                        <small className="text-muted">
                          {new Date(dest.lastUpdated).toLocaleDateString()} {new Date(dest.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION F: REPORTS & ANALYTICS */}
      {adminSection === 'reports' && (
        <div>
          {/* Controls Bar: Timeframe & Refresh */}
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h3 className="h6 fw-bold text-dark mb-0">Platform Reports & Intelligence Analytics</h3>
                <small className="text-muted">
                  Aggregated telemetry on traveler registrations, trip creation volume, safety alerts, and search patterns.
                </small>
              </div>

              <div className="d-flex align-items-center gap-2">
                <div className="btn-group btn-group-sm">
                  <button
                    className={`btn ${reportsTimeframe === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setReportsTimeframe('ALL')}
                    type="button"
                  >
                    All Time
                  </button>
                  <button
                    className={`btn ${reportsTimeframe === '30D' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setReportsTimeframe('30D')}
                    type="button"
                  >
                    Last 30 Days
                  </button>
                  <button
                    className={`btn ${reportsTimeframe === '7D' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setReportsTimeframe('7D')}
                    type="button"
                  >
                    Last 7 Days
                  </button>
                </div>

                <button
                  className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                  disabled={isLoadingReports}
                  onClick={loadReports}
                  type="button"
                >
                  <FaSync className={isLoadingReports ? 'fa-spin' : ''} /> Refresh Data
                </button>
              </div>
            </div>
          </div>

          {isLoadingReports ? (
            <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
          ) : (
            <>
              {/* 6 TOP METRICS CARDS */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-primary border-4">
                    <span className="small text-muted d-block">Total Users</span>
                    <strong className="fs-4 text-dark">{reportsData?.metrics?.totalUsers ?? metrics.totalUsers ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>Traveler accounts</small>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-success border-4">
                    <span className="small text-muted d-block">Total Trips</span>
                    <strong className="fs-4 text-success">{reportsData?.metrics?.totalTrips ?? metrics.totalTrips ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>Planned itineraries</small>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-info border-4">
                    <span className="small text-muted d-block">Destinations</span>
                    <strong className="fs-4 text-dark">{reportsData?.metrics?.destinationsSearched ?? metrics.destinationsSearched ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>Search queries</small>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-warning border-4">
                    <span className="small text-muted d-block">Saved Places</span>
                    <strong className="fs-4 text-dark">{reportsData?.metrics?.totalSavedPlaces ?? metrics.totalSavedPlaces ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>POI Bookmarks</small>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-danger border-4">
                    <span className="small text-muted d-block">Active Alerts</span>
                    <strong className="fs-4 text-danger">{reportsData?.metrics?.activeAlerts ?? metrics.activeAlerts ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>Live advisories</small>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100 border-start border-secondary border-4">
                    <span className="small text-muted d-block">Total Advisories</span>
                    <strong className="fs-4 text-dark">{reportsData?.metrics?.totalAlerts ?? metrics.totalAlerts ?? 0}</strong>
                    <small className="text-muted d-block" style={{ fontSize: '11px' }}>Broadcast records</small>
                  </div>
                </div>
              </div>

              {/* 4 COMPACT SVG CHARTS */}
              <div className="row g-4 mb-4">
                {/* Chart 1: Growth Over Time with Metric Switcher */}
                <div className="col-lg-6">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="small fw-bold text-dark">Platform Activity Over Time</span>
                      <div className="btn-group btn-group-sm">
                        <button
                          className={`btn ${reportsMetricTab === 'users' ? 'btn-primary' : 'btn-light border'}`}
                          onClick={() => setReportsMetricTab('users')}
                          type="button"
                        >
                          Users
                        </button>
                        <button
                          className={`btn ${reportsMetricTab === 'trips' ? 'btn-primary' : 'btn-light border'}`}
                          onClick={() => setReportsMetricTab('trips')}
                          type="button"
                        >
                          Trips
                        </button>
                      </div>
                    </div>
                    {reportsMetricTab === 'users' ? (
                      <UserGrowthChart data={reportsData?.charts?.userGrowth || charts.userGrowth} />
                    ) : (
                      <UserGrowthChart data={reportsData?.charts?.tripGrowth || []} />
                    )}
                  </div>
                </div>

                {/* Chart 2: Risk Levels Distribution */}
                <div className="col-lg-6">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                    <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                      <FaShieldAlt className="text-primary" /> Destination Risk Profile Breakdown
                    </h3>
                    <RiskDistributionMeter distribution={reportsData?.charts?.riskDistribution || charts.riskDistribution} />
                  </div>
                </div>

                {/* Chart 3: Safety Alert Categories */}
                <div className="col-lg-6">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                    <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                      <FaExclamationTriangle className="text-danger" /> Safety Alerts by Category
                    </h3>
                    <AlertsBreakdownCard byCategory={reportsData?.charts?.alertCategories || charts.alertsByCategory} />
                  </div>
                </div>

                {/* Chart 4: Most Searched Destinations */}
                <div className="col-lg-6">
                  <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                    <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                      <FaSearch className="text-info" /> Most Searched Travel Destinations
                    </h3>
                    {(reportsData?.charts?.mostSearchedDestinations || topSearches).length === 0 ? (
                      <p className="text-muted small">No search telemetry recorded for this timeframe.</p>
                    ) : (
                      <div className="list-group list-group-flush small">
                        {(reportsData?.charts?.mostSearchedDestinations || topSearches).map((s, idx) => (
                          <div className="list-group-item d-flex justify-content-between align-items-center px-0 py-2" key={idx}>
                            <div>
                              <span className="badge bg-light text-dark border me-2">#{idx + 1}</span>
                              <strong>{s.destination}</strong>
                              {s.country && <span className="text-muted ms-1">({s.country})</span>}
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <span className={`badge ${s.riskLevel === 'Low' ? 'bg-success' : s.riskLevel === 'Moderate' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                                {s.riskLevel}
                              </span>
                              <span className="badge bg-primary-subtle text-primary">{s.count || s.searchCount} searches</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* SECTION H: USER ISSUE REPORTS */}
      {adminSection === 'user-reports' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
            <div>
              <h3 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <FaRegComments className="text-primary" /> User Issue Reports & Data Feedback
              </h3>
              <p className="text-muted small mb-0">
                Review, investigate, and resolve user-submitted inaccuracy reports and technical problems.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
              onClick={loadUserReports}
              disabled={isLoadingUserReports}
            >
              <FaRedo className={isLoadingUserReports ? 'fa-spin' : ''} /> Refresh Reports
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="row g-2 mb-3">
            <div className="col-6 col-md">
              <div className="p-2 border rounded-3 bg-light text-center">
                <span className="fs-6 fw-bold text-dark d-block">{userReportsData.stats.total}</span>
                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>Total Reports</span>
              </div>
            </div>
            <div className="col-6 col-md">
              <div className="p-2 border rounded-3 bg-warning-subtle text-center">
                <span className="fs-6 fw-bold text-warning-emphasis d-block">{userReportsData.stats.pending}</span>
                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>Pending</span>
              </div>
            </div>
            <div className="col-6 col-md">
              <div className="p-2 border rounded-3 bg-primary-subtle text-center">
                <span className="fs-6 fw-bold text-primary d-block">{userReportsData.stats.reviewing}</span>
                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>Reviewing</span>
              </div>
            </div>
            <div className="col-6 col-md">
              <div className="p-2 border rounded-3 bg-success-subtle text-center">
                <span className="fs-6 fw-bold text-success d-block">{userReportsData.stats.resolved}</span>
                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>Resolved</span>
              </div>
            </div>
            <div className="col-6 col-md">
              <div className="p-2 border rounded-3 bg-secondary-subtle text-center">
                <span className="fs-6 fw-bold text-secondary d-block">{userReportsData.stats.rejected}</span>
                <span className="text-muted small" style={{ fontSize: '0.72rem' }}>Declined</span>
              </div>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="row g-2 mb-3 align-items-center">
            <div className="col-12 col-md-5">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light text-muted border-end-0">
                  <FaSearch />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by user, title, destination, keyword..."
                  value={userReportSearch}
                  onChange={(e) => setUserReportSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-6 col-md-4">
              <select
                className="form-select form-select-sm"
                value={userReportCategoryFilter}
                onChange={(e) => setUserReportCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                <option value="Incorrect risk information">Incorrect Risk Info</option>
                <option value="Incorrect destination information">Destination Data Issue</option>
                <option value="Incorrect alert">Incorrect Alert</option>
                <option value="Place/data issue">Place / POI Issue</option>
                <option value="Technical problem">Technical Problem</option>
              </select>
            </div>

            <div className="col-6 col-md-3">
              <select
                className="form-select form-select-sm"
                value={userReportStatusFilter}
                onChange={(e) => setUserReportStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Reviewing">Reviewing</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Reports Table */}
          {isLoadingUserReports ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary spinner-border-sm mb-2" role="status" />
              <div className="text-muted small">Loading user reports...</div>
            </div>
          ) : userReportsData.reports.length === 0 ? (
            <div className="text-center py-5 text-muted small">
              <FaInfoCircle className="fs-3 opacity-50 mb-2" />
              <p className="mb-0">No user reports found matching criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light">
                  <tr>
                    <th>User</th>
                    <th>Category</th>
                    <th>Report Summary</th>
                    <th>Destination</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {userReportsData.reports.map((report) => {
                    const statusClass =
                      report.status === 'Resolved'
                        ? 'bg-success-subtle text-success border border-success'
                        : report.status === 'Reviewing'
                        ? 'bg-primary-subtle text-primary border border-primary'
                        : report.status === 'Rejected'
                        ? 'bg-secondary-subtle text-secondary border border-secondary'
                        : 'bg-warning-subtle text-warning-emphasis border border-warning';

                    return (
                      <tr key={report.id || report._id}>
                        <td>
                          <div className="fw-bold text-dark">{report.user?.name || 'User'}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{report.user?.email || 'N/A'}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary-subtle text-secondary-emphasis border">
                            {report.category}
                          </span>
                        </td>
                        <td>
                          <div className="fw-semibold text-dark text-truncate" style={{ maxWidth: '240px' }}>
                            {report.title}
                          </div>
                          <div className="text-muted text-truncate" style={{ maxWidth: '240px', fontSize: '0.75rem' }}>
                            {report.description}
                          </div>
                        </td>
                        <td>
                          {report.destination ? (
                            <span className="badge bg-info-subtle text-info-emphasis border">
                              📍 {report.destination}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {new Date(report.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </td>
                        <td>
                          <span className={`badge ${statusClass}`} style={{ fontSize: '0.72rem', padding: '3px 7px' }}>
                            {report.status}
                          </span>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm py-1 px-2"
                            onClick={() => handleOpenReviewReport(report)}
                          >
                            <FaEdit className="me-1" /> Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION G: SYSTEM & API STATUS */}
      {adminSection === 'system' && (
        <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
          <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
            <FaServer className="text-primary" /> Server Runtime & Microservice Connections
          </h3>

          <div className="row g-3 mb-4">
            <div className="col-md-6 col-lg-3">
              <div className="p-3 border rounded-3 bg-light">
                <span className="small text-muted d-block">Database Health</span>
                <strong className="text-success d-block fs-5">{systemStatus.database || 'Operational'}</strong>
                <small className="text-muted">MongoDB replica cluster</small>
              </div>
            </div>

            <div className="col-md-6 col-lg-3">
              <div className="p-3 border rounded-3 bg-light">
                <span className="small text-muted d-block">Weather API</span>
                <strong className="text-success d-block fs-5">{systemStatus.openWeatherApi || 'Connected'}</strong>
                <small className="text-muted">OpenWeather Geo & Live Data</small>
              </div>
            </div>

            <div className="col-md-6 col-lg-3">
              <div className="p-3 border rounded-3 bg-light">
                <span className="small text-muted d-block">OpenStreetMap / Overpass</span>
                <strong className="text-success d-block fs-5">{systemStatus.osmService || 'Connected'}</strong>
                <small className="text-muted">Live POI discovery nodes</small>
              </div>
            </div>

            <div className="col-md-6 col-lg-3">
              <div className="p-3 border rounded-3 bg-light">
                <span className="small text-muted d-block">Risk AI Engine</span>
                <strong className="text-success d-block fs-5">{systemStatus.riskEngine || 'Operational'}</strong>
                <small className="text-muted">Multi-factor safety score matrix</small>
              </div>
            </div>
          </div>

          <div className="p-3 bg-light rounded-3 text-muted small">
            <div><strong>Environment:</strong> Production / Active Node Server</div>
            <div><strong>Runtime Engine:</strong> {systemStatus.nodeVersion}</div>
            <div><strong>Telemetry Timestamp:</strong> {systemStatus.timestamp || new Date().toISOString()}</div>
          </div>
        </div>
      )}

      {/* REVIEW USER ISSUE REPORT MODAL */}
      {selectedUserReport && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content shadow-lg border-0">
              <div className="modal-header bg-dark text-white">
                <h5 className="modal-title h6 fw-bold d-flex align-items-center gap-2">
                  <FaRegComments /> Review User Issue Report
                </h5>
                <button
                  aria-label="Close"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedUserReport(null)}
                  type="button"
                />
              </div>

              <form onSubmit={handleSaveReportReview}>
                <div className="modal-body p-4">
                  {/* User info & report metadata */}
                  <div className="p-3 bg-light rounded-3 mb-3 border">
                    <div className="row g-2 small">
                      <div className="col-md-6">
                        <span className="text-muted">Submitted By:</span>{' '}
                        <strong>{selectedUserReport.user?.name}</strong> ({selectedUserReport.user?.email})
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Submission Date:</span>{' '}
                        <strong>
                          {new Date(selectedUserReport.createdAt).toLocaleString('en-US', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </strong>
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Category:</span>{' '}
                        <span className="badge bg-secondary-subtle text-secondary-emphasis border">
                          {selectedUserReport.category}
                        </span>
                      </div>
                      <div className="col-md-6">
                        <span className="text-muted">Destination:</span>{' '}
                        <strong>{selectedUserReport.destination || 'Not specified'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary mb-1">Issue Title</label>
                    <div className="p-2 border rounded bg-light-subtle fw-semibold text-dark">
                      {selectedUserReport.title}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-secondary mb-1">User Description</label>
                    <div className="p-3 border rounded bg-light-subtle text-dark small" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                      {selectedUserReport.description}
                    </div>
                  </div>

                  {/* Status & Admin Notes */}
                  <div className="row g-3">
                    <div className="col-md-5">
                      <label className="form-label small fw-bold">Update Resolution Status *</label>
                      <select
                        className="form-select form-select-sm"
                        value={reportReviewStatus}
                        onChange={(e) => setReportReviewStatus(e.target.value)}
                        required
                      >
                        <option value="Pending">Pending (Awaiting investigation)</option>
                        <option value="Reviewing">Reviewing (Under active review)</option>
                        <option value="Resolved">Resolved (Addressed / corrected)</option>
                        <option value="Rejected">Rejected (Declined / invalid report)</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Admin Resolution Notes & Feedback (Visible to user)
                      </label>
                      <textarea
                        className="form-control form-control-sm"
                        rows="3"
                        placeholder="e.g. Verified with emergency management bulletins. Risk level updated accordingly."
                        value={reportReviewNotes}
                        onChange={(e) => setReportReviewNotes(e.target.value)}
                        maxLength={2000}
                      />
                      <small className="text-muted" style={{ fontSize: '11px' }}>
                        This note will appear in the user's "My Submitted Reports" dashboard.
                      </small>
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setSelectedUserReport(null)}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary btn-sm d-flex align-items-center gap-2"
                    disabled={isSavingReportReview}
                    type="submit"
                  >
                    {isSavingReportReview ? (
                      <>
                        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                        Saving...
                      </>
                    ) : (
                      'Save Status & Notes'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT ALERT MODAL */}
      {showAlertModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content shadow-lg border-0">
              <div className="modal-header bg-dark text-white">
                <h5 className="modal-title h6 fw-bold">
                  {editingAlertId ? 'Edit Safety Advisory' : 'Create & Broadcast Safety Alert'}
                </h5>
                <button
                  aria-label="Close"
                  className="btn-close btn-close-white"
                  onClick={() => setShowAlertModal(false)}
                  type="button"
                />
              </div>

              <form onSubmit={handleSaveAlert}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Target Destination / City</label>
                      <input
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, destination: e.target.value })}
                        placeholder="e.g. Delhi, Bhubaneswar, Tokyo, Global"
                        required
                        type="text"
                        value={alertForm.destination}
                      />
                      <small className="text-muted" style={{ fontSize: '11px' }}>
                        Alert will automatically appear on user Risk Dashboard for this destination.
                      </small>
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-bold">Category</label>
                      <select
                        className="form-select"
                        onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })}
                        value={alertForm.category}
                      >
                        {ALERT_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
                      </select>
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-bold">Severity Level</label>
                      <select
                        className="form-select"
                        onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })}
                        value={alertForm.severity}
                      >
                        {ALERT_SEVERITIES.map((s) => (<option key={s} value={s}>{s}</option>))}
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Alert Title / Headline</label>
                      <input
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
                        placeholder="e.g. Monsoon Flash Flood & Transit Advisory"
                        required
                        type="text"
                        value={alertForm.title}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Description & Disruption Scope</label>
                      <textarea
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })}
                        placeholder="Provide details on the hazard, affected zones, and timeline..."
                        required
                        rows="3"
                        value={alertForm.description}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Authority / Source</label>
                      <input
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, source: e.target.value })}
                        placeholder="e.g. Meteorological Department, Public Health Agency"
                        type="text"
                        value={alertForm.source}
                      />
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-bold">Issued Date</label>
                      <input
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, date: e.target.value })}
                        type="date"
                        value={alertForm.date}
                      />
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-bold">Broadcast Status</label>
                      <select
                        className="form-select"
                        onChange={(e) => setAlertForm({ ...alertForm, status: e.target.value })}
                        value={alertForm.status}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">Actionable Safety Protocol / Advice (Optional)</label>
                      <input
                        className="form-control"
                        onChange={(e) => setAlertForm({ ...alertForm, advice: e.target.value })}
                        placeholder="e.g. Avoid low-lying underpasses; carry bottled water; monitor local emergency radio."
                        type="text"
                        value={alertForm.advice}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button className="btn btn-outline-secondary" onClick={() => setShowAlertModal(false)} type="button">
                    Cancel
                  </button>
                  <button className="btn btn-danger" disabled={isSubmittingAlert} type="submit">
                    {isSubmittingAlert ? 'Saving...' : editingAlertId ? 'Update Safety Alert' : 'Broadcast Safety Alert'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
