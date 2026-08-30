const issueReportService = require('../services/issueReportService');
const asyncHandler = require('../utils/asyncHandler');

// User creates report
const createReport = asyncHandler(async (req, res) => {
  const report = await issueReportService.createUserReport(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: 'Report submitted successfully. Our safety intelligence team will review it.',
    data: {
      report
    }
  });
});

// User views their own reports
const getMyReports = asyncHandler(async (req, res) => {
  const reports = await issueReportService.getUserReports(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      reports
    }
  });
});

// Admin views all reports with filters
const getAdminReports = asyncHandler(async (req, res) => {
  const result = await issueReportService.getAdminReports({
    status: req.query.status,
    category: req.query.category,
    search: req.query.search
  });

  res.status(200).json({
    success: true,
    data: result
  });
});

// Admin updates report status and notes
const updateReportStatus = asyncHandler(async (req, res) => {
  const report = await issueReportService.updateReportStatus(
    req.user.id,
    req.params.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: 'Report updated successfully.',
    data: {
      report
    }
  });
});

module.exports = {
  createReport,
  getAdminReports,
  getMyReports,
  updateReportStatus
};
