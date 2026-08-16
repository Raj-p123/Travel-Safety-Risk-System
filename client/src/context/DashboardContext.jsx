import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState
} from 'react';

import { getDashboardOverview } from '../services/dashboardService';

const DashboardContext = createContext(null);

export const DashboardProvider = ({ children }) => {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const data = await getDashboardOverview();
      setDashboard(data);
      return data;
    } catch (apiError) {
      const message =
        apiError.response?.data?.message ||
        'Unable to load dashboard data right now.';
      setError(message);
      throw apiError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      dashboard,
      error,
      isLoading,
      loadDashboard
    }),
    [dashboard, error, isLoading, loadDashboard]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);

  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }

  return context;
};
