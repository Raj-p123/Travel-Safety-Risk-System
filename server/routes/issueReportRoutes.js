const express = require('express');
const issueReportController = require('../controllers/issueReportController');
const { authorize, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// User endpoints
router
  .route('/')
  .post(issueReportController.createReport)
  .get(issueReportController.getMyReports);

// Admin endpoints
router.use('/admin', authorize('admin'));

router
  .route('/admin')
  .get(issueReportController.getAdminReports);

router
  .route('/admin/:id')
  .patch(issueReportController.updateReportStatus);

module.exports = router;
