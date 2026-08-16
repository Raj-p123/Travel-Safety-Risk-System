const express = require('express');
const emergencyController = require('../controllers/emergencyController');

const router = express.Router();

router.get('/', emergencyController.getEmergencyContacts);

module.exports = router;
