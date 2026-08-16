const express = require('express');

const airQualityController = require('../controllers/airQualityController');

const router = express.Router();

router.get('/', airQualityController.getAirQuality);

module.exports = router;
