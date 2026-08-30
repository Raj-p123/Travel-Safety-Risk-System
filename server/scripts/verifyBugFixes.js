require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const http = require('http');
const axios = require('axios');
const { io: ioClient } = require('../../client/node_modules/socket.io-client');
const app = require('../app');
const { initSocket, emitNewAlert } = require('../socket');
const countryService = require('../services/countryService');
const generateToken = require('../utils/generateToken');
const User = require('../models/User');
const AlertSubscription = require('../models/AlertSubscription');

const PORT = 5099;
const SERVER_URL = `http://localhost:${PORT}`;

const runVerification = async () => {
  console.log('====================================================');
  console.log(' SafeRoute Bug Fix Phase Verification Suite');
  console.log('====================================================\n');

  // Connect to DB
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/travelSafetyDB');
  console.log('✓ MongoDB connected.');

  // Start temporary test server instance
  const server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`✓ Test server running on port ${PORT}.\n`);

  try {
    // ----------------------------------------------------
    // TEST 1: Country API 503 Fix
    // ----------------------------------------------------
    console.log('--- TEST 1: COUNTRY API FOR "NP" & OTHER COUNTRIES ---');
    const nepalRes = await axios.get(`${SERVER_URL}/api/country`, { params: { country: 'NP' } });
    console.log('Nepal API Status:', nepalRes.status);
    console.log('Nepal Data:', {
      countryName: nepalRes.data.data.country.countryName,
      capital: nepalRes.data.data.country.capital,
      currency: nepalRes.data.data.country.currency,
      callingCode: nepalRes.data.data.country.callingCode
    });

    if (nepalRes.status !== 200 || nepalRes.data.data.country.countryName !== 'Nepal') {
      throw new Error('TEST 1 FAILED: Country API did not return Nepal data');
    }
    console.log('✓ TEST 1 PASSED: Country API for "NP" returned 200 OK without 503 error.\n');

    // ----------------------------------------------------
    // TEST 2: AUTH /api/auth/me Verification
    // ----------------------------------------------------
    console.log('--- TEST 2: AUTH /api/auth/me WITH & WITHOUT TOKEN ---');
    // Test 2A: Without token (should be 401 handled cleanly)
    try {
      await axios.get(`${SERVER_URL}/api/auth/me`);
      throw new Error('Expected 401 when unauthenticated');
    } catch (err) {
      if (err.response?.status === 401) {
        console.log('✓ 2A: Unauthenticated /api/auth/me returned expected 401 cleanly.');
      } else {
        throw err;
      }
    }

    // Create or find a test user
    let testUser = await User.findOne({ email: 'test_bugfix_user@example.com' });
    if (!testUser) {
      testUser = await User.create({
        name: 'BugFix Tester',
        email: 'test_bugfix_user@example.com',
        password: 'Password123!',
        role: 'user'
      });
    }

    const testToken = generateToken(testUser._id);

    // Test 2B: With Authorization header (Bearer token)
    const meRes = await axios.get(`${SERVER_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${testToken}` }
    });
    console.log('Auth Me User:', meRes.data.data.user.name, meRes.data.data.user.email);
    if (meRes.status !== 200 || meRes.data.data.user.email !== testUser.email) {
      throw new Error('TEST 2B FAILED: Could not retrieve current user with token');
    }
    console.log('✓ TEST 2 PASSED: /api/auth/me works correctly for authenticated session.\n');

    // ----------------------------------------------------
    // TEST 3 & 4: SOCKET.IO CONNECTION & SINGLE NOTIFICATION DELIVERY
    // ----------------------------------------------------
    console.log('--- TEST 3 & 4: SOCKET.IO CONNECT & SINGLE NOTIFICATION DELIVERY ---');

    // Ensure user has subscription to Tokyo
    await AlertSubscription.deleteMany({ user: testUser._id });
    await AlertSubscription.create({
      user: testUser._id,
      destination: { city: 'Tokyo', country: 'Japan' },
      destinationKey: 'tokyo',
      categories: ['Weather', 'Security'],
      isActive: true,
      emailNotifications: true,
      minSeverity: 'High'
    });

    // Connect Socket.IO client with testToken
    const clientSocket = ioClient(SERVER_URL, {
      auth: { token: testToken },
      transports: ['polling', 'websocket']
    });

    await new Promise((resolve, reject) => {
      clientSocket.on('connect', () => {
        console.log('✓ Client Socket connected with ID:', clientSocket.id);
        resolve();
      });
      clientSocket.on('connect_error', (err) => {
        reject(new Error(`Socket connection error: ${err.message}`));
      });
      setTimeout(() => reject(new Error('Socket connection timed out')), 5000);
    });

    let receivedAlerts = [];
    clientSocket.on('new_alert', (alert) => {
      console.log(`[Socket Event Received]: "${alert.title}" (ID: ${alert.id || alert._id})`);
      receivedAlerts.push(alert);
    });

    // Emit ONE HIGH safety alert for Tokyo
    const testAlert = {
      _id: 'test-tokyo-alert-999',
      id: 'test-tokyo-alert-999',
      title: 'Test High Safety Alert',
      description: 'Severe typhoon approach.',
      category: 'Weather',
      severity: 'HIGH',
      destinationName: 'Tokyo',
      destination: { city: 'Tokyo', country: 'Japan' },
      issuedAt: new Date()
    };

    console.log('Emitting 1 test alert for Tokyo...');
    await emitNewAlert(testAlert, 'Tokyo');

    // Wait 1.5 seconds for socket event propagation
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log(`Total "new_alert" socket events received by subscriber: ${receivedAlerts.length}`);

    if (receivedAlerts.length !== 1) {
      throw new Error(`TEST 4 FAILED: Expected exactly 1 alert event, but received ${receivedAlerts.length}`);
    }
    console.log('✓ TEST 3 & 4 PASSED: Socket connected smoothly and subscriber received EXACTLY ONE real-time notification!\n');

    // Clean up
    clientSocket.disconnect();
    await AlertSubscription.deleteMany({ user: testUser._id });
    await User.deleteMany({ email: 'test_bugfix_user@example.com' });

    console.log('====================================================');
    console.log(' ALL 4 BUG FIX VERIFICATION TESTS PASSED (100%)');
    console.log('====================================================');
  } finally {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  }
};

runVerification().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
