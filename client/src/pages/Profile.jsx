import { useEffect } from 'react';
import { FaEnvelope, FaGlobeAsia, FaUserShield } from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';

const Profile = () => {
  const { user } = useAuth();
  const { dashboard, isLoading, loadDashboard } = useDashboard();
  const profile = dashboard?.profile || user;

  useEffect(() => {
    loadDashboard().catch(() => {});
  }, [loadDashboard]);

  return (
    <section className="dashboard-content-page">
      <div className="dashboard-page-header">
        <div>
          <span>Profile</span>
          <h1>Manage traveler identity and account details.</h1>
        </div>
      </div>

      <section className="dashboard-panel profile-page-panel">
        {isLoading && !profile ? (
          <div className="dashboard-empty-state">Loading profile...</div>
        ) : (
          <>
            <div className="profile-avatar profile-page-avatar">
              {profile?.name
                ?.split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'TS'}
            </div>
            <h2>{profile?.name}</h2>
            <div className="profile-info-grid">
              <div>
                <FaEnvelope />
                <span>Email</span>
                <strong>{profile?.email}</strong>
              </div>
              <div>
                <FaGlobeAsia />
                <span>Country</span>
                <strong>{profile?.country || 'India'}</strong>
              </div>
              <div>
                <FaUserShield />
                <span>Role</span>
                <strong className="text-capitalize">{profile?.role}</strong>
              </div>
            </div>
          </>
        )}
      </section>
    </section>
  );
};

export default Profile;
