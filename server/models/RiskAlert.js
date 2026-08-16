const mongoose = require('mongoose');

const riskAlertSchema = new mongoose.Schema(
  {
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: false,
      index: true
    },
    destinationName: {
      type: String,
      trim: true,
      default: 'Global'
    },
    category: {
      type: String,
      enum: ['Weather', 'Health', 'Security', 'Political', 'Natural Disaster', 'General', 'Crime'],
      default: 'Security',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Alert description is required'],
      trim: true
    },
    advice: {
      type: String,
      trim: true
    },
    severity: {
      type: String,
      enum: ['Low', 'Moderate', 'High', 'Critical'],
      default: 'Moderate',
      required: true
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Resolved', 'Archived'],
      default: 'Active',
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    source: {
      type: String,
      default: 'Official Safety Intelligence',
      trim: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    issuedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'riskAlerts',
    timestamps: true
  }
);

// Synchronize isActive and status pre-save
riskAlertSchema.pre('save', function (next) {
  if (this.status === 'Inactive' || this.status === 'Resolved' || this.status === 'Archived') {
    this.isActive = false;
  } else if (this.status === 'Active') {
    this.isActive = true;
  }
  next();
});

module.exports = mongoose.model('RiskAlert', riskAlertSchema);
