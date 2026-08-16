const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      index: true
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      index: true
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    overallRiskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true
    },
    travelAdvice: {
      type: String,
      required: true,
      trim: true
    },
    imageUrl: {
      type: String,
      trim: true
    },
    weatherSummary: {
      type: String,
      trim: true
    },
    popularityScore: {
      type: Number,
      default: 0
    }
  },
  {
    collection: 'destinations',
    timestamps: true
  }
);

destinationSchema.index({ name: 'text', country: 'text', region: 'text' });

module.exports = mongoose.model('Destination', destinationSchema);
