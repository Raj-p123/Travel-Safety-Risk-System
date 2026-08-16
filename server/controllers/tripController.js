const tripService = require('../services/tripService');
const asyncHandler = require('../utils/asyncHandler');

const getTrips = asyncHandler(async (req, res) => {
  const trips = await tripService.getTripsByUser(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      trips
    }
  });
});

const createTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.createTrip(req.user.id, req.body);

  res.status(201).json({
    success: true,
    data: {
      trip
    }
  });
});

const updateTrip = asyncHandler(async (req, res) => {
  const trip = await tripService.updateTrip(
    req.user.id,
    req.params.tripId,
    req.body
  );

  res.status(200).json({
    success: true,
    data: {
      trip
    }
  });
});

const deleteTrip = asyncHandler(async (req, res) => {
  await tripService.deleteTrip(req.user.id, req.params.tripId);

  res.status(200).json({
    success: true,
    message: 'Trip deleted successfully.'
  });
});

const saveTripOption = asyncHandler(async (req, res) => {
  const trip = await tripService.saveTripOption(
    req.user.id,
    req.params.tripId,
    req.params.category,
    req.body
  );

  res.status(200).json({
    success: true,
    data: {
      trip
    }
  });
});

const removeTripOption = asyncHandler(async (req, res) => {
  const trip = await tripService.removeTripOption(
    req.user.id,
    req.params.tripId,
    req.params.category,
    req.params.optionId
  );

  res.status(200).json({
    success: true,
    data: {
      trip
    }
  });
});

module.exports = {
  createTrip,
  deleteTrip,
  getTrips,
  removeTripOption,
  saveTripOption,
  updateTrip
};
