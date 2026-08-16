const mongoose = require('mongoose');

const weatherAlertSchema = new mongoose.Schema(
  {
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true
    },
    condition: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true
    },
    temperatureCelsius: {
      type: Number,
      required: true
    },
    message: {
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
    collection: 'weatherAlerts',
    timestamps: true
  }
);

module.exports = mongoose.model('WeatherAlert', weatherAlertSchema);
