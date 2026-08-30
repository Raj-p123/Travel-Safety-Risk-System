const express = require('express');

const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/overview', dashboardController.getOverview);
router.get('/statistics', dashboardController.getStatistics);
router.get('/stats', dashboardController.getStatistics);
router.get('/recent-searches', dashboardController.getRecentSearches);
router.get('/popular-destinations', dashboardController.getPopularDestinations);
router.get('/travel-tip', dashboardController.getTravelTip);
router.get('/profile', dashboardController.getUserProfile);

module.exports = router;
