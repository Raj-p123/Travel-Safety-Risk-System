import { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FaBars,
  FaBell,
  FaBookmark,
  FaCog,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaLanguage,
  FaMapMarkedAlt,
  FaMoon,
  FaPlane,
  FaSearch,
  FaShieldAlt,
  FaSignOutAlt,
  FaTimes,
  FaUserCircle,
  FaUserShield
} from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { useNotifications } from '../context/NotificationsContext';

const sidebarItems = [
  ['Dashboard', FaShieldAlt, '/account'],
  ['Search Destination', FaSearch, '/search-destination'],
  ['Risk Dashboard', FaMapMarkedAlt, '/risk-dashboard'],
  ['My Trips', FaPlane, '/my-trips'],
  ['Alerts & Notifications', FaBell, '/alerts-notifications'],
  ['Saved Places', FaBookmark, '/saved-places'],
  ['Emergency Contacts', FaExclamationTriangle, '/emergency-contacts'],
  ['Report an Issue', FaExclamationCircle, '/report-issue'],
  ['Profile', FaUserCircle, '/profile'],
  ['Settings', FaCog, '/settings']
];

const DashboardLayout = () => {
  const { logout, user } = useAuth();
  const { dashboard } = useDashboard();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const profile = dashboard?.profile || user;
  const isAdmin = user?.role === 'admin' || profile?.role === 'admin';

  // Desktop sidebar collapse state
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('safroute_sidebar_collapsed');
    return saved === 'true';
  });

  // Mobile sidebar overlay drawer state
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.innerWidth < 992) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => {
        const next = !prev;
        localStorage.setItem('safroute_sidebar_collapsed', String(next));
        return next;
      });
    }
  };

  const closeMobileSidebar = () => {
    setIsMobileOpen(false);
  };

  const menuItems = useMemo(() => {
    if (isAdmin) {
      return [
        ...sidebarItems,
        ['Admin Control', FaUserShield, '/admin']
      ];
    }
    return sidebarItems;
  }, [isAdmin]);

  const initials = profile?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <main className={`traveler-dashboard ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* MOBILE OVERLAY BACKDROP */}
      {isMobileOpen && (
        <div
          aria-hidden="true"
          className="sidebar-backdrop"
          onClick={closeMobileSidebar}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`dashboard-sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <NavLink className="dashboard-logo" onClick={closeMobileSidebar} to="/">
            <span className="logo-icon">
              <FaShieldAlt />
            </span>
            <span className="logo-text">SafeRoute</span>
          </NavLink>

          <button
            aria-label="Toggle sidebar"
            className="sidebar-toggle-btn"
            onClick={toggleSidebar}
            type="button"
          >
            {isMobileOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>

        <nav className="sidebar-menu">
          {menuItems.map(([label, Icon, path]) => (
            <NavLink
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
              end={path === '/account'}
              key={label}
              onClick={closeMobileSidebar}
              title={isCollapsed ? label : undefined}
              to={path}
            >
              <span className="sidebar-icon">
                <Icon />
              </span>
              <span className="sidebar-label">{label}</span>
            </NavLink>
          ))}

          <button
            className="sidebar-link logout-link"
            onClick={handleLogout}
            title={isCollapsed ? 'Logout' : undefined}
            type="button"
          >
            <span className="sidebar-icon">
              <FaSignOutAlt />
            </span>
            <span className="sidebar-label">Logout</span>
          </button>
        </nav>
      </aside>

      {/* WORKSPACE & TOPBAR */}
      <section className="dashboard-workspace">
        <header className="dashboard-topbar">
          <div className="d-flex align-items-center gap-3">
            {/* 3-LINE HAMBURGER TOGGLE BUTTON AT TOP-LEFT */}
            <button
              aria-label="Toggle sidebar menu"
              className="hamburger-btn"
              onClick={toggleSidebar}
              title="Toggle sidebar menu"
              type="button"
            >
              <FaBars />
            </button>

            <div className="topbar-search">
              <FaSearch />
              <input placeholder="Search destinations, alerts, trips..." />
            </div>
          </div>

          <div className="topbar-actions">
            <button
              aria-label="Notifications"
              className="topbar-notif-btn"
              onClick={() => navigate('/alerts-notifications')}
              title="View Alerts & Notifications"
              type="button"
            >
              <FaBell />
              {unreadCount > 0 && (
                <span className="notification-dot">{unreadCount}</span>
              )}
            </button>
            <button aria-label="Language" type="button">
              <FaLanguage />
            </button>
            <button aria-label="Toggle dark mode" type="button">
              <FaMoon />
            </button>
            <div className="topbar-user">
              <div className="avatar">{initials || 'TS'}</div>
              <span>{profile?.name}</span>
            </div>
          </div>
        </header>

        <Outlet />

        <footer className="dashboard-footer">
          <span>Travel Safety Risk Prediction System</span>
          <div>
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
            <a href="#contact">Contact</a>
          </div>
        </footer>
      </section>
    </main>
  );
};

export default DashboardLayout;
