const newsService = require('../services/newsService');
const asyncHandler = require('../utils/asyncHandler');

const getNews = asyncHandler(async (req, res) => {
  const articles = await newsService.getTravelSafetyNews({
    city: req.query.city,
    country: req.query.country
  });

  res.status(200).json({
    success: true,
    message:
      articles.length === 0
        ? 'No recent news found for this destination.'
        : 'Travel safety news loaded successfully.',
    data: {
      articles
    }
  });
});

module.exports = {
  getNews
};
