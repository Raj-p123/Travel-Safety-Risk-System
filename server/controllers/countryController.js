const countryService = require('../services/countryService');
const asyncHandler = require('../utils/asyncHandler');

const getCountry = asyncHandler(async (req, res) => {
  const country = await countryService.getCountryByName(req.query.country);

  res.status(200).json({
    success: true,
    data: {
      country
    }
  });
});

module.exports = {
  getCountry
};
