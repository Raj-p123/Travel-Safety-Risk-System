import React, { useEffect, useState } from 'react';
import {
  FaBell,
  FaCheck,
  FaCheckCircle,
  FaDesktop,
  FaExclamationTriangle,
  FaEye,
  FaEyeSlash,
  FaGlobe,
  FaKey,
  FaLock,
  FaMoon,
  FaPhoneAlt,
  FaSave,
  FaShieldAlt,
  FaSun,
  FaUser,
  FaUserCog,
  FaUserFriends
} from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { changeUserPassword, updateUserSettings } from '../services/authService';

const applyTheme = (themeChoice) => {
  let effective = themeChoice;
  if (themeChoice === 'system') {
    effective = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-bs-theme', effective);
  document.documentElement.setAttribute('data-theme', effective);
  localStorage.setItem('safroute_theme', themeChoice);
};

const Settings = () => {
  const { user, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState('account');
  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // 1. Account Preferences Form
  const [accountForm, setAccountForm] = useState({
    name: '',
    country: 'India',
    phone: '',
    emergencyName: '',
    emergencyRelationship: '',
    emergencyPhone: ''
  });

  // 2. Notification Preferences Form
  const [notificationForm, setNotificationForm] = useState({
    emailAlerts: true,
    criticalSafety: true,
    weatherAlerts: true,
    tripUpdates: true
  });

  // 3. Theme Form
  const [selectedTheme, setSelectedTheme] = useState('system');

  // 4. Change Password Form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Sync user state on mount / update
  useEffect(() => {
    if (user) {
      setAccountForm({
        name: user.name || '',
        country: user.country || 'India',
        phone: user.phone || '',
        emergencyName: user.emergencyContact?.name || '',
        emergencyRelationship: user.emergencyContact?.relationship || '',
        emergencyPhone: user.emergencyContact?.phone || ''
      });

      setNotificationForm({
        emailAlerts: user.notifications?.emailAlerts ?? true,
        criticalSafety: user.notifications?.criticalSafety ?? true,
        weatherAlerts: user.notifications?.weatherAlerts ?? true,
        tripUpdates: user.notifications?.tripUpdates ?? true
      });

      const savedTheme = user.theme || localStorage.getItem('safroute_theme') || 'system';
      setSelectedTheme(savedTheme);
      applyTheme(savedTheme);
    }
  }, [user]);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
  };

  // Handle Account Preferences Save
  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!accountForm.name.trim()) {
      showToast('danger', 'Name is required.');
      return;
    }

    setIsSavingAccount(true);
    try {
      await updateUserSettings({
        name: accountForm.name,
        country: accountForm.country,
        phone: accountForm.phone,
        emergencyContact: {
          name: accountForm.emergencyName,
          relationship: accountForm.emergencyRelationship,
          phone: accountForm.emergencyPhone
        }
      });
      await refreshUser();
      showToast('success', 'Account preferences updated successfully.');
    } catch (err) {
      showToast('danger', err.response?.data?.message || 'Failed to update account preferences.');
    } finally {
      setIsSavingAccount(false);
    }
  };

  // Handle Notification Preferences Save
  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setIsSavingNotifications(true);
    try {
      await updateUserSettings({
        notifications: notificationForm
      });
      await refreshUser();
      showToast('success', 'Notification preferences saved to your profile.');
    } catch (err) {
      showToast('danger', err.response?.data?.message || 'Failed to update notifications.');
    } finally {
      setIsSavingNotifications(false);
    }
  };

  // Handle Theme Change
  const handleThemeChange = async (themeChoice) => {
    setSelectedTheme(themeChoice);
    applyTheme(themeChoice);

    try {
      await updateUserSettings({ theme: themeChoice });
      await refreshUser();
      showToast('success', `Theme switched to ${themeChoice.toUpperCase()} and saved.`);
    } catch {
      // Local fallback still active
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      showToast('danger', 'Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      showToast('danger', 'New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('danger', 'New password and confirmation do not match.');
      return;
    }

    setIsSavingPassword(true);
    try {
      await changeUserPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      showToast('success', 'Your password has been changed securely.');
    } catch (err) {
      showToast('danger', err.response?.data?.message || 'Failed to change password. Please check your current password.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <section className="dashboard-content-page p-3 p-md-4">
      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
        <div>
          <span className="text-primary fw-bold text-uppercase small tracking-wider">Configuration</span>
          <h1 className="h3 fw-bold text-dark mb-1">Account & Platform Settings</h1>
          <p className="text-muted small mb-0">
            Manage your personal profile, account security, alert notifications, and display themes.
          </p>
        </div>

        {user && (
          <div className="d-flex align-items-center gap-2 p-2 px-3 bg-white border rounded-3 shadow-sm">
            <div className="p-2 rounded-circle bg-primary-subtle text-primary">
              <FaUser />
            </div>
            <div>
              <div className="fw-bold small text-dark">{user.name}</div>
              <div className="text-muted small" style={{ fontSize: '11px' }}>{user.email}</div>
            </div>
          </div>
        )}
      </div>

      {/* FEEDBACK BANNER */}
      {feedback.message && (
        <div className={`alert alert-${feedback.type} py-2 px-3 small d-flex align-items-center gap-2 mb-4 shadow-sm`}>
          {feedback.type === 'success' ? <FaCheckCircle /> : <FaExclamationTriangle />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* SETTINGS TABS & CONTENT LAYOUT */}
      <div className="row g-4">
        {/* SIDEBAR TABS */}
        <div className="col-lg-3">
          <div className="list-group shadow-sm rounded-3 border-0 bg-white overflow-hidden">
            <button
              className={`list-group-item list-group-item-action d-flex align-items-center gap-3 p-3 ${activeTab === 'account' ? 'active bg-primary border-primary' : ''}`}
              onClick={() => setActiveTab('account')}
              type="button"
            >
              <FaUserCog className="fs-5" />
              <div>
                <strong className="d-block">Account Preferences</strong>
                <small className={activeTab === 'account' ? 'text-white-50' : 'text-muted'}>Profile & Defaults</small>
              </div>
            </button>

            <button
              className={`list-group-item list-group-item-action d-flex align-items-center gap-3 p-3 ${activeTab === 'security' ? 'active bg-primary border-primary' : ''}`}
              onClick={() => setActiveTab('security')}
              type="button"
            >
              <FaLock className="fs-5" />
              <div>
                <strong className="d-block">Change Password</strong>
                <small className={activeTab === 'security' ? 'text-white-50' : 'text-muted'}>Security & Credentials</small>
              </div>
            </button>

            <button
              className={`list-group-item list-group-item-action d-flex align-items-center gap-3 p-3 ${activeTab === 'notifications' ? 'active bg-primary border-primary' : ''}`}
              onClick={() => setActiveTab('notifications')}
              type="button"
            >
              <FaBell className="fs-5" />
              <div>
                <strong className="d-block">Notifications</strong>
                <small className={activeTab === 'notifications' ? 'text-white-50' : 'text-muted'}>Advisories & Alerts</small>
              </div>
            </button>

            <button
              className={`list-group-item list-group-item-action d-flex align-items-center gap-3 p-3 ${activeTab === 'display' ? 'active bg-primary border-primary' : ''}`}
              onClick={() => setActiveTab('display')}
              type="button"
            >
              <FaMoon className="fs-5" />
              <div>
                <strong className="d-block">Theme & Display</strong>
                <small className={activeTab === 'display' ? 'text-white-50' : 'text-muted'}>Light, Dark, System</small>
              </div>
            </button>
          </div>
        </div>

        {/* TAB PANELS */}
        <div className="col-lg-9">
          {/* TAB 1: ACCOUNT PREFERENCES */}
          {activeTab === 'account' && (
            <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
              <h2 className="h5 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                <FaUserCog className="text-primary" /> Personal Profile & Travel Preferences
              </h2>
              <p className="text-muted small mb-4">
                Update your traveler identity, home country, and designated emergency contact.
              </p>

              <form onSubmit={handleSaveAccount}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Full Name</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light"><FaUser className="text-muted" /></span>
                      <input
                        className="form-control"
                        onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                        required
                        type="text"
                        value={accountForm.name}
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Registered Email</label>
                    <input
                      className="form-control bg-light"
                      disabled
                      type="email"
                      value={user?.email || ''}
                    />
                    <small className="text-muted" style={{ fontSize: '11px' }}>Email address cannot be changed.</small>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Country of Residence</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light"><FaGlobe className="text-muted" /></span>
                      <input
                        className="form-control"
                        onChange={(e) => setAccountForm({ ...accountForm, country: e.target.value })}
                        placeholder="e.g. India, United States, United Kingdom"
                        type="text"
                        value={accountForm.country}
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Contact Phone Number</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light"><FaPhoneAlt className="text-muted" /></span>
                      <input
                        className="form-control"
                        onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                        placeholder="+91 9876543210"
                        type="tel"
                        value={accountForm.phone}
                      />
                    </div>
                  </div>

                  {/* Emergency Contact Sub-section */}
                  <div className="col-12 mt-4 pt-3 border-top">
                    <h3 className="h6 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                      <FaUserFriends className="text-danger" /> Designated Emergency Contact
                    </h3>
                    <p className="text-muted small mb-3">
                      Stored securely for rapid access during high-risk safety alerts or itinerary disruptions.
                    </p>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Contact Name</label>
                    <input
                      className="form-control"
                      onChange={(e) => setAccountForm({ ...accountForm, emergencyName: e.target.value })}
                      placeholder="e.g. Jane Doe"
                      type="text"
                      value={accountForm.emergencyName}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Relationship</label>
                    <input
                      className="form-control"
                      onChange={(e) => setAccountForm({ ...accountForm, emergencyRelationship: e.target.value })}
                      placeholder="e.g. Spouse / Sibling / Parent"
                      type="text"
                      value={accountForm.emergencyRelationship}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Emergency Phone</label>
                    <input
                      className="form-control"
                      onChange={(e) => setAccountForm({ ...accountForm, emergencyPhone: e.target.value })}
                      placeholder="+91 9988776655"
                      type="tel"
                      value={accountForm.emergencyPhone}
                    />
                  </div>

                  <div className="col-12 mt-4 text-end">
                    <button className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={isSavingAccount} type="submit">
                      <FaSave /> {isSavingAccount ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: CHANGE PASSWORD */}
          {activeTab === 'security' && (
            <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
              <h2 className="h5 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                <FaKey className="text-primary" /> Update Account Password
              </h2>
              <p className="text-muted small mb-4">
                Ensure your account is using a secure password with at least 8 characters.
              </p>

              <form onSubmit={handleChangePassword} style={{ maxWidth: '520px' }}>
                <div className="mb-3">
                  <label className="form-label small fw-bold">Current Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaLock className="text-muted" /></span>
                    <input
                      className="form-control"
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      required
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                    />
                    <button
                      className="btn btn-outline-secondary"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      type="button"
                    >
                      {showCurrentPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold">New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaKey className="text-muted" /></span>
                    <input
                      className="form-control"
                      minLength="8"
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      placeholder="Minimum 8 characters"
                      required
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                    />
                    <button
                      className="btn btn-outline-secondary"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      type="button"
                    >
                      {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-bold">Confirm New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaKey className="text-muted" /></span>
                    <input
                      className="form-control"
                      minLength="8"
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      placeholder="Re-type new password"
                      required
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                    />
                  </div>
                </div>

                <button className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={isSavingPassword} type="submit">
                  <FaLock /> {isSavingPassword ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
              <h2 className="h5 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                <FaBell className="text-primary" /> Safety Alerts & Notification Rules
              </h2>
              <p className="text-muted small mb-4">
                Choose which safety bulletins, meteorological alerts, and trip updates are delivered to you.
              </p>

              <form onSubmit={handleSaveNotifications}>
                <div className="list-group list-group-flush mb-4">
                  <div className="list-group-item d-flex justify-content-between align-items-center py-3 px-0 border-bottom">
                    <div>
                      <strong className="d-block text-dark">Critical Threat & Security Alerts</strong>
                      <small className="text-muted">High-priority emergency hazard warnings and curfew advisories</small>
                    </div>
                    <div className="form-check form-switch fs-5 mb-0">
                      <input
                        checked={notificationForm.criticalSafety}
                        className="form-check-input"
                        onChange={(e) => setNotificationForm({ ...notificationForm, criticalSafety: e.target.checked })}
                        type="checkbox"
                      />
                    </div>
                  </div>

                  <div className="list-group-item d-flex justify-content-between align-items-center py-3 px-0 border-bottom">
                    <div>
                      <strong className="d-block text-dark">Severe Weather & Natural Disaster Warnings</strong>
                      <small className="text-muted">Cyclones, flash floods, tremors, and severe AQI pollution spikes</small>
                    </div>
                    <div className="form-check form-switch fs-5 mb-0">
                      <input
                        checked={notificationForm.weatherAlerts}
                        className="form-check-input"
                        onChange={(e) => setNotificationForm({ ...notificationForm, weatherAlerts: e.target.checked })}
                        type="checkbox"
                      />
                    </div>
                  </div>

                  <div className="list-group-item d-flex justify-content-between align-items-center py-3 px-0 border-bottom">
                    <div>
                      <strong className="d-block text-dark">Trip Itinerary & POI Status Updates</strong>
                      <small className="text-muted">Updates regarding saved attractions, hotels, and transit routes</small>
                    </div>
                    <div className="form-check form-switch fs-5 mb-0">
                      <input
                        checked={notificationForm.tripUpdates}
                        className="form-check-input"
                        onChange={(e) => setNotificationForm({ ...notificationForm, tripUpdates: e.target.checked })}
                        type="checkbox"
                      />
                    </div>
                  </div>

                  <div className="list-group-item d-flex justify-content-between align-items-center py-3 px-0 border-bottom">
                    <div>
                      <strong className="d-block text-dark">Email Advisory Dispatch</strong>
                      <small className="text-muted">Send automated alerts directly to {user?.email || 'your email'}</small>
                    </div>
                    <div className="form-check form-switch fs-5 mb-0">
                      <input
                        checked={notificationForm.emailAlerts}
                        className="form-check-input"
                        onChange={(e) => setNotificationForm({ ...notificationForm, emailAlerts: e.target.checked })}
                        type="checkbox"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-end">
                  <button className="btn btn-primary d-inline-flex align-items-center gap-2" disabled={isSavingNotifications} type="submit">
                    <FaSave /> {isSavingNotifications ? 'Saving...' : 'Save Notification Rules'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: THEME & DISPLAY */}
          {activeTab === 'display' && (
            <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
              <h2 className="h5 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                <FaMoon className="text-primary" /> Visual Appearance & Color Theme
              </h2>
              <p className="text-muted small mb-4">
                Select your preferred color theme. Changes apply instantly across the platform and are saved to your account.
              </p>

              <div className="row g-3">
                {/* Light Theme Card */}
                <div className="col-md-4">
                  <div
                    className={`card p-3 rounded-3 border-2 h-100 text-center ${selectedTheme === 'light' ? 'border-primary bg-primary-subtle' : 'border-light bg-light'}`}
                    onClick={() => handleThemeChange('light')}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="fs-1 text-warning mb-2"><FaSun /></div>
                    <strong className="d-block text-dark mb-1">Light Theme</strong>
                    <small className="text-muted d-block mb-3">Crisp high-contrast daylight aesthetic</small>
                    {selectedTheme === 'light' && (
                      <span className="badge bg-primary d-inline-flex align-items-center gap-1 mx-auto">
                        <FaCheck /> Active
                      </span>
                    )}
                  </div>
                </div>

                {/* Dark Theme Card */}
                <div className="col-md-4">
                  <div
                    className={`card p-3 rounded-3 border-2 h-100 text-center ${selectedTheme === 'dark' ? 'border-primary bg-dark text-white' : 'border-light bg-dark text-white'}`}
                    onClick={() => handleThemeChange('dark')}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="fs-1 text-info mb-2"><FaMoon /></div>
                    <strong className="d-block text-white mb-1">Dark Theme</strong>
                    <small className="text-secondary d-block mb-3">Low-glare night interface for night travel</small>
                    {selectedTheme === 'dark' && (
                      <span className="badge bg-primary d-inline-flex align-items-center gap-1 mx-auto">
                        <FaCheck /> Active
                      </span>
                    )}
                  </div>
                </div>

                {/* System Default Card */}
                <div className="col-md-4">
                  <div
                    className={`card p-3 rounded-3 border-2 h-100 text-center ${selectedTheme === 'system' ? 'border-primary bg-primary-subtle' : 'border-light bg-light'}`}
                    onClick={() => handleThemeChange('system')}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="fs-1 text-primary mb-2"><FaDesktop /></div>
                    <strong className="d-block text-dark mb-1">System Default</strong>
                    <small className="text-muted d-block mb-3">Matches your OS preference automatically</small>
                    {selectedTheme === 'system' && (
                      <span className="badge bg-primary d-inline-flex align-items-center gap-1 mx-auto">
                        <FaCheck /> Active
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Settings;
