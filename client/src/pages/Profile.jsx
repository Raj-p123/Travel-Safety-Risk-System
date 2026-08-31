import React, { useEffect, useRef, useState } from 'react';
import {
  FaBookOpen,
  FaCalendarAlt,
  FaCamera,
  FaCheckCircle,
  FaCompass,
  FaEdit,
  FaEnvelope,
  FaExclamationTriangle,
  FaGlobe,
  FaIdCard,
  FaLock,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSave,
  FaShieldAlt,
  FaTimes,
  FaTrash,
  FaUser,
  FaUserFriends,
  FaUserShield,
  FaVenusMars
} from 'react-icons/fa';

import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { useLanguage } from '../context/LanguageContext';

// Helper to format Date of Birth display
const formatDateDisplay = (dateStr) => {
  if (!dateStr) return 'Not specified';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

// Helper to compress and convert avatar image to base64 Data URL (< 150KB)
const compressImageFile = (file) => {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (!file.type.startsWith('image/')) {
      return reject(new Error('Please select a valid image file (JPEG, PNG, WebP).'));
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 300;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Failed to process image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
  });
};

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const { loadDashboard } = useDashboard();
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    country: 'India',
    dateOfBirth: '',
    gender: '',
    address: '',
    emergencyName: '',
    emergencyRelationship: '',
    emergencyPhone: '',
    bio: '',
    travelPreferences: '',
    avatar: ''
  });

  // Client-side Field Validation Errors
  const [errors, setErrors] = useState({});

  // Sync profile data from user object
  const syncFormData = (userData) => {
    const target = userData || user;
    if (target) {
      setFormData({
        name: target.name || '',
        phone: target.phone || '',
        country: target.country || 'India',
        dateOfBirth: target.dateOfBirth
          ? typeof target.dateOfBirth === 'string'
            ? target.dateOfBirth.split('T')[0]
            : new Date(target.dateOfBirth).toISOString().split('T')[0]
          : '',
        gender: target.gender || '',
        address: target.address || '',
        emergencyName: target.emergencyContact?.name || '',
        emergencyRelationship: target.emergencyContact?.relationship || '',
        emergencyPhone: target.emergencyContact?.phone || '',
        bio: target.bio || '',
        travelPreferences: target.travelPreferences || '',
        avatar: target.avatar || ''
      });
    }
  };

  useEffect(() => {
    syncFormData(user);
  }, [user]);

  useEffect(() => {
    loadDashboard().catch(() => {});
  }, [loadDashboard]);

  const showNotification = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback({ type: '', message: '' });
    }, 4500);
  };

  // Avatar upload handler
  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.size > 5 * 1024 * 1024) {
        showNotification('danger', 'Image size must be less than 5MB.');
        return;
      }

      const compressedBase64 = await compressImageFile(file);
      setFormData((prev) => ({ ...prev, avatar: compressedBase64 }));
      showNotification('success', 'Photo attached. Click "Save Changes" to apply.');
    } catch (err) {
      showNotification('danger', err.message || 'Error processing avatar.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    setFormData((prev) => ({ ...prev, avatar: '' }));
  };

  // Form input change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Full Name is required.';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters.';
    } else if (formData.name.trim().length > 80) {
      newErrors.name = 'Name cannot exceed 80 characters.';
    }

    if (formData.phone.trim()) {
      const phoneClean = formData.phone.replace(/[\s\-().]/g, '');
      if (!/^\+?[0-9]{7,16}$/.test(phoneClean)) {
        newErrors.phone = 'Please enter a valid phone number (e.g. +91 9876543210).';
      }
    }

    if (formData.emergencyPhone.trim()) {
      const emPhoneClean = formData.emergencyPhone.replace(/[\s\-().]/g, '');
      if (!/^\+?[0-9]{7,16}$/.test(emPhoneClean)) {
        newErrors.emergencyPhone = 'Please enter a valid emergency phone number.';
      }
    }

    if (formData.dateOfBirth) {
      const selectedDate = new Date(formData.dateOfBirth);
      const today = new Date();
      if (isNaN(selectedDate.getTime()) || selectedDate > today) {
        newErrors.dateOfBirth = 'Date of birth cannot be in the future.';
      }
    }

    if (formData.bio && formData.bio.length > 500) {
      newErrors.bio = 'Bio cannot exceed 500 characters.';
    }

    if (formData.travelPreferences && formData.travelPreferences.length > 500) {
      newErrors.travelPreferences = 'Travel preferences cannot exceed 500 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Save handler
  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();

    if (!validateForm()) {
      showNotification('danger', 'Please correct the errors in the form before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        avatar: formData.avatar,
        phone: formData.phone.trim(),
        country: formData.country.trim(),
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        address: formData.address.trim(),
        bio: formData.bio.trim(),
        travelPreferences: formData.travelPreferences.trim(),
        emergencyContact: {
          name: formData.emergencyName.trim(),
          relationship: formData.emergencyRelationship.trim(),
          phone: formData.emergencyPhone.trim()
        }
      };

      const updatedUser = await updateProfile(payload);
      syncFormData(updatedUser);
      setIsEditing(false);
      showNotification('success', 'Profile updated successfully and saved to your account.');
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.message ||
        'Failed to update profile. Please check your connection.';
      showNotification('danger', errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  // Cancel handler
  const handleCancel = () => {
    syncFormData(user);
    setErrors({});
    setIsEditing(false);
  };

  const userInitials = (user?.name || formData.name || 'Traveler')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const currentAvatar = isEditing ? formData.avatar : user?.avatar || formData.avatar;

  return (
    <section className="dashboard-content-page p-3 p-md-4">
      {/* PAGE HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 pb-3 border-bottom">
        <div>
          <span className="text-primary fw-bold text-uppercase small tracking-wider">
            {t('profile_badge', 'Identity & Account')}
          </span>
          <h1 className="h3 fw-bold text-dark mb-1">
            {t('profile_title', 'Traveler Profile Management')}
          </h1>
          <p className="text-muted small mb-0">
            {t(
              'profile_subtitle',
              'View and manage your personal traveler identity, emergency contacts, and travel preferences.'
            )}
          </p>
        </div>

        {/* TOP ACTION BUTTONS */}
        <div className="d-flex align-items-center gap-2">
          {!isEditing ? (
            <button
              className="btn btn-primary d-inline-flex align-items-center gap-2 px-3 shadow-sm"
              onClick={() => setIsEditing(true)}
              type="button"
            >
              <FaEdit /> {t('edit_profile', 'Edit Profile')}
            </button>
          ) : (
            <>
              <button
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-3"
                disabled={isSaving}
                onClick={handleCancel}
                type="button"
              >
                <FaTimes /> {t('cancel', 'Cancel')}
              </button>
              <button
                className="btn btn-primary d-inline-flex align-items-center gap-2 px-3 shadow-sm"
                disabled={isSaving}
                onClick={handleSaveProfile}
                type="button"
              >
                <FaSave /> {isSaving ? t('saving', 'Saving Changes...') : t('save_changes', 'Save Changes')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* FEEDBACK TOAST / BANNER */}
      {feedback.message && (
        <div
          className={`alert alert-${feedback.type} py-2 px-3 small d-flex align-items-center justify-content-between gap-2 mb-4 shadow-sm`}
          role="alert"
        >
          <div className="d-flex align-items-center gap-2">
            {feedback.type === 'success' ? (
              <FaCheckCircle className="text-success fs-5" />
            ) : (
              <FaExclamationTriangle className="text-danger fs-5" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            aria-label="Dismiss"
            className="btn-close"
            onClick={() => setFeedback({ type: '', message: '' })}
            type="button"
          />
        </div>
      )}

      {/* HERO PROFILE OVERVIEW CARD */}
      <div className="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
        <div className="d-flex flex-column flex-md-row align-items-center align-items-md-start gap-4">
          {/* AVATAR DISPLAY & EDIT CONTROLS */}
          <div className="position-relative text-center">
            <div
              className="profile-avatar profile-page-avatar mx-auto overflow-hidden d-flex align-items-center justify-content-center border shadow-sm"
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '30px',
                backgroundColor: '#0d6efd',
                color: '#ffffff',
                fontSize: '2rem',
                fontWeight: 700
              }}
            >
              {currentAvatar ? (
                <img
                  alt={user?.name || 'Avatar'}
                  className="w-100 h-100 object-fit-cover"
                  src={currentAvatar}
                />
              ) : (
                userInitials || 'TS'
              )}
            </div>

            {/* In Edit Mode: Upload / Remove Avatar Buttons */}
            {isEditing && (
              <div className="mt-2 d-flex justify-content-center gap-2">
                <input
                  accept="image/png, image/jpeg, image/webp"
                  className="d-none"
                  onChange={handleAvatarFileChange}
                  ref={fileInputRef}
                  type="file"
                />
                <button
                  className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload photo from device"
                  type="button"
                >
                  <FaCamera /> {t('upload_photo', 'Photo')}
                </button>
                {formData.avatar && (
                  <button
                    className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                    onClick={handleRemoveAvatar}
                    title="Remove custom photo"
                    type="button"
                  >
                    <FaTrash /> {t('remove_photo', 'Remove')}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* USER HEADLINE & IDENTITY */}
          <div className="flex-grow-1 text-center text-md-start">
            <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 mb-1">
              <h2 className="h4 fw-bold text-dark mb-0">{user?.name || formData.name}</h2>
              <span
                className={`badge px-2.5 py-1.5 rounded-pill ${
                  user?.role === 'admin'
                    ? 'bg-danger-subtle text-danger border border-danger-subtle'
                    : 'bg-primary-subtle text-primary border border-primary-subtle'
                }`}
              >
                {user?.role === 'admin' ? (
                  <>
                    <FaUserShield className="me-1" /> {t('platform_admin', 'Platform Administrator')}
                  </>
                ) : (
                  <>
                    <FaShieldAlt className="me-1" /> {t('verified_traveler', 'Verified Traveler')}
                  </>
                )}
              </span>
            </div>

            <div className="text-muted small mb-2 d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-3">
              <span className="d-inline-flex align-items-center gap-1">
                <FaEnvelope className="text-primary" /> {user?.email}
              </span>
              {(user?.phone || formData.phone) && (
                <span className="d-inline-flex align-items-center gap-1">
                  <FaPhoneAlt className="text-success" /> {user?.phone || formData.phone}
                </span>
              )}
              <span className="d-inline-flex align-items-center gap-1">
                <FaGlobe className="text-info" /> {user?.country || formData.country || 'India'}
              </span>
            </div>

            {(user?.bio || formData.bio) && (
              <p className="text-secondary small mb-0 mt-2 bg-light p-2.5 rounded-3 border">
                <em>"{user?.bio || formData.bio}"</em>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW MODE */}
      {/* ========================================================================= */}
      {!isEditing ? (
        <div className="row g-4">
          {/* SECTION 1: PERSONAL DETAILS CARD */}
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h3 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <FaIdCard className="text-primary" /> {t('personal_info_title', 'Personal & Contact Information')}
                </h3>
                <span className="badge bg-light text-muted border">{t('read_only_badge', 'Read Only')}</span>
              </div>

              <div className="row g-3">
                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaUser className="me-1 text-primary" /> {t('full_name', 'Full Name')}
                    </span>
                    <strong className="text-dark d-block">{user?.name || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaEnvelope className="me-1 text-primary" /> {t('registered_email', 'Registered Email')}
                    </span>
                    <strong className="text-dark d-block text-truncate" title={user?.email}>
                      {user?.email || 'Not provided'}
                    </strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaPhoneAlt className="me-1 text-success" /> {t('phone_number', 'Phone Number')}
                    </span>
                    <strong className="text-dark d-block">{user?.phone || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaGlobe className="me-1 text-info" /> {t('country', 'Country of Residence')}
                    </span>
                    <strong className="text-dark d-block">{user?.country || 'India'}</strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaCalendarAlt className="me-1 text-warning" /> {t('date_of_birth', 'Date of Birth')}
                    </span>
                    <strong className="text-dark d-block">
                      {formatDateDisplay(user?.dateOfBirth)}
                    </strong>
                  </div>
                </div>

                <div className="col-sm-6">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaVenusMars className="me-1 text-danger" /> {t('gender', 'Gender')}
                    </span>
                    <strong className="text-dark d-block text-capitalize">
                      {user?.gender
                        ? user.gender.replace('_', ' ')
                        : 'Not specified'}
                    </strong>
                  </div>
                </div>

                <div className="col-12">
                  <div className="p-3 bg-light rounded-3 border">
                    <span className="text-muted small fw-semibold d-block mb-1">
                      <FaMapMarkerAlt className="me-1 text-danger" /> {t('address', 'Residential / Mailing Address')}
                    </span>
                    <strong className="text-dark d-block">
                      {user?.address || 'Not provided'}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: EMERGENCY CONTACT & PREFERENCES CARD */}
          <div className="col-lg-5">
            <div className="d-flex flex-column gap-4 h-100">
              {/* Emergency Contact */}
              <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
                <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                  <h3 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                    <FaUserFriends className="text-danger" /> {t('emergency_contact_title', 'Designated Emergency Contact')}
                  </h3>
                </div>
                <div className="p-3 bg-danger-subtle bg-opacity-25 rounded-3 border border-danger-subtle mb-3">
                  <div className="mb-2">
                    <span className="text-muted small d-block">{t('emergency_name', 'Contact Person')}</span>
                    <strong className="text-dark">
                      {user?.emergencyContact?.name || 'Not configured'}
                    </strong>
                  </div>
                  <div className="mb-2">
                    <span className="text-muted small d-block">{t('emergency_relation', 'Relationship')}</span>
                    <strong className="text-dark">
                      {user?.emergencyContact?.relationship || 'Not specified'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted small d-block">{t('emergency_phone', 'Emergency Hotline')}</span>
                    <strong className="text-danger">
                      {user?.emergencyContact?.phone || 'Not configured'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Travel Preferences & Bio Card */}
              <div className="card border-0 shadow-sm rounded-4 p-4 bg-white flex-grow-1">
                <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                  <h3 className="h6 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                    <FaCompass className="text-primary" /> {t('travel_preferences_title', 'Travel Style & Preferences')}
                  </h3>
                </div>

                <div className="mb-3">
                  <span className="text-muted small fw-semibold d-block mb-1">
                    <FaCompass className="me-1 text-primary" /> {t('travel_preferences', 'Travel Preferences')}
                  </span>
                  <p className="text-dark small bg-light p-3 rounded-3 border mb-0">
                    {user?.travelPreferences || 'No specific travel style configured yet.'}
                  </p>
                </div>

                <div>
                  <span className="text-muted small fw-semibold d-block mb-1">
                    <FaBookOpen className="me-1 text-info" /> {t('traveler_bio_title', 'Traveler Bio & Notes')}
                  </span>
                  <p className="text-dark small bg-light p-3 rounded-3 border mb-0">
                    {user?.bio || 'No traveler bio written yet.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* EDIT MODE FORM */
        /* ========================================================================= */
        <form onSubmit={handleSaveProfile}>
          <div className="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
              <div>
                <h3 className="h5 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                  <FaEdit className="text-primary" /> {t('edit_profile', 'Edit Profile Details')}
                </h3>
                <p className="text-muted small mb-0">
                  {t('profile_subtitle', 'Update your personal information, travel style, and emergency details.')}
                </p>
              </div>
              <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-3 py-1.5 rounded-pill">
                {t('editing_mode_badge', 'Editing Mode')}
              </span>
            </div>

            <div className="row g-3">
              {/* Full Name */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">
                  {t('full_name', 'Full Name')} <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaUser />
                  </span>
                  <input
                    className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                    name="name"
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                    type="text"
                    value={formData.name}
                  />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>
              </div>

              {/* Registered Email (Protected) */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">
                  {t('registered_email', 'Registered Email Address')} <FaLock className="ms-1 text-muted small" />
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaEnvelope />
                  </span>
                  <input
                    className="form-control bg-light"
                    disabled
                    readOnly
                    type="email"
                    value={user?.email || ''}
                  />
                </div>
                <small className="text-muted" style={{ fontSize: '11px' }}>
                  {t('email_protected_note', 'Registered email cannot be changed directly for account security.')}
                </small>
              </div>

              {/* Phone Number */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">{t('phone_number', 'Contact Phone Number')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaPhoneAlt />
                  </span>
                  <input
                    className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                    name="phone"
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                    type="tel"
                    value={formData.phone}
                  />
                  {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                </div>
              </div>

              {/* Country of Residence */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">{t('country', 'Country of Residence')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaGlobe />
                  </span>
                  <input
                    className="form-control"
                    name="country"
                    onChange={handleChange}
                    placeholder="e.g. India, United States, United Kingdom"
                    type="text"
                    value={formData.country}
                  />
                </div>
              </div>

              {/* Date of Birth */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">{t('date_of_birth', 'Date of Birth')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaCalendarAlt />
                  </span>
                  <input
                    className={`form-control ${errors.dateOfBirth ? 'is-invalid' : ''}`}
                    max={new Date().toISOString().split('T')[0]}
                    name="dateOfBirth"
                    onChange={handleChange}
                    type="date"
                    value={formData.dateOfBirth}
                  />
                  {errors.dateOfBirth && (
                    <div className="invalid-feedback">{errors.dateOfBirth}</div>
                  )}
                </div>
              </div>

              {/* Gender */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark">{t('gender', 'Gender')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaVenusMars />
                  </span>
                  <select
                    className="form-select"
                    name="gender"
                    onChange={handleChange}
                    value={formData.gender}
                  >
                    <option value="">{t('select_gender', 'Select Gender')}</option>
                    <option value="male">{t('gender_male', 'Male')}</option>
                    <option value="female">{t('gender_female', 'Female')}</option>
                    <option value="other">{t('gender_other', 'Other')}</option>
                    <option value="prefer_not_to_say">{t('gender_prefer_not_to_say', 'Prefer not to say')}</option>
                  </select>
                </div>
              </div>

              {/* Address */}
              <div className="col-12">
                <label className="form-label small fw-bold text-dark">
                  {t('address', 'Residential / Mailing Address')}
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <FaMapMarkerAlt />
                  </span>
                  <input
                    className="form-control"
                    name="address"
                    onChange={handleChange}
                    placeholder="Street, City, State/Province, Postal Code"
                    type="text"
                    value={formData.address}
                  />
                </div>
              </div>

              {/* Emergency Contact Section */}
              <div className="col-12 mt-4 pt-3 border-top">
                <h4 className="h6 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                  <FaUserFriends className="text-danger" /> {t('emergency_contact_title', 'Designated Emergency Contact')}
                </h4>
                <p className="text-muted small mb-3">
                  {t('emergency_help_text', 'This contact is immediately referenced during active disaster warnings or safety escalations.')}
                </p>
              </div>

              <div className="col-md-4">
                <label className="form-label small fw-bold text-dark">{t('emergency_name', 'Contact Name')}</label>
                <input
                  className="form-control"
                  name="emergencyName"
                  onChange={handleChange}
                  placeholder="e.g. Sarah Jenkins"
                  type="text"
                  value={formData.emergencyName}
                />
              </div>

              <div className="col-md-4">
                <label className="form-label small fw-bold text-dark">{t('emergency_relation', 'Relationship')}</label>
                <input
                  className="form-control"
                  name="emergencyRelationship"
                  onChange={handleChange}
                  placeholder="e.g. Spouse / Parent / Sibling"
                  type="text"
                  value={formData.emergencyRelationship}
                />
              </div>

              <div className="col-md-4">
                <label className="form-label small fw-bold text-dark">{t('emergency_phone', 'Emergency Phone Number')}</label>
                <input
                  className={`form-control ${errors.emergencyPhone ? 'is-invalid' : ''}`}
                  name="emergencyPhone"
                  onChange={handleChange}
                  placeholder="+91 9988776655"
                  type="tel"
                  value={formData.emergencyPhone}
                />
                {errors.emergencyPhone && (
                  <div className="invalid-feedback">{errors.emergencyPhone}</div>
                )}
              </div>

              {/* Travel Preferences & Bio Section */}
              <div className="col-12 mt-4 pt-3 border-top">
                <h4 className="h6 fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                  <FaCompass className="text-primary" /> {t('travel_preferences_title', 'Travel Style & Traveler Bio')}
                </h4>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark d-flex justify-content-between">
                  <span>{t('travel_preferences', 'Travel Preferences & Styles')}</span>
                  <span className="text-muted" style={{ fontSize: '11px' }}>
                    {formData.travelPreferences.length}/500
                  </span>
                </label>
                <textarea
                  className="form-control"
                  maxLength={500}
                  name="travelPreferences"
                  onChange={handleChange}
                  placeholder="e.g. Solo backpacking, luxury resorts, eco-tourism, mountain trekking, cultural festivals"
                  rows={3}
                  value={formData.travelPreferences}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-bold text-dark d-flex justify-content-between">
                  <span>{t('bio', 'Traveler Bio & Medical / Dietary Notes')}</span>
                  <span className="text-muted" style={{ fontSize: '11px' }}>
                    {formData.bio.length}/500
                  </span>
                </label>
                <textarea
                  className="form-control"
                  maxLength={500}
                  name="bio"
                  onChange={handleChange}
                  placeholder="e.g. Avid photographer and solo traveler. No major medical conditions."
                  rows={3}
                  value={formData.bio}
                />
              </div>

              {/* FORM ACTION BUTTONS */}
              <div className="col-12 mt-4 pt-3 border-top d-flex justify-content-end gap-2">
                <button
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSaving}
                  onClick={handleCancel}
                  type="button"
                >
                  <FaTimes /> {t('cancel', 'Cancel')}
                </button>
                <button
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4 shadow-sm"
                  disabled={isSaving}
                  type="submit"
                >
                  <FaSave /> {isSaving ? t('saving', 'Saving Changes...') : t('save_changes', 'Save Changes')}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </section>
  );
};

export default Profile;
