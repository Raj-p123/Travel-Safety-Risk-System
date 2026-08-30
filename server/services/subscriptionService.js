const AlertSubscription = require('../models/AlertSubscription');
const AppError = require('../utils/appError');
const emailService = require('./emailService');

const VALID_CATEGORIES = [
  'Weather',
  'Security',
  'Political',
  'Health',
  'Air Quality',
  'Natural Disaster',
  'General'
];

const getUserSubscriptions = async (userId) => {
  const subscriptions = await AlertSubscription.find({ user: userId })
    .sort({ createdAt: -1 })
    .lean();

  const emailStatus = emailService.getEmailServiceStatus();

  return {
    subscriptions: subscriptions.map((s) => ({
      id: String(s._id),
      city: s.destination?.city || '',
      country: s.destination?.country || '',
      destinationKey: s.destinationKey,
      categories: s.categories || [],
      emailNotifications: s.emailNotifications,
      minSeverity: s.minSeverity,
      isActive: s.isActive,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
    })),
    emailServiceStatus: emailStatus
  };
};

const createOrUpdateSubscription = async (
  userId,
  { city, country = '', categories, emailNotifications = true, minSeverity = 'High' }
) => {
  if (!city || !city.trim()) {
    throw new AppError('Destination city is required to subscribe to safety alerts.', 400);
  }

  const cleanCity = city.trim();
  const cleanCountry = (country || '').trim();
  const destKey = cleanCity.toLowerCase();

  // Validate categories
  let selectedCategories = Array.isArray(categories) && categories.length > 0
    ? categories
    : [
        'Weather',
        'Security',
        'Political',
        'Health',
        'Air Quality',
        'Natural Disaster'
      ];

  selectedCategories = selectedCategories.filter((cat) =>
    VALID_CATEGORIES.some((vc) => vc.toLowerCase() === cat.toLowerCase())
  );

  // Check if subscription already exists for this user and destination
  let subscription = await AlertSubscription.findOne({
    user: userId,
    destinationKey: destKey
  });

  if (subscription) {
    // Update existing subscription and ensure it's active
    subscription.destination = {
      city: cleanCity,
      country: cleanCountry || subscription.destination?.country || ''
    };
    subscription.categories = selectedCategories;
    subscription.emailNotifications = emailNotifications;
    subscription.minSeverity = minSeverity;
    subscription.isActive = true;
    await subscription.save();

    return {
      subscription: {
        id: String(subscription._id),
        city: subscription.destination.city,
        country: subscription.destination.country,
        destinationKey: subscription.destinationKey,
        categories: subscription.categories,
        emailNotifications: subscription.emailNotifications,
        minSeverity: subscription.minSeverity,
        isActive: subscription.isActive,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt
      },
      message: `Updated safety alert subscription for ${cleanCity}.`,
      isNew: false
    };
  }

  // Create new subscription
  subscription = await AlertSubscription.create({
    user: userId,
    destination: {
      city: cleanCity,
      country: cleanCountry
    },
    destinationKey: destKey,
    categories: selectedCategories,
    emailNotifications,
    minSeverity,
    isActive: true
  });

  return {
    subscription: {
      id: String(subscription._id),
      city: subscription.destination.city,
      country: subscription.destination.country,
      destinationKey: subscription.destinationKey,
      categories: subscription.categories,
      emailNotifications: subscription.emailNotifications,
      minSeverity: subscription.minSeverity,
      isActive: subscription.isActive,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt
    },
    message: `Subscribed to ${cleanCity} safety alerts successfully.`,
    isNew: true
  };
};

const updateSubscription = async (userId, subscriptionId, updateData) => {
  const subscription = await AlertSubscription.findOne({
    _id: subscriptionId,
    user: userId
  });

  if (!subscription) {
    throw new AppError('Alert subscription not found.', 404);
  }

  if (Array.isArray(updateData.categories)) {
    subscription.categories = updateData.categories.filter((cat) =>
      VALID_CATEGORIES.some((vc) => vc.toLowerCase() === cat.toLowerCase())
    );
  }

  if (typeof updateData.emailNotifications === 'boolean') {
    subscription.emailNotifications = updateData.emailNotifications;
  }

  if (updateData.minSeverity) {
    subscription.minSeverity = updateData.minSeverity;
  }

  if (typeof updateData.isActive === 'boolean') {
    subscription.isActive = updateData.isActive;
  }

  await subscription.save();

  return {
    subscription: {
      id: String(subscription._id),
      city: subscription.destination?.city,
      country: subscription.destination?.country,
      destinationKey: subscription.destinationKey,
      categories: subscription.categories,
      emailNotifications: subscription.emailNotifications,
      minSeverity: subscription.minSeverity,
      isActive: subscription.isActive,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt
    },
    message: 'Subscription updated successfully.'
  };
};

const deleteSubscription = async (userId, subscriptionId) => {
  const subscription = await AlertSubscription.findOneAndDelete({
    _id: subscriptionId,
    user: userId
  });

  if (!subscription) {
    throw new AppError('Alert subscription not found.', 404);
  }

  return {
    message: `Unsubscribed from ${subscription.destination?.city || 'destination'} alerts.`
  };
};

const checkDestinationSubscription = async (userId, city, country) => {
  if (!city || !userId) {
    return { isSubscribed: false, subscription: null };
  }

  const destKey = city.trim().toLowerCase();
  const subscription = await AlertSubscription.findOne({
    user: userId,
    destinationKey: destKey,
    isActive: true
  }).lean();

  return {
    isSubscribed: Boolean(subscription),
    subscription: subscription
      ? {
          id: String(subscription._id),
          city: subscription.destination?.city,
          country: subscription.destination?.country,
          categories: subscription.categories,
          emailNotifications: subscription.emailNotifications,
          minSeverity: subscription.minSeverity,
          isActive: subscription.isActive
        }
      : null
  };
};

module.exports = {
  checkDestinationSubscription,
  createOrUpdateSubscription,
  deleteSubscription,
  getUserSubscriptions,
  updateSubscription
};
