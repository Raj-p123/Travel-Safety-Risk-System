import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FaBars,
  FaBell,
  FaBookmark,
  FaCheck,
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
  FaSun,
  FaTimes,
  FaUserCircle,
  FaUserShield
} from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationsContext';
import { useTheme } from '../context/ThemeContext';

const sidebarConfig = [
  ['nav_dashboard', 'Dashboard', FaShieldAlt, '/account'],
  ['nav_search', 'Search Destination', FaSearch, '/search-destination'],
  ['nav_risk', 'Risk Dashboard', FaMapMarkedAlt, '/risk-dashboard'],
  ['nav_trips', 'My Trips', FaPlane, '/my-trips'],
  ['nav_alerts', 'Alerts & Notifications', FaBell, '/alerts-notifications'],
  ['nav_saved', 'Saved Places', FaBookmark, '/saved-places'],
  ['nav_emergency', 'Emergency Contacts', FaExclamationTriangle, '/emergency-contacts'],
  ['nav_report', 'Report an Issue', FaExclamationCircle, '/report-issue'],
  ['nav_profile', 'Profile', FaUserCircle, '/profile'],
  ['nav_settings', 'Settings', FaCog, '/settings']
];

const DashboardLayout = () => {
  const { logout, user } = useAuth();
  const { dashboard } = useDashboard();
  const { unreadCount } = useNotifications();
  const {
    defaultPopularLangCodes,
    language,
    setLanguage,
    supportedLanguages,
    t
  } = useLanguage();
  const { isDarkMode, toggleTheme } = useTheme();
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

  // Searchable Language Popover State & Ref
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const langDropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Filter languages: 3 default when empty query, full list when searching
  const displayLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) {
      const popularCodes = defaultPopularLangCodes || ['en', 'hi', 'ne'];
      return supportedLanguages.filter((item) => popularCodes.includes(item.code));
    }
    return supportedLanguages.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const nativeName = (item.nativeName || '').toLowerCase();
      const code = (item.code || '').toLowerCase();
      return name.includes(q) || nativeName.includes(q) || code.includes(q);
    });
  }, [langSearch, supportedLanguages, defaultPopularLangCodes]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target)) {
        setIsLangOpen(false);
        setLangSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input on dropdown open
  useEffect(() => {
    if (isLangOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isLangOpen]);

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
        ...sidebarConfig,
        ['nav_admin', 'Admin Control', FaUserShield, '/admin']
      ];
    }
    return sidebarConfig;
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

  const handleSelectLanguage = (langCode) => {
    setLanguage(langCode);
    setLangSearch('');
    setIsLangOpen(false);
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
          {menuItems.map(([key, defaultLabel, Icon, path]) => {
            const label = t(key, defaultLabel);
            return (
              <NavLink
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
                end={path === '/account'}
                key={key}
                onClick={closeMobileSidebar}
                title={isCollapsed ? label : undefined}
                to={path}
              >
                <span className="sidebar-icon">
                  <Icon />
                </span>
                <span className="sidebar-label">{label}</span>
              </NavLink>
            );
          })}

          <button
            className="sidebar-link logout-link"
            onClick={handleLogout}
            title={isCollapsed ? t('nav_logout', 'Logout') : undefined}
            type="button"
          >
            <span className="sidebar-icon">
              <FaSignOutAlt />
            </span>
            <span className="sidebar-label">{t('nav_logout', 'Logout')}</span>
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
              <input
                aria-label="Search dashboard"
                placeholder={t('search_placeholder', 'Search destinations, alerts, trips...')}
              />
            </div>
          </div>

          <div className="topbar-actions">
            {/* NOTIFICATIONS BUTTON */}
            <button
              aria-label={t('notifications', 'Notifications')}
              className="topbar-notif-btn"
              onClick={() => navigate('/alerts-notifications')}
              title={t('notifications', 'Notifications')}
              type="button"
            >
              <FaBell />
              {unreadCount > 0 && (
                <span className="notification-dot">{unreadCount}</span>
              )}
            </button>

            {/* SEARCHABLE LANGUAGE SELECTOR POPOVER */}
            <div className="position-relative" ref={langDropdownRef}>
              <button
                aria-expanded={isLangOpen}
                aria-haspopup="true"
                aria-label={t('tooltip_language', 'Change Language')}
                className={`topbar-icon-btn ${isLangOpen ? 'active text-primary' : ''}`}
                onClick={() => {
                  setIsLangOpen((prev) => !prev);
                  if (isLangOpen) setLangSearch('');
                }}
                title={t('tooltip_language', 'Change Language')}
                type="button"
              >
                <FaLanguage className="fs-5" />
              </button>

              {isLangOpen && (
                <div
                  className="language-dropdown-menu rounded-4 shadow-lg bg-white position-absolute end-0 mt-2 z-3"
                  role="menu"
                >
                  {/* Search Box Header */}
                  <div className="language-search-box">
                    <div className="language-search-input-wrap">
                      <FaSearch className="text-muted small flex-shrink-0" />
                      <input
                        aria-label="Search language"
                        onChange={(e) => setLangSearch(e.target.value)}
                        placeholder={t('search_language_placeholder', 'Search language...')}
                        ref={searchInputRef}
                        type="text"
                        value={langSearch}
                      />
                      {langSearch && (
                        <button
                          aria-label="Clear search"
                          className="language-clear-btn"
                          onClick={() => {
                            setLangSearch('');
                            searchInputRef.current?.focus();
                          }}
                          type="button"
                        >
                          <FaTimes />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Language Section Title */}
                  <div className="language-section-label">
                    {langSearch.trim()
                      ? t('all_languages', 'Languages')
                      : t('popular_languages', 'Popular Languages')}
                  </div>

                  {/* Scrollable Language Options List */}
                  <div className="language-options-list">
                    {displayLanguages.length === 0 ? (
                      <div className="language-empty-msg">
                        {t('no_language_found', 'No language found')}
                      </div>
                    ) : (
                      displayLanguages.map((item) => {
                        const isSelected = language === item.code;
                        return (
                          <button
                            className={`language-option-btn ${
                              isSelected ? 'active' : ''
                            }`}
                            key={item.code}
                            onClick={() => handleSelectLanguage(item.code)}
                            type="button"
                          >
                            <span className="d-flex align-items-center gap-2">
                              <span className="fs-6">{item.flag}</span>
                              <span>
                                {item.nativeName}{' '}
                                <span className="opacity-75" style={{ fontSize: '0.78rem' }}>
                                  ({item.name})
                                </span>
                              </span>
                            </span>
                            {isSelected && <FaCheck className="small ms-2" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* DARK MODE TOGGLE BUTTON */}
            <button
              aria-label={
                isDarkMode
                  ? t('tooltip_light_mode', 'Switch to Light Mode')
                  : t('tooltip_dark_mode', 'Switch to Dark Mode')
              }
              className={`topbar-icon-btn ${isDarkMode ? 'active-dark' : ''}`}
              onClick={toggleTheme}
              title={
                isDarkMode
                  ? t('tooltip_light_mode', 'Switch to Light Mode')
                  : t('tooltip_dark_mode', 'Switch to Dark Mode')
              }
              type="button"
            >
              {isDarkMode ? (
                <FaSun className="text-warning fs-5" />
              ) : (
                <FaMoon className="fs-5" />
              )}
            </button>

            {/* USER PROFILE AVATAR & NAME */}
            <div
              className="topbar-user"
              onClick={() => navigate('/profile')}
              style={{ cursor: 'pointer' }}
              title={t('nav_profile', 'Profile')}
            >
              <div className="avatar overflow-hidden d-flex align-items-center justify-content-center">
                {profile?.avatar ? (
                  <img
                    alt={profile?.name || 'User'}
                    className="w-100 h-100 object-fit-cover rounded-circle"
                    src={profile.avatar}
                  />
                ) : (
                  initials || 'TS'
                )}
              </div>
              <span>{profile?.name}</span>
            </div>
          </div>
        </header>

        <Outlet />

        <footer className="dashboard-footer">
          <span>{t('footer_text', 'Travel Safety Risk Prediction System')}</span>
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
