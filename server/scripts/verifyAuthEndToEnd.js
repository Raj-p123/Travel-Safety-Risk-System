require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const http = require('http');
const axios = require('axios');
const app = require('../app');
const User = require('../models/User');

const connectDB = require('../config/db');

const PORT = 5088;
const SERVER_URL = `http://localhost:${PORT}`;

const runAuthVerification = async () => {
  console.log('====================================================');
  console.log(' SafeRoute End-to-End Authentication Verification');
  console.log('====================================================\n');

  // 1. Connect to Database using configured MONGO_URI
  console.log('--- STEP 1: DATABASE CONNECTION VERIFICATION ---');
  await connectDB();
  const connectedDb = mongoose.connection.db.databaseName;
  console.log(`Connected Database Name: ${connectedDb}`);

  if (connectedDb !== 'travelSafetyDB') {
    throw new Error(`FAILED: Expected database 'travelSafetyDB' but got '${connectedDb}'`);
  }
  console.log('✓ Successfully connected to travelSafetyDB.\n');

  // 2. Start Test Express Server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`✓ Test HTTP server listening on port ${PORT}.\n`);

  try {
    // 3. Verify Restored Users Count
    console.log('--- STEP 2: VERIFY RESTORED USERS IN travelSafetyDB ---');
    const userCount = await User.countDocuments();
    console.log(`Total registered users in travelSafetyDB: ${userCount}`);
    if (userCount < 1) {
      throw new Error('FAILED: No users found in travelSafetyDB.users collection');
    }
    console.log('✓ Restored users collection verified.\n');

    // 4. Test Unauthenticated GET /api/auth/me (Should return 401, not 404)
    console.log('--- STEP 3: UNAUTHENTICATED GET /api/auth/me ---');
    try {
      await axios.get(`${SERVER_URL}/api/auth/me`);
      throw new Error('FAILED: Expected 401 for unauthenticated request');
    } catch (err) {
      console.log(`Response Status: ${err.response?.status} - ${err.response?.data?.message}`);
      if (err.response?.status !== 401) {
        throw new Error(`FAILED: Expected 401 but received ${err.response?.status}`);
      }
      console.log('✓ Unauthenticated GET /api/auth/me returned 401 Unauthorized cleanly.\n');
    }

    // 5. Test POST /api/auth/login with Restored User
    console.log('--- STEP 4: POST /api/auth/login WITH RESTORED CREDENTIALS ---');
    const loginPayload = {
      email: 'admin@safroute.com',
      password: 'ChangeMe@123'
    };

    const loginRes = await axios.post(`${SERVER_URL}/api/auth/login`, loginPayload);
    console.log('Login Response Status:', loginRes.status);
    console.log('Logged In User:', loginRes.data.data.user.name, `(${loginRes.data.data.user.email})`);
    console.log('Role:', loginRes.data.data.user.role);
    console.log('Token received in body:', Boolean(loginRes.data.data.token));

    const token = loginRes.data.data.token;
    if (!token || loginRes.status !== 200) {
      throw new Error('FAILED: Login failed to return token and user data');
    }
    console.log('✓ POST /api/auth/login authenticated successfully from travelSafetyDB.\n');

    // 6. Test Authenticated GET /api/auth/me via Authorization Bearer Header
    console.log('--- STEP 5: AUTHENTICATED GET /api/auth/me (BEARER TOKEN) ---');
    const meBearerRes = await axios.get(`${SERVER_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    console.log('GET /api/auth/me Status:', meBearerRes.status);
    console.log('Current User from /me:', meBearerRes.data.data.user.name, meBearerRes.data.data.user.email);

    if (
      meBearerRes.status !== 200 ||
      meBearerRes.data.data.user.email !== 'admin@safroute.com'
    ) {
      throw new Error('FAILED: GET /api/auth/me did not return correct user profile');
    }
    console.log('✓ GET /api/auth/me works correctly with Bearer token.\n');

    // 7. Test User Registration & Lifecycle
    console.log('--- STEP 6: TEST NEW USER REGISTRATION & /api/auth/me ---');
    const testEmail = `tester_${Date.now()}@example.com`;
    const regPayload = {
      name: 'Auth Test Traveler',
      email: testEmail,
      password: 'Password123!'
    };

    const regRes = await axios.post(`${SERVER_URL}/api/auth/register`, regPayload);
    console.log('Register Status:', regRes.status);
    console.log('Registered User:', regRes.data.data.user.name, regRes.data.data.user.email);

    const regToken = regRes.data.data.token;
    const meRegRes = await axios.get(`${SERVER_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${regToken}`
      }
    });

    if (meRegRes.data.data.user.email !== testEmail) {
      throw new Error('FAILED: Newly registered user could not fetch /api/auth/me');
    }
    console.log('✓ Newly registered user verified via /api/auth/me.\n');

    // Clean up temporary test user
    await User.deleteOne({ email: testEmail });

    console.log('====================================================');
    console.log(' ALL AUTHENTICATION VERIFICATION CHECKS PASSED (100%)');
    console.log('====================================================');
  } finally {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  }
};

runAuthVerification().catch((err) => {
  console.error('Verification Error:', err.message, err.response?.data || '');
  process.exit(1);
});
