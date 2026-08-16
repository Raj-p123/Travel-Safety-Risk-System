const savedPlaceService = require('../services/savedPlaceService');
const asyncHandler = require('../utils/asyncHandler');

const getSavedPlaces = asyncHandler(async (req, res) => {
  const places = await savedPlaceService.getSavedPlaces(req.user.id);

  res.status(200).json({
    success: true,
    results: places.length,
    data: {
      places
    }
  });
});

const savePlace = asyncHandler(async (req, res) => {
  const savedPlace = await savedPlaceService.savePlace(req.user.id, req.body);

  res.status(201).json({
    success: true,
    data: {
      place: savedPlace
    }
  });
});

const removeSavedPlace = asyncHandler(async (req, res) => {
  const deletedPlace = await savedPlaceService.removeSavedPlace(
    req.user.id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    data: {
      place: deletedPlace
    }
  });
});

const removeSavedPlaceByName = asyncHandler(async (req, res) => {
  const deletedPlace = await savedPlaceService.removeSavedPlaceByName(
    req.user.id,
    {
      name: req.query.name || req.body.name,
      city: req.query.city || req.body.city
    }
  );

  res.status(200).json({
    success: true,
    data: {
      place: deletedPlace
    }
  });
});

const getSavedPlaceKeys = asyncHandler(async (req, res) => {
  const keys = await savedPlaceService.getSavedPlaceKeys(
    req.user.id,
    req.query.city
  );

  res.status(200).json({
    success: true,
    data: {
      keys
    }
  });
});

module.exports = {
  getSavedPlaces,
  savePlace,
  removeSavedPlace,
  removeSavedPlaceByName,
  getSavedPlaceKeys
};
