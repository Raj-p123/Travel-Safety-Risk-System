import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState
} from 'react';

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

export const NotificationsProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);
  const [readAlertIds, setReadAlertIds] = useState(loadReadAlertIds);

  const syncAlerts = useCallback((nextAlerts) => {
    setAlerts(nextAlerts);
  }, []);

  const markAlertAsRead = useCallback((alertId) => {
    setReadAlertIds((current) => {
      const next = new Set(current);
      next.add(alertId);
      saveReadAlertIds(next);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadAlertIds((current) => {
      const next = new Set(current);
      alerts.forEach((alert) => next.add(alert.id));
      saveReadAlertIds(next);
      return next;
    });
  }, [alerts]);

  const unreadCount = alerts.filter((alert) => !readAlertIds.has(alert.id)).length;

  const value = useMemo(
    () => ({
      alerts,
      markAlertAsRead,
      markAllAsRead,
      readAlertIds,
      syncAlerts,
      unreadCount
    }),
    [alerts, markAlertAsRead, markAllAsRead, readAlertIds, syncAlerts, unreadCount]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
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
