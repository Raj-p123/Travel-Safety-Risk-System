const mongoose = require('mongoose');

const ISSUE_CATEGORIES = [
  'Incorrect risk information',
  'Incorrect destination information',
  'Incorrect alert',
  'Place/data issue',
  'Technical problem'
];

const ISSUE_STATUSES = ['Pending', 'Reviewing', 'Resolved', 'Rejected'];

const issueReportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    category: {
      type: String,
      required: [true, 'Please select a report category.'],
      enum: {
        values: ISSUE_CATEGORIES,
        message: 'Invalid issue report category.'
      }
    },
    title: {
      type: String,
      required: [true, 'Please provide a title for your report.'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters.']
    },
    description: {
      type: String,
      required: [true, 'Please provide a detailed description of the issue.'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters.']
    },
    destination: {
      type: String,
      trim: true,
      maxlength: [120, 'Destination cannot exceed 120 characters.'],
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: 'Invalid report status.'
      },
      default: 'Pending',
      index: true
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin notes cannot exceed 2000 characters.'],
      default: ''
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: {
      type: Date
    }
  },
  {
    collection: 'issueReports',
    timestamps: true
  }
);

issueReportSchema.index({ user: 1, createdAt: -1 });
issueReportSchema.index({ status: 1, category: 1 });

module.exports = mongoose.model('IssueReport', issueReportSchema);
module.exports.ISSUE_CATEGORIES = ISSUE_CATEGORIES;
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;
