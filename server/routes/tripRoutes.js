const express = require('express');

const tripController = require('../controllers/tripController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(tripController.getTrips)
  .post(tripController.createTrip);

router.get('/reminders', tripController.getTripReminders);

router
  .route('/:tripId')
  .get(tripController.getTripById)
  .patch(tripController.updateTrip)
  .delete(tripController.deleteTrip);

router
  .route('/:tripId/options/:category')
  .post(tripController.saveTripOption);

router
  .route('/:tripId/options/:category/:optionId')
  .delete(tripController.removeTripOption);

module.exports = router;
