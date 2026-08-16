const express = require('express');

const destinationController = require('../controllers/destinationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', destinationController.searchDestinations);
router.get('/:id', destinationController.getDestination);

module.exports = router;
