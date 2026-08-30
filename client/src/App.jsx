import { Route, Routes } from 'react-router-dom';

import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import Account from './pages/Account';
import AdminDashboard from './pages/AdminDashboard';
import AlertsNotifications from './pages/AlertsNotifications';
import DestinationDetails from './pages/DestinationDetails';
import DestinationSearch from './pages/DestinationSearch';
import EmergencyContacts from './pages/EmergencyContacts';
import Home from './pages/Home';
import Login from './pages/Login';
import MyTrips from './pages/MyTrips';
import Profile from './pages/Profile';
import Register from './pages/Register';
import ReportIssue from './pages/ReportIssue';
import RiskDashboard from './pages/RiskDashboard';
import RiskDashboardHome from './pages/RiskDashboardHome';
import SavedPlaces from './pages/SavedPlaces';
import SearchDestinationPage from './pages/SearchDestinationPage';
import Settings from './pages/Settings';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/account" element={<Account />} />
          <Route path="/search-destination" element={<SearchDestinationPage />} />
          <Route path="/risk-dashboard" element={<RiskDashboardHome />} />
          <Route path="/my-trips" element={<MyTrips />} />
          <Route
            path="/alerts-notifications"
            element={<AlertsNotifications />}
          />
          <Route path="/saved-places" element={<SavedPlaces />} />
          <Route path="/emergency-contacts" element={<EmergencyContacts />} />
          <Route path="/report-issue" element={<ReportIssue />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/destinations" element={<DestinationSearch />} />
          <Route path="/destinations/:id" element={<DestinationDetails />} />
          <Route path="/risk-dashboard/:id" element={<RiskDashboard />} />
        </Route>
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

export default App;
