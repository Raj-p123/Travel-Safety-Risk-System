const Trip = require('../models/Trip');
const TripReminder = require('../models/TripReminder');
const AppError = require('../utils/appError');
const mongoose = require('mongoose');
const tripReminderService = require('./tripReminderService');

const normalizeDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError('Please provide a valid trip date.', 400);
  }

  return date;
};

const getTripStatus = (startDate, endDate) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tripStart = new Date(startDate);
  tripStart.setHours(0, 0, 0, 0);

  const tripEnd = new Date(endDate);
  tripEnd.setHours(23, 59, 59, 999);

  if (tripStart > today) {
    return 'Upcoming';
  }

  if (tripEnd < today) {
    return 'Completed';
  }

  return 'Active';
};

const emptySections = () => ({
  hotels: [],
  restaurants: [],
  transport: [],
  placesToVisit: []
});

const normalizeSavedOption = (option) => {
  if (typeof option === 'string') {
    return {
      id: option,
      name: option,
      source: 'Saved trip note'
    };
  }

  const lat = option.latitude !== undefined ? Number(option.latitude) : (option.lat !== undefined ? Number(option.lat) : option.coordinates?.lat);
  const lon = option.longitude !== undefined ? Number(option.longitude) : (option.lon !== undefined ? Number(option.lon) : option.coordinates?.lon);

  return {
    id: String(option._id || option.id || option.sourceId || option.name),
    sourceId: option.sourceId,
    source: option.source,
    name: option.name,
    type: option.type || option.category || option.subCategory,
    cuisine: option.cuisine,
    distance: option.distance,
    rating: option.rating,
    priceRange: option.priceRange,
    description: option.description,
    location: option.location || option.address,
    imageUrl: option.imageUrl,
    coordinates: lat !== undefined && lon !== undefined ? { lat, lon } : undefined,
    savedAt: option.savedAt || new Date()
  };
};

const normalizeSections = (sections = {}) => {
  const defaults = emptySections();

  return Object.keys(defaults).reduce((normalizedSections, sectionKey) => {
    normalizedSections[sectionKey] = (sections[sectionKey] || []).map(
      normalizeSavedOption
    );

    return normalizedSections;
  }, defaults);
};

const formatTrip = (trip) => {
  const plainTrip = trip.toObject();

  return {
    id: plainTrip._id,
    destination: plainTrip.destination,
    startDate: plainTrip.startDate,
    endDate: plainTrip.endDate,
    status: getTripStatus(plainTrip.startDate, plainTrip.endDate),
    sections: normalizeSections(plainTrip.sections),
    createdAt: plainTrip.createdAt,
    updatedAt: plainTrip.updatedAt
  };
};

const allowedOptionSections = ['hotels', 'restaurants', 'transport', 'placesToVisit'];

const sanitizeTripOption = (option) => {
  if (!option?.name || !option.name.trim()) {
    throw new AppError('Selected travel option must include a name.', 400);
  }

  return {
    sourceId: option.sourceId,
    source: option.source || 'OpenStreetMap',
    name: option.name.trim(),
    type: option.type,
    cuisine: option.cuisine,
    distance: option.distance,
    rating: option.rating,
    priceRange: option.priceRange,
    description: option.description,
    location: option.location,
    imageUrl: option.imageUrl,
    coordinates: option.coordinates
  };
};

const sanitizeSections = (sections = {}) =>
  allowedOptionSections.reduce((cleanSections, sectionKey) => {
    cleanSections[sectionKey] = (sections[sectionKey] || []).map(
      sanitizeTripOption
    );

    return cleanSections;
  }, emptySections());

const validateTripPayload = ({ destination, endDate, sections, startDate }) => {
  if (!destination || !destination.trim()) {
    throw new AppError('Destination is required.', 400);
  }

  const normalizedStartDate = normalizeDate(startDate);
  const normalizedEndDate = normalizeDate(endDate);

  if (normalizedEndDate < normalizedStartDate) {
    throw new AppError('End date must be after the start date.', 400);
  }

  const tripPayload = {
    destination: destination.trim(),
    startDate: normalizedStartDate,
    endDate: normalizedEndDate
  };

  if (sections !== undefined) {
    tripPayload.sections = sanitizeSections(sections);
  }

  return tripPayload;
};

const getTripsByUser = async (userId) => {
  const trips = await Trip.find({ user: userId }).sort({
    startDate: 1,
    createdAt: -1
  });

  return trips.map(formatTrip);
};

const createTrip = async (userId, payload) => {
  const tripPayload = validateTripPayload(payload);
  const trip = await Trip.create({
    ...tripPayload,
    user: userId
  });

  // Check if this new trip starts within the pre-travel reminder window
  setImmediate(() => {
    tripReminderService.checkAndDispatchTripReminders().catch((err) => {
      console.warn(`[SafeRoute Trip Reminder] Check failed after trip create: ${err.message}`);
    });
  });

  return formatTrip(trip);
};

const updateTrip = async (userId, tripId, payload) => {
  if (!mongoose.isValidObjectId(tripId)) {
    throw new AppError('Trip not found.', 404);
  }

  const existingTrip = await Trip.findOne({
    _id: tripId,
    user: userId
  });

  if (!existingTrip) {
    throw new AppError('Trip not found.', 404);
  }

  const mergedPayload = {
    destination: payload.destination || existingTrip.destination,
    startDate: payload.startDate || existingTrip.startDate,
    endDate: payload.endDate || existingTrip.endDate,
    sections: payload.sections !== undefined ? payload.sections : existingTrip.sections
  };

  const tripPayload = validateTripPayload(mergedPayload);

  // If start date changed, reset reminderSent if it's now in the future
  if (existingTrip.startDate.getTime() !== tripPayload.startDate.getTime()) {
    existingTrip.reminderSent = false;
    await TripReminder.deleteOne({ trip: existingTrip._id });
  }

  existingTrip.destination = tripPayload.destination;
  existingTrip.startDate = tripPayload.startDate;
  existingTrip.endDate = tripPayload.endDate;
  if (tripPayload.sections) {
    existingTrip.sections = tripPayload.sections;
  }

  await existingTrip.save();

  // Check if updated trip dates trigger pre-travel reminder
  setImmediate(() => {
    tripReminderService.checkAndDispatchTripReminders().catch((err) => {
      console.warn(`[SafeRoute Trip Reminder] Check failed after trip update: ${err.message}`);
    });
  });

  return formatTrip(existingTrip);
};

const deleteTrip = async (userId, tripId) => {
  if (!mongoose.isValidObjectId(tripId)) {
    throw new AppError('Trip not found.', 404);
  }

  const trip = await Trip.findOneAndDelete({
    _id: tripId,
    user: userId
  });

  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  // Clean up any associated trip reminders
  await TripReminder.deleteMany({ trip: tripId });

  return formatTrip(trip);
};

const saveTripOption = async (userId, tripId, category, option) => {
  if (!mongoose.isValidObjectId(tripId)) {
    throw new AppError('Trip not found.', 404);
  }

  if (!allowedOptionSections.includes(category)) {
    throw new AppError('Unsupported travel option category.', 400);
  }

  const trip = await Trip.findOne({
    _id: tripId,
    user: userId
  });

  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  const selectedOption = sanitizeTripOption(option);
  const isDuplicate = trip.sections[category].some((savedOption) => {
    if (selectedOption.sourceId && savedOption.sourceId) {
      return savedOption.sourceId === selectedOption.sourceId;
    }

    return savedOption.name.toLowerCase() === selectedOption.name.toLowerCase();
  });

  if (!isDuplicate) {
    trip.sections[category].push(selectedOption);
    await trip.save();
  }

  return formatTrip(trip);
};

const removeTripOption = async (userId, tripId, category, optionId) => {
  if (!mongoose.isValidObjectId(tripId)) {
    throw new AppError('Trip not found.', 404);
  }

  if (!allowedOptionSections.includes(category)) {
    throw new AppError('Unsupported travel option category.', 400);
  }

  const trip = await Trip.findOne({
    _id: tripId,
    user: userId
  });

  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  trip.sections[category] = trip.sections[category].filter(
    (savedOption) => savedOption._id.toString() !== optionId
  );
  await trip.save();

  return formatTrip(trip);
};

const getTripById = async (userId, tripId) => {
  if (!mongoose.isValidObjectId(tripId)) {
    throw new AppError('Trip not found.', 404);
  }

  const trip = await Trip.findOne({
    _id: tripId,
    user: userId
  });

  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }

  return formatTrip(trip);
};

module.exports = {
  createTrip,
  deleteTrip,
  getTripById,
  getTripsByUser,
  removeTripOption,
  saveTripOption,
  updateTrip
};
