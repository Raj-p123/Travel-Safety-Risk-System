const express = require('express');

const riskController = require('../controllers/riskController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/history', riskController.getRiskHistory);
router.get('/', riskController.getDynamicRiskDashboard);
router.get('/:destinationId', riskController.getRiskDashboard);

module.exports = router;
