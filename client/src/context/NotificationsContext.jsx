import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import ToastNotification from '../components/ToastNotification';
import {
  disconnectSocketClient,
  initSocketClient
} from '../services/socket';
import { getTripReminders } from '../services/tripService';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'saferoute-read-alerts';
const NotificationsContext = createContext(null);

const loadReadAlertIds = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
  } catch {
    return new Set();
  }
};

const saveReadAlertIds = (ids) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
};

const normalizeSeverity = (severity = '') => {
  const normalized = severity.toUpperCase();
  if (normalized === 'LOW') return 'Low';
  if (normalized === 'MODERATE') return 'Moderate';
  if (normalized === 'HIGH' || normalized === 'CRITICAL') return 'High';
  return 'Low';
};

const createAlertId = (alert) =>
  alert.id ||
  alert._id ||
  [alert.category, alert.title, alert.time || alert.issuedAt, alert.destination?.city || alert.destinationName]
    .filter(Boolean)
    .join('|');

export const NotificationsProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [readAlertIds, setReadAlertIds] = useState(loadReadAlertIds);
  const [toasts, setToasts] = useState([]);

  // Dismiss toast handler
  const dismissToast = useCallback((toastId) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  // Sync / set alerts
  const syncAlerts = useCallback((nextAlerts) => {
    setAlerts(nextAlerts);
  }, []);

  // Mark alert as read
  const markAlertAsRead = useCallback((alertId) => {
    setReadAlertIds((current) => {
      const next = new Set(current);
      next.add(alertId);
      saveReadAlertIds(next);
      return next;
    });
  }, []);

  // Mark all alerts as read
  const markAllAsRead = useCallback(() => {
    setReadAlertIds((current) => {
      const next = new Set(current);
      alerts.forEach((alert) => next.add(alert.id));
      saveReadAlertIds(next);
      return next;
    });
  }, [alerts]);

  // Load active trip reminders and initialize Real-Time Socket.IO
  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocketClient();
      return;
    }

    // Fetch user's active pre-travel reminders from DB
    getTripReminders().then((reminders) => {
      if (reminders && reminders.length > 0) {
        setAlerts((prevAlerts) => {
          const newAlerts = [...prevAlerts];
          reminders.forEach((reminder) => {
            const rId = createAlertId(reminder);
            const exists = newAlerts.some((a) => (a.id || a._id) === rId || a.title === reminder.title);
            if (!exists) {
              newAlerts.unshift({
                ...reminder,
                id: rId,
                _id: rId,
                category: 'GENERAL',
                categoryLabel: 'Pre-Travel Reminder',
                severity: (reminder.severity || 'Moderate').toUpperCase(),
                severityLabel: normalizeSeverity(reminder.severity),
                source: reminder.source || 'SafeRoute Trip Assistant'
              });
            }
          });
          return newAlerts;
        });
      }
    });

    const socket = initSocketClient();
    if (!socket) return;

    const handleNewAlert = (rawAlert) => {
      if (!rawAlert) return;
      const alertId = createAlertId(rawAlert);

      const isTrip = rawAlert.isTripReminder || rawAlert.type === 'TRIP_REMINDER';

      const normalizedAlert = {
        ...rawAlert,
        id: alertId,
        _id: alertId,
        category: isTrip ? 'GENERAL' : (rawAlert.category || 'Security'),
        categoryLabel: isTrip ? 'Pre-Travel Reminder' : (rawAlert.category || 'Security'),
        severity: (rawAlert.severity || 'Moderate').toUpperCase(),
        severityLabel: normalizeSeverity(rawAlert.severity),
        title: rawAlert.title || 'Safety Alert',
        description: rawAlert.description || '',
        advice: rawAlert.advice || '',
        destination: rawAlert.destination || {
          city: rawAlert.destinationName || 'Global',
          country: ''
        },
        source: rawAlert.source || (isTrip ? 'SafeRoute Trip Assistant' : 'Official Safety Intelligence'),
        time: rawAlert.time || rawAlert.issuedAt || new Date().toISOString()
      };

      console.log('[SafeRoute Real-Time Alert Received]:', normalizedAlert.title, normalizedAlert);

      // Prepend to active alerts list if not already present
      setAlerts((prevAlerts) => {
        const exists = prevAlerts.some((a) => (a.id || a._id) === alertId || a.title === normalizedAlert.title);
        if (exists) return prevAlerts;
        return [normalizedAlert, ...prevAlerts];
      });

      // Display floating real-time toast
      setToasts((prevToasts) => {
        const exists = prevToasts.some((t) => t.id === alertId);
        if (exists) return prevToasts;
        return [normalizedAlert, ...prevToasts.slice(0, 3)]; // Keep max 4 toasts
      });
    };

    socket.off('new_alert', handleNewAlert);
    socket.on('new_alert', handleNewAlert);

    return () => {
      socket.off('new_alert', handleNewAlert);
    };
  }, [isAuthenticated, user?.id]);

  const unreadCount = alerts.filter((alert) => !readAlertIds.has(alert.id)).length;

  const value = useMemo(
    () => ({
      alerts,
      dismissToast,
      markAlertAsRead,
      markAllAsRead,
      readAlertIds,
      syncAlerts,
      toasts,
      unreadCount
    }),
    [alerts, dismissToast, markAlertAsRead, markAllAsRead, readAlertIds, syncAlerts, toasts, unreadCount]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);

  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }

  return context;
};
