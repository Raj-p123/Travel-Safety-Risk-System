const mongoose = require('mongoose');

const politicalAlertSchema = new mongoose.Schema(
  {
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true
    },
    advisoryType: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true
    },
    summary: {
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
    collection: 'politicalAlerts',
    timestamps: true
  }
);

module.exports = mongoose.model('PoliticalAlert', politicalAlertSchema);
