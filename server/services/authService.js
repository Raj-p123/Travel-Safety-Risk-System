const User = require('../models/User');
const AppError = require('../utils/appError');

const sanitizeUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar || '',
  country: user.country || 'India',
  phone: user.phone || '',
  dateOfBirth: user.dateOfBirth || '',
  gender: user.gender || '',
  address: user.address || '',
  bio: user.bio || '',
  travelPreferences: user.travelPreferences || '',
  theme: user.theme || 'system',
  notifications: user.notifications || {
    emailAlerts: true,
    criticalSafety: true,
    weatherAlerts: true,
    tripUpdates: true
  },
  emergencyContact: user.emergencyContact || {
    name: '',
    relationship: '',
    phone: ''
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'user'
  });

  return sanitizeUser(user);
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  return sanitizeUser(user);
};

const getUserById = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return sanitizeUser(user);
};

const updateUserProfile = async (userId, updateData) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (updateData.name !== undefined) {
    const trimmed = String(updateData.name).trim();
    if (!trimmed) {
      throw new AppError('Name cannot be empty', 400);
    }
    user.name = trimmed;
  }

  if (updateData.avatar !== undefined) {
    user.avatar = String(updateData.avatar).trim();
  }

  if (updateData.country !== undefined) {
    user.country = String(updateData.country).trim();
  }

  if (updateData.phone !== undefined) {
    user.phone = String(updateData.phone).trim();
  }

  if (updateData.dateOfBirth !== undefined) {
    user.dateOfBirth = String(updateData.dateOfBirth).trim();
  }

  if (updateData.gender !== undefined) {
    user.gender = String(updateData.gender).trim();
  }

  if (updateData.address !== undefined) {
    user.address = String(updateData.address).trim();
  }

  if (updateData.bio !== undefined) {
    user.bio = String(updateData.bio).trim();
  }

  if (updateData.travelPreferences !== undefined) {
    user.travelPreferences = String(updateData.travelPreferences).trim();
  }

  if (updateData.theme !== undefined) {
    user.theme = updateData.theme;
  }

  if (updateData.notifications) {
    user.notifications = {
      ...(user.notifications?.toObject?.() || user.notifications || {}),
      ...updateData.notifications
    };
  }

  if (updateData.emergencyContact) {
    user.emergencyContact = {
      ...(user.emergencyContact?.toObject?.() || user.emergencyContact || {}),
      ...(updateData.emergencyContact.name !== undefined && {
        name: String(updateData.emergencyContact.name).trim()
      }),
      ...(updateData.emergencyContact.relationship !== undefined && {
        relationship: String(updateData.emergencyContact.relationship).trim()
      }),
      ...(updateData.emergencyContact.phone !== undefined && {
        phone: String(updateData.emergencyContact.phone).trim()
      })
    };
  }

  await user.save();
  return sanitizeUser(user);
};

const updateUserSettings = async (userId, updateData) => {
  return updateUserProfile(userId, updateData);
};

const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }

  if (newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters long.', 400);
  }

  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Incorrect current password.', 401);
  }

  user.password = newPassword;
  await user.save();

  return { message: 'Password successfully updated' };
};

module.exports = {
  getUserById,
  loginUser,
  registerUser,
  sanitizeUser,
  updateUserProfile,
  updateUserSettings,
  changeUserPassword
};
