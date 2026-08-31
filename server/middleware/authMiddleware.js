const jwt = require('jsonwebtoken');

const authService = require('../services/authService');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  const bearerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  if (!process.env.JWT_SECRET) {
    throw new AppError('JWT_SECRET is not configured', 500);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  let user;
  try {
    user = await authService.getUserById(decoded.id);
  } catch (err) {
    throw new AppError('The user belonging to this token no longer exists', 401);
  }

  if (!user) {
    throw new AppError('The user belonging to this token no longer exists', 401);
  }

  req.user = user;
  return next();
});

const optionalProtect = asyncHandler(async (req, res, next) => {
  const bearerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    req.user = null;
    return next();
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = await authService.getUserById(decoded.id);
  } catch {
    req.user = null;
  }

  return next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('You are not allowed to access this resource', 403));
  }

  return next();
};

module.exports = {
  authorize,
  optionalProtect,
  protect
};
