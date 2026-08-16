const express = require('express');

const travelOptionsController = require('../controllers/travelOptionsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/places', travelOptionsController.getDestinationPlaces);
router.post('/nearby', travelOptionsController.getTravelOptionsNearPlaces);
router.get('/', travelOptionsController.getTravelOptions);

module.exports = router;
