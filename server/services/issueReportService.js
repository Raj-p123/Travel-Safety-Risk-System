const mongoose = require('mongoose');
const IssueReport = require('../models/IssueReport');
const AppError = require('../utils/appError');

const createUserReport = async (userId, data) => {
  const { category, title, description, destination } = data;

  if (!category || !IssueReport.ISSUE_CATEGORIES.includes(category)) {
    throw new AppError(
      `Please provide a valid category. Valid options: ${IssueReport.ISSUE_CATEGORIES.join(', ')}`,
      400
    );
  }

  if (!title || !title.trim()) {
    throw new AppError('Report title is required.', 400);
  }

  if (!description || !description.trim()) {
    throw new AppError('Report description is required.', 400);
  }

  const report = await IssueReport.create({
    user: userId,
    category,
    title: title.trim(),
    description: description.trim(),
    destination: (destination || '').trim(),
    status: 'Pending'
  });

  return report;
};

const getUserReports = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Invalid user identifier.', 400);
  }

  const reports = await IssueReport.find({ user: userId })
    .sort({ createdAt: -1 })
    .lean();

  return reports.map((r) => ({
    id: String(r._id),
    _id: String(r._id),
    category: r.category,
    title: r.title,
    description: r.description,
    destination: r.destination || '',
    status: r.status || 'Pending',
    adminNotes: r.adminNotes || '',
    createdAt: r.createdAt,
    updatedAt: r.updatedAt
  }));
};

const getAdminReports = async (filters = {}) => {
  const query = {};

  if (filters.status && filters.status !== 'ALL') {
    query.status = filters.status;
  }

  if (filters.category && filters.category !== 'ALL') {
    query.category = filters.category;
  }

  if (filters.search && filters.search.trim()) {
    const searchRegex = new RegExp(filters.search.trim(), 'i');
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { destination: searchRegex }
    ];
  }

  const [reports, stats] = await Promise.all([
    IssueReport.find(query)
      .populate('user', 'name email role phone')
      .populate('resolvedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
    IssueReport.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ])
  ]);

  const statsMap = {
    total: 0,
    pending: 0,
    reviewing: 0,
    resolved: 0,
    rejected: 0
  };

  stats.forEach((item) => {
    const key = (item._id || '').toLowerCase();
    if (statsMap[key] !== undefined) {
      statsMap[key] = item.count;
    }
    statsMap.total += item.count;
  });

  return {
    reports: reports.map((r) => ({
      id: String(r._id),
      _id: String(r._id),
      user: r.user
        ? {
            id: String(r.user._id),
            name: r.user.name,
            email: r.user.email,
            phone: r.user.phone
          }
        : { name: 'Unknown User', email: 'N/A' },
      category: r.category,
      title: r.title,
      description: r.description,
      destination: r.destination || '',
      status: r.status || 'Pending',
      adminNotes: r.adminNotes || '',
      resolvedBy: r.resolvedBy
        ? { name: r.resolvedBy.name, email: r.resolvedBy.email }
        : null,
      resolvedAt: r.resolvedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    })),
    stats: statsMap
  };
};

const updateReportStatus = async (adminUserId, reportId, data) => {
  if (!mongoose.isValidObjectId(reportId)) {
    throw new AppError('Report not found.', 404);
  }

  const report = await IssueReport.findById(reportId);
  if (!report) {
    throw new AppError('Issue report not found.', 404);
  }

  const { status, adminNotes } = data;

  if (status !== undefined) {
    if (!IssueReport.ISSUE_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status. Allowed values: ${IssueReport.ISSUE_STATUSES.join(', ')}`,
        400
      );
    }
    report.status = status;
  }

  if (adminNotes !== undefined) {
    report.adminNotes = adminNotes.trim();
  }

  if (status === 'Resolved' || status === 'Rejected') {
    report.resolvedBy = adminUserId;
    report.resolvedAt = new Date();
  } else if (status === 'Pending' || status === 'Reviewing') {
    report.resolvedBy = adminUserId;
  }

  await report.save();

  const populated = await IssueReport.findById(report._id)
    .populate('user', 'name email role')
    .populate('resolvedBy', 'name email')
    .lean();

  return {
    id: String(populated._id),
    _id: String(populated._id),
    user: populated.user
      ? {
          id: String(populated.user._id),
          name: populated.user.name,
          email: populated.user.email
        }
      : { name: 'Unknown User', email: 'N/A' },
    category: populated.category,
    title: populated.title,
    description: populated.description,
    destination: populated.destination || '',
    status: populated.status,
    adminNotes: populated.adminNotes || '',
    resolvedBy: populated.resolvedBy
      ? { name: populated.resolvedBy.name, email: populated.resolvedBy.email }
      : null,
    resolvedAt: populated.resolvedAt,
    createdAt: populated.createdAt,
    updatedAt: populated.updatedAt
  };
};

module.exports = {
  createUserReport,
  getAdminReports,
  getUserReports,
  updateReportStatus
};
