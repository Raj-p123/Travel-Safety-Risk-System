const destinationService = require('../services/destinationService');
const asyncHandler = require('../utils/asyncHandler');

const searchDestinations = asyncHandler(async (req, res) => {
  const destinations = await destinationService.searchDestinations(
    req.query.search || '',
    req.user.id
  );

  res.status(200).json({
    success: true,
    results: destinations.length,
    data: {
      destinations
    }
  });
});

const getDestination = asyncHandler(async (req, res) => {
  const destination = await destinationService.getDestinationById(
    req.params.id,
    req.user.id
  );

  res.status(200).json({
    success: true,
    data: {
      destination
    }
  });
});

module.exports = {
  getDestination,
  searchDestinations
};
