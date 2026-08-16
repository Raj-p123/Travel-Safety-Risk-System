const express = require('express');
const savedPlaceController = require('../controllers/savedPlaceController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', savedPlaceController.getSavedPlaces);
router.post('/', savedPlaceController.savePlace);
router.get('/keys', savedPlaceController.getSavedPlaceKeys);
router.delete('/by-name', savedPlaceController.removeSavedPlaceByName);
router.delete('/:id', savedPlaceController.removeSavedPlace);

module.exports = router;
