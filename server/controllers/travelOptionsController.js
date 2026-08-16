const travelOptionsService = require('../services/travelOptionsService');
const asyncHandler = require('../utils/asyncHandler');

const getTravelOptions = asyncHandler(async (req, res) => {
  const options = await travelOptionsService.getTravelOptionsByCity(req.query.city);

  res.status(200).json({
    success: true,
    data: {
      options
    }
  });
});

const getDestinationPlaces = asyncHandler(async (req, res) => {
  const destination = await travelOptionsService.getDestinationPlaces(req.query.city);

  res.status(200).json({
    success: true,
    data: {
      destination
    }
  });
});

const getTravelOptionsNearPlaces = asyncHandler(async (req, res) => {
  const options = await travelOptionsService.getTravelOptionsNearPlaces({
    city: req.body.city,
    places: req.body.places
  });

  res.status(200).json({
    success: true,
    data: {
      options
    }
  });
});

module.exports = {
  getDestinationPlaces,
  getTravelOptions,
  getTravelOptionsNearPlaces
};
