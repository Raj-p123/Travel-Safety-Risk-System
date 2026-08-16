const mongoose = require('mongoose');

const healthAlertSchema = new mongoose.Schema(
  {
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true
    },
    diseaseRisk: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true
    },
    recommendation: {
      type: String,
      required: true,
      trim: true
    },
    issuedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'healthAlerts',
    timestamps: true
  }
);

module.exports = mongoose.model('HealthAlert', healthAlertSchema);
