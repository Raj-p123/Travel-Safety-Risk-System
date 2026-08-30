import React, { useEffect } from 'react';
import {
  FaCheckCircle,
  FaCloudSun,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaHeartbeat,
  FaShieldAlt,
  FaSmog,
  FaTimes,
  FaUserShield
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const getCategoryIcon = (category = '') => {
  const upper = category.toUpperCase();
  if (upper.includes('WEATHER')) return FaCloudSun;
  if (upper.includes('AIR')) return FaSmog;
  if (upper.includes('HEALTH')) return FaHeartbeat;
  if (upper.includes('DISASTER')) return FaExclamationTriangle;
  if (upper.includes('SECURITY') || upper.includes('POLITICAL')) return FaUserShield;
  return FaShieldAlt;
};

const ToastItem = ({ toast, onDismiss }) => {
  const navigate = useNavigate();
  const severity = (toast.severity || 'HIGH').toUpperCase();
  const isCritical = severity === 'CRITICAL' || severity === 'HIGH';
  const Icon = getCategoryIcon(toast.category);

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 8000);

    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const handleViewAlert = () => {
    onDismiss(toast.id);
    navigate('/alerts-notifications');
  };

  return (
    <div className={`realtime-toast-card ${isCritical ? 'critical-alert' : 'moderate-alert'}`}>
      <div className="toast-left-strip" />

      <div className="toast-content-body">
        <div className="toast-top-row">
          <div className="d-flex align-items-center gap-2">
            <span className="toast-pulse-dot" />
            <span className={`toast-severity-badge ${isCritical ? 'critical' : 'moderate'}`}>
              {severity} ALERT
            </span>
            <span className="toast-category-badge">
              <Icon className="toast-cat-icon" />
              {toast.category || 'Security'}
            </span>
          </div>

          <button
            type="button"
            className="toast-close-btn"
            onClick={() => onDismiss(toast.id)}
            aria-label="Close notification"
          >
            <FaTimes />
          </button>
        </div>

        <div className="toast-dest-row">
          <strong>Destination: {toast.destination?.city || toast.destinationName || 'Global'}</strong>
        </div>

        <h4 className="toast-title">{toast.title}</h4>
        <p className="toast-desc">{toast.description}</p>

        <div className="toast-actions-row">
          <button
            type="button"
            className="btn btn-sm toast-view-btn"
            onClick={handleViewAlert}
          >
            View in Alerts &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

const ToastNotification = ({ toasts = [], onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="realtime-toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

export default ToastNotification;
