const Trip = require('../models/Trip');
const TripReminder = require('../models/TripReminder');
const { getIO } = require('../socket');
const emailService = require('./emailService');

const formatTripReminderNotification = (trip) => {
  const tripId = String(trip._id || trip.id);
  const startDateStr = new Date(trip.startDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return {
    id: `trip-reminder-${tripId}`,
    _id: `trip-reminder-${tripId}`,
    tripId,
    type: 'TRIP_REMINDER',
    category: 'GENERAL',
    categoryLabel: 'Pre-Travel Reminder',
    severity: 'MODERATE',
    severityLabel: 'Moderate',
    title: `Upcoming Departure: ${trip.destination}`,
    description: `Your trip to ${trip.destination} is starting soon (${startDateStr}). Check real-time destination risks and emergency contacts before departure.`,
    destination: {
      city: trip.destination,
      country: ''
    },
    destinationName: trip.destination,
    source: 'SafeRoute Trip Assistant',
    time: new Date().toISOString(),
    issuedAt: new Date(),
    isTripReminder: true
  };
};

const checkAndDispatchTripReminders = async () => {
  try {
    const now = new Date();
    // Default window: 24 hours before departure
    const reminderWindow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    // Sensible grace window: up to 2 hours after departure start for same-day trips
    const pastCutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    // Find upcoming trips due for a reminder that haven't received one yet
    const tripsDue = await Trip.find({
      reminderSent: { $ne: true },
      status: { $nin: ['cancelled', 'Cancelled'] },
      startDate: { $gte: pastCutoff, $lte: reminderWindow }
    }).populate({
      path: 'user',
      select: 'name email notifications'
    });

    if (!tripsDue || tripsDue.length === 0) {
      return { count: 0 };
    }

    let dispatchedCount = 0;

    for (const trip of tripsDue) {
      const tripId = String(trip._id);
      const userObj = trip.user;
      const userId = String(userObj?._id || userObj || '');

      // Check if reminder already logged in TripReminder collection (deduplication check)
      const existingReminder = await TripReminder.findOne({ trip: trip._id });
      if (existingReminder) {
        // Mark trip model as reminderSent so it won't be queried again
        trip.reminderSent = true;
        trip.reminderSentAt = existingReminder.reminderSentAt;
        await trip.save();
        continue;
      }

      // Mark trip as sent in MongoDB
      trip.reminderSent = true;
      trip.reminderSentAt = new Date();
      await trip.save();

      // Record in TripReminder collection
      await TripReminder.create({
        user: userObj?._id || userObj,
        trip: trip._id,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        reminderSentAt: new Date(),
        status: 'Sent'
      });

      // Prepare payload and push via Socket.IO
      const payload = formatTripReminderNotification(trip);

      try {
        const io = getIO();
        if (io && userId) {
          const userRoom = `user:${userId}`;
          io.to(userRoom).emit('new_alert', payload);
          console.log(
            `[SafeRoute Pre-Travel Reminder] Pushed real-time reminder for trip to ${trip.destination} to ${userRoom}`
          );
        }
      } catch (socketErr) {
        console.warn(
          `[SafeRoute Pre-Travel Reminder Socket] Non-blocking push warning: ${socketErr.message}`
        );
      }

      // Send pre-travel reminder email if user has email and opted-in
      if (userObj && userObj.email) {
        const allowEmail =
          userObj.notifications?.emailAlerts !== false &&
          userObj.notifications?.tripUpdates !== false;

        if (allowEmail) {
          try {
            await emailService.sendTripReminderEmail({
              to: userObj.email,
              user: userObj,
              trip
            });
          } catch (emailErr) {
            console.error(
              `[SafeRoute Pre-Travel Reminder] Email delivery error for ${userObj.email}: ${emailErr.message}`
            );
          }
        }
      }

      dispatchedCount++;
    }

    return { count: dispatchedCount };
  } catch (err) {
    console.error(`[SafeRoute Pre-Travel Reminder Error] ${err.message}`);
    return { count: 0, error: err.message };
  }
};

const getUserActiveTripReminders = async (userId) => {
  if (!userId) return [];

  try {
    const now = new Date();
    // Return reminders for trips that started recently (within 48 hours) or are starting in next 24 hours
    const recentCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    const reminders = await TripReminder.find({
      user: userId,
      status: { $ne: 'Dismissed' },
      reminderSentAt: { $gte: recentCutoff }
    })
      .populate({
        path: 'trip',
        select: 'destination startDate endDate status'
      })
      .sort({ reminderSentAt: -1 })
      .lean();

    return reminders
      .filter((r) => r.trip && r.trip.status !== 'cancelled' && r.trip.status !== 'Cancelled')
      .map((r) => formatTripReminderNotification(r.trip));
  } catch (err) {
    console.warn(`[SafeRoute Pre-Travel Reminder] Error fetching user reminders: ${err.message}`);
    return [];
  }
};

let schedulerInterval = null;

const initTripReminderScheduler = () => {
  if (schedulerInterval) return;

  // Run initial check
  checkAndDispatchTripReminders().catch(() => {});

  // Run periodic check every 5 minutes
  schedulerInterval = setInterval(() => {
    checkAndDispatchTripReminders().catch(() => {});
  }, 5 * 60 * 1000);

  console.log('[SafeRoute Pre-Travel Reminder] Scheduler initialized (interval: 5m)');
};

module.exports = {
  checkAndDispatchTripReminders,
  formatTripReminderNotification,
  getUserActiveTripReminders,
  initTripReminderScheduler
};
