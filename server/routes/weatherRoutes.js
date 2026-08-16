const express = require('express');

const weatherController = require('../controllers/weatherController');
const { optionalProtect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalProtect, weatherController.getWeather);

module.exports = router;
