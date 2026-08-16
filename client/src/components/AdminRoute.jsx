import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const AdminRoute = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="auth-shell">
        <div className="container py-5 text-center">
          <p className="text-secondary mb-0">Verifying administrative access...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  if (user?.role !== 'admin') {
    return <Navigate replace to="/account" />;
  }

  return <Outlet />;
};

export default AdminRoute;
