const express = require('express');
const adminController = require('../controllers/adminController');
const { authorize, protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all admin endpoints for authenticated admin users only
router.use(protect);
router.use(authorize('admin'));

router.get('/overview', adminController.getOverviewStats);
router.get('/users', adminController.getUsers);
router.get('/trips', adminController.getTrips);
router.get('/alerts', adminController.getAlerts);
router.get('/destinations', adminController.getDestinationsMonitoring);
router.get('/reports', adminController.getAnalyticsReports);
router.post('/alerts', adminController.createAlert);
router.put('/alerts/:id', adminController.updateAlert);
router.delete('/alerts/:id', adminController.deleteAlert);

module.exports = router;
