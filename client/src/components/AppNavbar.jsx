import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const AppNavbar = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          Travel Safety Risk
        </Link>
        <div className="d-flex align-items-center gap-3">
          {isAuthenticated ? (
            <>
              <NavLink className="nav-link" to="/destinations">
                Search
              </NavLink>
              <NavLink className="nav-link" to="/account">
                Account
              </NavLink>
              <span className="small text-secondary d-none d-md-inline">
                {user?.name}
              </span>
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={handleLogout}
                type="button"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink className="nav-link" to="/login">
                Login
              </NavLink>
              <Link className="btn btn-primary btn-sm" to="/register">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default AppNavbar;
