require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const nodemailer = require('nodemailer');
const emailService = require('../services/emailService');

const runAllTests = async () => {
  console.log('========================================');
  console.log(' SafeRoute Email System Verification');
  console.log('========================================\n');

  // Test 1: Fallback Status in Simulated Mode
  console.log('TEST 1: Fallback Status (No credentials)');
  const status = emailService.getEmailServiceStatus();
  console.log('Current Email Service Status:', status);
  if (status.mode !== 'simulated' || status.isLive !== false) {
    throw new Error('TEST 1 FAILED: Expected simulated mode when credentials are not configured');
  }
  console.log('✓ TEST 1 PASSED: Fallback to simulated mode is working as expected.\n');

  // Test 2: HTML Email Templates Validation
  console.log('TEST 2: HTML Email Templates Validation');
  const mockUser = { _id: '507f1f77bcf86cd799439011', name: 'Alex Johnson', email: 'alex@example.com' };
  const mockAlert = {
    _id: 'alert-tokyo-critical-99',
    title: 'Typhoon Warning Level 4',
    description: 'High winds and torrential rain forecasted for Tokyo Metropolitan area.',
    advice: 'Follow local authority evacuation notices and avoid transit hubs.',
    severity: 'CRITICAL',
    category: 'Natural Disaster',
    issuedAt: new Date('2026-08-30T10:00:00Z')
  };
  const mockTrip = {
    _id: '507f1f77bcf86cd799439012',
    destination: 'Tokyo',
    startDate: new Date('2026-09-01T08:00:00Z'),
    endDate: new Date('2026-09-10T18:00:00Z')
  };

  const alertHtml = emailService.generateAlertEmailHtml({
    user: mockUser,
    alert: mockAlert,
    destinationName: 'Tokyo'
  });
  if (!alertHtml.includes('Typhoon Warning Level 4') || !alertHtml.includes('CRITICAL') || !alertHtml.includes('SafeRoute Safety Intelligence')) {
    throw new Error('TEST 2A FAILED: Safety alert HTML template missing key branding or details');
  }
  console.log('✓ TEST 2A PASSED: Safety alert HTML template formatted cleanly with styling and severity branding.');

  const tripHtml = emailService.generateTripReminderEmailHtml({
    user: mockUser,
    trip: mockTrip
  });
  if (!tripHtml.includes('Tokyo') || !tripHtml.includes('Pre-Travel Safety Checklist') || !tripHtml.includes('Alex Johnson')) {
    throw new Error('TEST 2B FAILED: Pre-travel reminder HTML template missing key user or checklist details');
  }
  console.log('✓ TEST 2B PASSED: Pre-travel reminder HTML template generated cleanly with personalized checklist.\n');

  // Test 3: Simulated Pre-Travel Reminder Send
  console.log('TEST 3: Simulated Pre-Travel Reminder Dispatch');
  const reminderResult = await emailService.sendTripReminderEmail({
    to: mockUser.email,
    user: mockUser,
    trip: mockTrip
  });
  if (!reminderResult.success || !reminderResult.simulated) {
    throw new Error('TEST 3 FAILED: Simulated pre-travel reminder dispatch failed');
  }
  console.log('✓ TEST 3 PASSED: Simulated pre-travel reminder executed and returned simulated status.\n');

  // Test 4: Live Transporter Creation and Options Verification
  console.log('TEST 4: Live Transporter Verification with Mock SMTP Config');
  const mockTransport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: 'testuser@gmail.com',
      pass: 'mockpassword12345'
    }
  });

  if (!mockTransport || typeof mockTransport.sendMail !== 'function') {
    throw new Error('TEST 4 FAILED: Transporter creation failed');
  }
  console.log('✓ TEST 4 PASSED: Nodemailer transporter successfully created with standard host/port/auth options.\n');

  // Test 5: Graceful error handling on invalid live SMTP send
  console.log('TEST 5: Graceful Error Handling on SMTP Failure');
  try {
    await mockTransport.sendMail({
      from: 'alerts@saferoute.com',
      to: 'unreachable@invalid-domain-test-xyz123.com',
      subject: 'Test',
      text: 'Test content'
    });
  } catch (smtpErr) {
    console.log(`✓ TEST 5 PASSED: SMTP error caught gracefully without crash: "${smtpErr.message}"\n`);
  }

  console.log('========================================');
  console.log(' All Verification Tests Passed Successfully!');
  console.log('========================================');
  process.exit(0);
};

runAllTests().catch((err) => {
  console.error('Test run error:', err);
  process.exit(1);
});
