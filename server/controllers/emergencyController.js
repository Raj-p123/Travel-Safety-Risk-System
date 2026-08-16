const emergencyService = require('../services/emergencyService');
const asyncHandler = require('../utils/asyncHandler');

const getEmergencyContacts = asyncHandler(async (req, res) => {
  const result = await emergencyService.getEmergencyContacts({
    city: req.query.city,
    country: req.query.country
  });

  res.status(200).json({
    success: true,
    data: result
  });
});

module.exports = {
  getEmergencyContacts
};
