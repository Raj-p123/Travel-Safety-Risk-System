const nodemailer = require('nodemailer');
const AlertSubscription = require('../models/AlertSubscription');
const NotificationLog = require('../models/NotificationLog');
const User = require('../models/User');

// Configuration from environment variables
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_SERVICE = process.env.SMTP_SERVICE;
const SMTP_SECURE =
  process.env.SMTP_SECURE === 'true' ||
  (process.env.SMTP_SECURE === undefined && SMTP_PORT === 465);

const EMAIL_FROM =
  process.env.EMAIL_FROM || 'SafeRoute Safety Alerts <alerts@saferoute.com>';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

let transporter = null;
let emailMode = 'unconfigured';

// Initialize transporter
const initTransporter = () => {
  const hasCredentials = Boolean(
    (SMTP_HOST || SMTP_SERVICE) && SMTP_USER && SMTP_PASS
  );

  if (hasCredentials) {
    try {
      const transportConfig = SMTP_SERVICE
        ? {
            service: SMTP_SERVICE,
            auth: {
              user: SMTP_USER,
              pass: SMTP_PASS
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
          }
        : {
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: SMTP_SECURE,
            auth: {
              user: SMTP_USER,
              pass: SMTP_PASS
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
          };

      transporter = nodemailer.createTransport(transportConfig);
      emailMode = 'live';
      console.log(
        `[SafeRoute Email] Live SMTP transporter configured (${SMTP_SERVICE || SMTP_HOST}:${SMTP_PORT})`
      );

      // Asynchronously verify SMTP connection without blocking server startup
      transporter
        .verify()
        .then(() => {
          console.log(
            `[SafeRoute Email] Live SMTP connection verified and ready for delivery.`
          );
        })
        .catch((verifyErr) => {
          console.warn(
            `[SafeRoute Email] Live SMTP verification notice: ${verifyErr.message}. Outbound emails will attempt delivery on trigger.`
          );
        });
    } catch (err) {
      console.warn(
        `[SafeRoute Email] Failed to initialize live SMTP: ${err.message}. Falling back to simulated mode.`
      );
      transporter = null;
      emailMode = 'simulated';
    }
  } else {
    emailMode = 'simulated';
    transporter = null;
    console.log(
      '[SafeRoute Email] No live SMTP credentials found in server/.env. Running in simulated development mode.'
    );
  }
};

initTransporter();

const getEmailServiceStatus = () => ({
  mode: emailMode,
  isLive: emailMode === 'live',
  fromAddress: EMAIL_FROM,
  clientUrl: CLIENT_URL
});

// Category mapping helper
const mapCategory = (cat = '') => {
  const upper = cat.toUpperCase();
  if (upper.includes('WEATHER')) return 'Weather';
  if (upper.includes('AIR')) return 'Air Quality';
  if (upper.includes('HEALTH')) return 'Health';
  if (upper.includes('DISASTER')) return 'Natural Disaster';
  if (upper.includes('POLITICAL') || upper.includes('SECURITY')) return 'Security';
  return 'General';
};

// Generate HTML email template for Safety Alerts
const generateAlertEmailHtml = ({ user, alert, destinationName }) => {
  const severity = (alert.severity || 'HIGH').toUpperCase();
  const isCritical = severity === 'CRITICAL';
  const bannerBg = isCritical ? '#dc2626' : '#ea580c';
  const category = alert.category || 'Security';
  const dateFormatted = new Date(
    alert.issuedAt || alert.createdAt || Date.now()
  ).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SafeRoute Safety Alert</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: #0f172a; padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; }
    .header h1 { margin: 0; font-size: 18px; color: #ffffff; letter-spacing: -0.02em; }
    .header span { font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }
    .banner { background: ${bannerBg}; color: #ffffff; padding: 14px 24px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; display: flex; align-items: center; gap: 8px; }
    .content { padding: 24px; }
    .meta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .meta-pill { background: #f8fafc; border: 1px solid #e2e8f0; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; color: #475569; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 12px; line-height: 1.3; }
    .desc { font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 20px; }
    .advisory-box { background: #fff7ed; border-left: 4px solid #f97316; padding: 14px 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px; }
    .advisory-box strong { display: block; font-size: 13px; color: #9a3412; margin-bottom: 4px; text-transform: uppercase; }
    .advisory-box p { margin: 0; font-size: 13px; color: #7c2d12; line-height: 1.5; }
    .btn-container { text-align: center; margin-bottom: 24px; }
    .btn { display: inline-block; background: #0d6efd; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 700; }
    .footer { background: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.5; text-align: center; }
    .footer a { color: #0d6efd; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SafeRoute Safety Intelligence</h1>
      <span>Live Alert</span>
    </div>
    <div class="banner">
      ⚠️ ${severity} SAFETY ALERT: ${destinationName.toUpperCase()}
    </div>
    <div class="content">
      <div class="meta-row">
        <span class="meta-pill">Destination: <strong>${destinationName}</strong></span>
        <span class="meta-pill">Category: <strong>${category}</strong></span>
        <span class="meta-pill">Issued: <strong>${dateFormatted}</strong></span>
      </div>

      <h2 class="title">${alert.title}</h2>
      <p class="desc">${alert.description}</p>

      ${
        alert.advice
          ? `
      <div class="advisory-box">
        <strong>Safety Advisory & Recommendations</strong>
        <p>${alert.advice}</p>
      </div>`
          : ''
      }

      <div class="btn-container">
        <a href="${CLIENT_URL}/risk-dashboard" class="btn">Open Risk Dashboard</a>
      </div>
    </div>
    <div class="footer">
      You are receiving this email because you subscribed to safety alerts for <strong>${destinationName}</strong> on SafeRoute.<br>
      To manage your alert subscriptions, visit your <a href="${CLIENT_URL}/alerts-notifications">Alert Subscriptions</a> page.
    </div>
  </div>
</body>
</html>
`;
};

// Generate HTML email template for Pre-Travel Reminders
const generateTripReminderEmailHtml = ({ user, trip }) => {
  const destination = trip.destination || 'Destination';
  const startDateFormatted = new Date(trip.startDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const endDateFormatted = trip.endDate
    ? new Date(trip.endDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : null;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SafeRoute Pre-Travel Reminder</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: #0f172a; padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; }
    .header h1 { margin: 0; font-size: 18px; color: #ffffff; letter-spacing: -0.02em; }
    .header span { font-size: 12px; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
    .banner { background: #0284c7; color: #ffffff; padding: 14px 24px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
    .content { padding: 24px; }
    .greeting { font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 12px; }
    .title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 16px; line-height: 1.3; }
    .desc { font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 20px; }
    .trip-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
    .trip-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; border-bottom: 1px solid #edf2f7; }
    .trip-row:last-child { border-bottom: none; }
    .trip-label { color: #64748b; font-weight: 600; }
    .trip-value { color: #0f172a; font-weight: 700; }
    .checklist { background: #f0fdf4; border-left: 4px solid #22c55e; padding: 14px 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px; }
    .checklist strong { display: block; font-size: 13px; color: #15803d; margin-bottom: 8px; text-transform: uppercase; }
    .checklist ul { margin: 0; padding-left: 18px; font-size: 13px; color: #166534; line-height: 1.6; }
    .btn-container { text-align: center; margin-bottom: 24px; }
    .btn { display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 700; }
    .footer { background: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.5; text-align: center; }
    .footer a { color: #0284c7; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SafeRoute Travel Assistant</h1>
      <span>Pre-Travel Briefing</span>
    </div>
    <div class="banner">
      ✈️ Upcoming Departure: ${destination.toUpperCase()}
    </div>
    <div class="content">
      <div class="greeting">Hello ${user?.name || 'Traveler'},</div>
      <h2 class="title">Your trip to ${destination} begins soon!</h2>
      <p class="desc">
        Your scheduled departure to <strong>${destination}</strong> is coming up. Here is your pre-departure safety briefing and itinerary overview.
      </p>

      <div class="trip-card">
        <div class="trip-row">
          <span class="trip-label">Destination</span>
          <span class="trip-value">${destination}</span>
        </div>
        <div class="trip-row">
          <span class="trip-label">Departure Date</span>
          <span class="trip-value">${startDateFormatted}</span>
        </div>
        ${
          endDateFormatted
            ? `
        <div class="trip-row">
          <span class="trip-label">Return Date</span>
          <span class="trip-value">${endDateFormatted}</span>
        </div>`
            : ''
        }
      </div>

      <div class="checklist">
        <strong>Pre-Travel Safety Checklist</strong>
        <ul>
          <li>Review real-time destination risk scores and active travel advisories.</li>
          <li>Save local emergency numbers and nearest hospital contacts.</li>
          <li>Check local weather forecasts and air quality trends before departure.</li>
          <li>Ensure offline access to your SafeRoute trip itinerary.</li>
        </ul>
      </div>

      <div class="btn-container">
        <a href="${CLIENT_URL}/my-trips" class="btn">View Trip Details & Safety Status</a>
      </div>
    </div>
    <div class="footer">
      You are receiving this reminder for your saved trip on SafeRoute.<br>
      To manage your trip preferences, visit <a href="${CLIENT_URL}/my-trips">My Trips</a>.
    </div>
  </div>
</body>
</html>
`;
};

// Send safety alert email
const sendSafetyAlertEmail = async ({ to, user, alert, destinationName }) => {
  const alertId = String(
    alert._id || alert.id || `${alert.title}-${alert.issuedAt}`
  );
  const destKey = (destinationName || 'Global').toLowerCase().trim();

  // Deduplication check: Has an email for this alert already been logged/sent to this user?
  try {
    const existingLog = await NotificationLog.findOne({
      user: user._id,
      alertId
    });

    if (existingLog) {
      console.log(
        `[SafeRoute Email] Deduplicated: Email for alert "${alert.title}" already logged for ${to}`
      );
      return { skipped: true, reason: 'duplicate' };
    }
  } catch (err) {
    console.warn(
      `[SafeRoute Email] Non-blocking deduplication check notice: ${err.message}`
    );
  }

  const subject = `[SafeRoute Alert] ${alert.severity?.toUpperCase() || 'HIGH'} - ${destinationName}: ${alert.title}`;
  const html = generateAlertEmailHtml({ user, alert, destinationName });

  if (emailMode === 'live' && transporter) {
    try {
      const info = await transporter.sendMail({
        from: EMAIL_FROM,
        to,
        subject,
        html
      });

      try {
        await NotificationLog.create({
          user: user._id,
          alertId,
          destinationKey: destKey,
          email: to,
          category: alert.category,
          severity: alert.severity,
          status: 'Sent',
          messageId: info.messageId,
          sentAt: new Date()
        });
      } catch (logErr) {
        if (logErr.code === 11000) {
          console.log(
            `[SafeRoute Email] Duplicate log entry prevented for user ${user._id} and alert ${alertId}`
          );
        } else {
          console.warn(`[SafeRoute Email] Notification log error: ${logErr.message}`);
        }
      }

      console.log(
        `[SafeRoute Email] Live email sent to ${to} | Alert: "${alert.title}" | MessageId: ${info.messageId}`
      );
      return { success: true, messageId: info.messageId, status: 'Sent' };
    } catch (err) {
      console.error(
        `[SafeRoute Email] Error sending live email to ${to}: ${err.message}`
      );

      try {
        await NotificationLog.create({
          user: user._id,
          alertId,
          destinationKey: destKey,
          email: to,
          category: alert.category,
          severity: alert.severity,
          status: 'Failed',
          sentAt: new Date()
        });
      } catch (logErr) {
        // Ignore secondary logging errors
      }

      return { success: false, error: err.message, status: 'Failed' };
    }
  } else {
    // Simulated / Development mode
    console.log(
      `[SafeRoute Email SIMULATED] To: ${to} | Subject: "${subject}" | Alert: "${alert.title}"`
    );

    try {
      await NotificationLog.create({
        user: user._id,
        alertId,
        destinationKey: destKey,
        email: to,
        category: alert.category,
        severity: alert.severity,
        status: 'Simulated',
        messageId: `sim-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        sentAt: new Date()
      });
    } catch (logErr) {
      if (logErr.code !== 11000) {
        console.warn(`[SafeRoute Email] Notification log error: ${logErr.message}`);
      }
    }

    return { success: true, simulated: true, status: 'Simulated' };
  }
};

// Send pre-travel reminder email
const sendTripReminderEmail = async ({ to, user, trip }) => {
  const destination = trip.destination || 'Destination';
  const subject = `[SafeRoute Reminder] Upcoming Trip to ${destination} - Pre-Travel Safety Briefing`;
  const html = generateTripReminderEmailHtml({ user, trip });

  if (emailMode === 'live' && transporter) {
    try {
      const info = await transporter.sendMail({
        from: EMAIL_FROM,
        to,
        subject,
        html
      });

      console.log(
        `[SafeRoute Email] Live pre-travel reminder sent to ${to} for trip to ${destination} (MessageId: ${info.messageId})`
      );
      return { success: true, messageId: info.messageId, status: 'Sent' };
    } catch (err) {
      console.error(
        `[SafeRoute Email] Error sending pre-travel reminder to ${to}: ${err.message}`
      );
      return { success: false, error: err.message, status: 'Failed' };
    }
  } else {
    // Simulated / Development mode
    console.log(
      `[SafeRoute Email SIMULATED] Pre-Travel Reminder -> To: ${to} | Subject: "${subject}" | Destination: "${destination}"`
    );
    return { success: true, simulated: true, status: 'Simulated' };
  }
};

// Dispatch alerts to all relevant subscribers
const notifySubscribersForAlert = async (alert) => {
  try {
    const severity = (alert.severity || 'MODERATE').toUpperCase();
    // Only send emails for High or Critical alerts
    if (severity !== 'HIGH' && severity !== 'CRITICAL') {
      return { count: 0, reason: 'severity_below_threshold' };
    }

    if (alert.isActive === false || alert.status === 'Inactive') {
      return { count: 0, reason: 'alert_inactive' };
    }

    const destinationName = (
      alert.destinationName ||
      alert.destination?.name ||
      alert.destination?.city ||
      'Global'
    ).trim();

    const destKey = destinationName.toLowerCase();
    const alertCategory = mapCategory(alert.category);

    // Find active subscriptions for this destination or 'global'
    const query = {
      isActive: true,
      emailNotifications: true,
      $or: [
        { destinationKey: destKey },
        { destinationKey: 'global' },
        { 'destination.city': new RegExp(`^${destinationName}$`, 'i') }
      ]
    };

    const subscriptions = await AlertSubscription.find(query).populate({
      path: 'user',
      select: 'name email notifications'
    });

    if (!subscriptions || subscriptions.length === 0) {
      console.log(
        `[SafeRoute Email] No active subscribers found for ${destinationName}`
      );
      return { count: 0, destination: destinationName };
    }

    let sentCount = 0;
    for (const sub of subscriptions) {
      const user = sub.user;
      if (!user || !user.email) continue;

      // Check if subscriber selected this category
      const subCategories = sub.categories || [];
      const hasCategoryMatch =
        subCategories.length === 0 ||
        subCategories.some(
          (c) =>
            c.toLowerCase() === alertCategory.toLowerCase() ||
            c.toLowerCase() === (alert.category || '').toLowerCase()
        );

      if (!hasCategoryMatch) continue;

      // Check user preferences
      if (user.notifications?.emailAlerts === false) continue;
      if (
        user.notifications?.criticalSafety === false &&
        severity === 'CRITICAL'
      ) {
        continue;
      }

      const result = await sendSafetyAlertEmail({
        to: user.email,
        user,
        alert,
        destinationName
      });

      if (result && result.success) {
        sentCount++;
      }
    }

    console.log(
      `[SafeRoute Email] Dispatched ${sentCount} notifications for alert "${alert.title}" (${destinationName})`
    );
    return { count: sentCount, destination: destinationName };
  } catch (err) {
    console.error(
      `[SafeRoute Email] Error in notifySubscribersForAlert: ${err.message}`
    );
    return { count: 0, error: err.message };
  }
};

module.exports = {
  getEmailServiceStatus,
  generateAlertEmailHtml,
  generateTripReminderEmailHtml,
  notifySubscribersForAlert,
  sendSafetyAlertEmail,
  sendTripReminderEmail
};
