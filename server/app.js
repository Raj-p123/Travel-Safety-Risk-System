const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');

const adminRoutes = require('./routes/adminRoutes');
const airQualityRoutes = require('./routes/airQualityRoutes');
const authRoutes = require('./routes/authRoutes');
const countryRoutes = require('./routes/countryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const destinationRoutes = require('./routes/destinationRoutes');
const disasterRoutes = require('./routes/disasterRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const healthRoutes = require('./routes/healthRoutes');
const issueReportRoutes = require('./routes/issueReportRoutes');
const newsRoutes = require('./routes/newsRoutes');
const riskRoutes = require('./routes/riskRoutes');
const savedPlaceRoutes = require('./routes/savedPlaceRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const travelOptionsRoutes = require('./routes/travelOptionsRoutes');
const tripRoutes = require('./routes/tripRoutes');
const weatherRoutes = require('./routes/weatherRoutes');

const app = express();

// Security headers with permissive CSP for Single Page App assets and WebSockets
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);

// Dynamic CORS configuration supporting local dev, Render domains, and CLIENT_URL
const allowedOrigins = process.env.CLIENT_URL
  ? (process.env.CLIENT_URL.includes(',')
      ? process.env.CLIENT_URL.split(',').map((s) => s.trim())
      : [process.env.CLIENT_URL.trim()])
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server, same-origin)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.endsWith('.onrender.com') ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, true);
      }
      // In production single-service deployment, allow same-origin/custom domains with credentials
      return callback(null, true);
    },
    credentials: true
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Travel Safety Risk API is running'
  });
});

// Mount All Backend API Routes
app.use('/api/admin', adminRoutes);
app.use('/api/air-quality', airQualityRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/country', countryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/disasters', disasterRoutes);
app.use('/api/emergency-contacts', emergencyRoutes);
app.use('/api/health-advisory', healthRoutes);
app.use('/api/issue-reports', issueReportRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/risks', riskRoutes);
app.use('/api/saved-places', savedPlaceRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/travel-options', travelOptionsRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/weather', weatherRoutes);

// Helper to dynamically resolve client dist directory
const getClientDistPath = () => {
  const candidateDistPaths = [
    path.resolve(__dirname, '../client/dist'),
    path.resolve(__dirname, 'client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
    path.resolve(process.cwd(), 'dist')
  ];
  return candidateDistPaths.find((p) => fs.existsSync(p)) || null;
};

const initialClientDistPath = getClientDistPath();

if (initialClientDistPath) {
  console.log(`[SafeRoute Production] Frontend build detected at: ${initialClientDistPath}`);
  // Serve static assets from frontend build
  app.use(express.static(initialClientDistPath));
} else {
  console.warn('[SafeRoute Production] Warning: client/dist not found at startup. Run `npm run build` to compile frontend.');
}

// SPA fallback for all non-API GET routes (e.g. /, /account, /alerts-notifications, /login, etc.)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const dist = getClientDistPath();
  if (dist && fs.existsSync(path.join(dist, 'index.html'))) {
    return res.sendFile(path.join(dist, 'index.html'));
  }
  next();
});

// Handle unknown API routes with JSON 404
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found'
  });
});

// Fallback 404 for unhandled requests
app.use((req, res) => {
  const dist = getClientDistPath();
  if (dist && req.method === 'GET' && !req.path.startsWith('/api') && fs.existsSync(path.join(dist, 'index.html'))) {
    return res.sendFile(path.join(dist, 'index.html'));
  }
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Central Error Handling Middleware
app.use((error, req, res, next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let errors;

  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with this value already exists';
  }

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(error.errors).map((validationError) => ({
      field: validationError.path,
      message: validationError.message
    }));
  }

  if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid format for resource identifier';
  }

  if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }

  if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
  });
});

module.exports = app;
