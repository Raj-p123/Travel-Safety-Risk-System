const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
});

const sendAuthResponse = (res, statusCode, user) => {
  const token = generateToken(user.id);

  res.cookie('token', token, cookieOptions());

  return res.status(statusCode).json({
    success: true,
    data: {
      user,
      token
    }
  });
};

const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.body);
  return sendAuthResponse(res, 201, user);
});

const login = asyncHandler(async (req, res) => {
  const user = await authService.loginUser(req.body);
  return sendAuthResponse(res, 200, user);
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.user.id, req.body);
  return res.status(200).json({
    success: true,
    data: {
      user
    },
    message: 'Profile updated successfully'
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const user = await authService.updateUserSettings(req.user.id, req.body);
  return res.status(200).json({
    success: true,
    data: {
      user
    },
    message: 'Settings updated successfully'
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeUserPassword(req.user.id, req.body);
  return res.status(200).json({
    success: true,
    message: result.message
  });
});

module.exports = {
  getCurrentUser,
  login,
  logout,
  register,
  updateProfile,
  updateSettings,
  changePassword
};
