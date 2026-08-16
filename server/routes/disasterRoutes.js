const express = require('express');

const disasterController = require('../controllers/disasterController');

const router = express.Router();

router.get('/', disasterController.getDisasterRisk);

module.exports = router;
