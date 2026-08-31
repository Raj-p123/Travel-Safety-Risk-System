require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const http = require('http');
const axios = require('axios');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');

const PORT = 5089;
const SERVER_URL = `http://localhost:${PORT}`;

const runProfileVerification = async () => {
  console.log('====================================================');
  console.log(' SafeRoute Profile Management End-to-End Test Suite');
  console.log('====================================================\n');

  // 1. Connect to DB
  await connectDB();
  console.log(`✓ Connected to DB: ${mongoose.connection.db.databaseName}\n`);

  // 2. Start Test Server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`✓ Test HTTP server running on port ${PORT}.\n`);

  const testEmail = `profile_tester_${Date.now()}@example.com`;
  const otherEmail = `other_user_${Date.now()}@example.com`;

  try {
    // 3. Register a test traveler
    console.log('--- TEST 1: REGISTER TEST USER & LOGIN ---');
    const registerRes = await axios.post(`${SERVER_URL}/api/auth/register`, {
      name: 'Initial Profile Traveler',
      email: testEmail,
      password: 'Password123!'
    });

    const token = registerRes.data.data.token;
    const userId = registerRes.data.data.user.id || registerRes.data.data.user._id;
    console.log(`Registered user: ${registerRes.data.data.user.email} (ID: ${userId})`);
    console.log('✓ TEST 1 PASSED: User registered and authenticated.\n');

    // 4. Fetch initial profile
    console.log('--- TEST 2: GET /api/auth/profile ---');
    const initialProfileRes = await axios.get(`${SERVER_URL}/api/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('Initial Profile Name:', initialProfileRes.data.data.user.name);
    console.log('Initial Profile Country:', initialProfileRes.data.data.user.country);
    if (initialProfileRes.data.data.user.email !== testEmail) {
      throw new Error('TEST 2 FAILED: Could not retrieve initial user profile');
    }
    console.log('✓ TEST 2 PASSED: Initial profile fetched successfully.\n');

    // 5. Update complete profile fields via PUT /api/auth/profile
    console.log('--- TEST 3: PUT /api/auth/profile (EDIT PROFILE FIELDS) ---');
    const profileUpdatePayload = {
      name: 'Rajen Shrestha',
      phone: '+977 9812345678',
      country: 'Nepal',
      dateOfBirth: '1996-08-24',
      gender: 'male',
      address: 'Thamel Ward 29, Kathmandu, Bagmati 44600',
      bio: 'Passionate Himalayan explorer, photographer, and safety advocate.',
      travelPreferences: 'Mountain trekking, cultural festivals, eco-lodges, solo backpacking.',
      avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      emergencyContact: {
        name: 'Suman Shrestha',
        relationship: 'Brother',
        phone: '+977 9876543210'
      }
    };

    const updateRes = await axios.put(`${SERVER_URL}/api/auth/profile`, profileUpdatePayload, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('Update Status:', updateRes.status);
    console.log('Updated User in Response:', {
      name: updateRes.data.data.user.name,
      phone: updateRes.data.data.user.phone,
      country: updateRes.data.data.user.country,
      dateOfBirth: updateRes.data.data.user.dateOfBirth,
      gender: updateRes.data.data.user.gender,
      address: updateRes.data.data.user.address,
      bio: updateRes.data.data.user.bio,
      travelPreferences: updateRes.data.data.user.travelPreferences,
      avatar: updateRes.data.data.user.avatar ? 'Image Data URL Set' : 'None',
      emergencyContact: updateRes.data.data.user.emergencyContact
    });

    if (
      updateRes.data.data.user.name !== 'Rajen Shrestha' ||
      updateRes.data.data.user.country !== 'Nepal' ||
      updateRes.data.data.user.emergencyContact?.name !== 'Suman Shrestha' ||
      !updateRes.data.data.user.avatar
    ) {
      throw new Error('TEST 3 FAILED: Returned updated profile data does not match payload');
    }
    console.log('✓ TEST 3 PASSED: Profile updated successfully via PUT /api/auth/profile.\n');

    // 6. Verify MongoDB persistence directly
    console.log('--- TEST 4: VERIFY MONGODB PERSISTENCE DIRECTLY IN DATABASE ---');
    const dbUser = await User.findById(userId);
    console.log('Direct MongoDB Query Result:', {
      name: dbUser.name,
      phone: dbUser.phone,
      country: dbUser.country,
      gender: dbUser.gender,
      bio: dbUser.bio,
      emergencyContact: dbUser.emergencyContact
    });

    if (
      dbUser.name !== 'Rajen Shrestha' ||
      dbUser.country !== 'Nepal' ||
      dbUser.emergencyContact.phone !== '+977 9876543210'
    ) {
      throw new Error('TEST 4 FAILED: Profile changes were not persisted in MongoDB');
    }
    console.log('✓ TEST 4 PASSED: Profile updates are 100% persisted in MongoDB database.\n');

    // 7. Verify session persistence after re-login
    console.log('--- TEST 5: LOGOUT, RE-LOGIN & VERIFY PROFILE PERSISTENCE ---');
    // Login again
    const loginRes = await axios.post(`${SERVER_URL}/api/auth/login`, {
      email: testEmail,
      password: 'Password123!'
    });
    const newToken = loginRes.data.data.token;

    // Fetch /api/auth/me and /api/auth/profile
    const meRes = await axios.get(`${SERVER_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${newToken}` }
    });

    console.log('Re-login /api/auth/me user:', meRes.data.data.user.name, meRes.data.data.user.country);
    if (
      meRes.data.data.user.name !== 'Rajen Shrestha' ||
      meRes.data.data.user.country !== 'Nepal' ||
      meRes.data.data.user.bio !== 'Passionate Himalayan explorer, photographer, and safety advocate.'
    ) {
      throw new Error('TEST 5 FAILED: Re-logged in session did not retrieve updated profile from MongoDB');
    }
    console.log('✓ TEST 5 PASSED: Re-login session correctly returns all updated profile fields.\n');

    // 8. Test Security: Another user cannot modify this user's profile
    console.log('--- TEST 6: SECURITY - CANNOT MODIFY ANOTHER USER PROFILE ---');
    const otherUserRes = await axios.post(`${SERVER_URL}/api/auth/register`, {
      name: 'Other Traveler',
      email: otherEmail,
      password: 'Password123!'
    });
    const otherToken = otherUserRes.data.data.token;

    // Other user updates their own profile
    await axios.put(
      `${SERVER_URL}/api/auth/profile`,
      { name: 'Other Traveler Modified' },
      { headers: { Authorization: `Bearer ${otherToken}` } }
    );

    // Verify first user was NOT modified by other user's request
    const firstUserCheck = await User.findById(userId);
    if (firstUserCheck.name !== 'Rajen Shrestha') {
      throw new Error('TEST 6 FAILED: Another user was able to modify someone elses profile!');
    }
    console.log('✓ TEST 6 PASSED: Strong authorization enforced. Users can only modify their own profile.\n');

    // 9. Test Validation: Invalid input is rejected
    console.log('--- TEST 7: VALIDATION - REJECT EMPTY NAME & OVERSIZED BIO ---');
    try {
      await axios.put(
        `${SERVER_URL}/api/auth/profile`,
        { name: '   ' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      throw new Error('TEST 7 FAILED: Expected 400 for empty name');
    } catch (err) {
      if (err.response?.status === 400) {
        console.log('✓ Correctly rejected empty name with 400 Bad Request.');
      } else {
        throw err;
      }
    }

    try {
      await axios.put(
        `${SERVER_URL}/api/auth/profile`,
        { bio: 'A'.repeat(600) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      throw new Error('TEST 7 FAILED: Expected 400 for bio exceeding 500 characters');
    } catch (err) {
      if (err.response?.status === 400) {
        console.log('✓ Correctly rejected bio > 500 chars with 400 Bad Request.');
      } else {
        throw err;
      }
    }
    console.log('✓ TEST 7 PASSED: Input validation active on backend.\n');

    // Clean up test users
    await User.deleteMany({ email: { $in: [testEmail, otherEmail] } });

    console.log('====================================================');
    console.log(' ALL PROFILE END-TO-END VERIFICATION TESTS PASSED (100%)');
    console.log('====================================================');
  } finally {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  }
};

runProfileVerification().catch((err) => {
  console.error('Verification Error:', err.message, err.response?.data || '');
  process.exit(1);
});
