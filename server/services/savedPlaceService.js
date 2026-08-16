const SavedPlace = require('../models/SavedPlace');
const AppError = require('../utils/appError');
const mongoose = require('mongoose');

const getSavedPlaces = async (userId) => {
  if (!userId) {
    throw new AppError('Authentication required.', 401);
  }

  const places = await SavedPlace.find({ user: userId }).sort({ createdAt: -1 });
  return places;
};

const savePlace = async (userId, placeData) => {
  if (!userId) {
    throw new AppError('Authentication required.', 401);
  }

  const name = placeData.name?.trim();
  const city = placeData.city?.trim() || placeData.destination?.trim();

  if (!name) {
    throw new AppError('Place name is required.', 400);
  }

  if (!city) {
    throw new AppError('Destination city is required.', 400);
  }

  // Check if place is already saved by this user
  const existingPlace = await SavedPlace.findOne({
    user: userId,
    name: new RegExp(`^${name}$`, 'i'),
    city: new RegExp(`^${city}$`, 'i')
  });

  if (existingPlace) {
    return existingPlace;
  }

  const newSavedPlace = await SavedPlace.create({
    user: userId,
    placeId: placeData.placeId || placeData.id || placeData.sourceId || `${city}-${name}`,
    name,
    category: placeData.category || 'Attraction',
    subCategory: placeData.subCategory || '',
    description: placeData.description || '',
    location: placeData.location || placeData.address || '',
    city,
    country: placeData.country || '',
    imageUrl: placeData.imageUrl || '',
    rating: placeData.rating ? String(placeData.rating) : '',
    latitude: placeData.latitude ? Number(placeData.latitude) : undefined,
    longitude: placeData.longitude ? Number(placeData.longitude) : undefined,
    savedAt: new Date()
  });

  return newSavedPlace;
};

const removeSavedPlace = async (userId, savedPlaceId) => {
  if (!userId) {
    throw new AppError('Authentication required.', 401);
  }

  if (!mongoose.Types.ObjectId.isValid(savedPlaceId)) {
    throw new AppError('Invalid saved place ID.', 400);
  }

  const deletedPlace = await SavedPlace.findOneAndDelete({
    _id: savedPlaceId,
    user: userId
  });

  if (!deletedPlace) {
    throw new AppError('Saved place not found or unauthorized.', 404);
  }

  return deletedPlace;
};

const removeSavedPlaceByName = async (userId, { name, city }) => {
  if (!userId) {
    throw new AppError('Authentication required.', 401);
  }

  const normalizedName = (name || '').trim();
  const normalizedCity = (city || '').trim();

  if (!normalizedName) {
    throw new AppError('Place name is required.', 400);
  }

  const query = {
    user: userId,
    name: new RegExp(`^${normalizedName}$`, 'i')
  };

  if (normalizedCity) {
    query.city = new RegExp(`^${normalizedCity}$`, 'i');
  }

  const deletedPlace = await SavedPlace.findOneAndDelete(query);
  return deletedPlace;
};

const getSavedPlaceKeys = async (userId, city) => {
  if (!userId) {
    return [];
  }

  const filter = { user: userId };
  if (city) {
    filter.city = new RegExp(`^${city.trim()}$`, 'i');
  }

  const places = await SavedPlace.find(filter).select('name placeId city').lean();
  return places.map((p) => ({
    id: p._id,
    name: p.name,
    city: p.city,
    placeId: p.placeId
  }));
};

module.exports = {
  getSavedPlaces,
  savePlace,
  removeSavedPlace,
  removeSavedPlaceByName,
  getSavedPlaceKeys
};
