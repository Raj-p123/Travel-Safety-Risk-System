import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const Register = () => {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/account" replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await register(formData);
      navigate('/account', { replace: true });
    } catch (apiError) {
      const validationErrors = apiError.response?.data?.errors;
      setError(
        validationErrors?.[0]?.message ||
          apiError.response?.data?.message ||
          'Unable to create your account.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-card border rounded-3 bg-white p-4">
      <h1 className="h3 fw-bold mb-1">Create account</h1>
      <p className="text-secondary mb-4">Start with secure access.</p>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="name">
            Full name
          </label>
          <input
            className="form-control"
            id="name"
            maxLength="80"
            minLength="2"
            name="name"
            onChange={handleChange}
            required
            type="text"
            value={formData.name}
          />
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="email">
            Email address
          </label>
          <input
            className="form-control"
            id="email"
            name="email"
            onChange={handleChange}
            required
            type="email"
            value={formData.email}
          />
        </div>

        <div className="mb-4">
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input
            className="form-control"
            id="password"
            minLength="8"
            name="password"
            onChange={handleChange}
            required
            type="password"
            value={formData.password}
          />
          <div className="form-text">
            Use at least 8 characters with uppercase, lowercase, and a number.
          </div>
        </div>

        <button
          className="btn btn-primary w-100"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="text-secondary text-center mt-4 mb-0">
        Already registered? <Link to="/login">Login</Link>
      </p>
    </div>
  );
};

export default Register;
