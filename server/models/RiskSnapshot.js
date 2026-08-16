const mongoose = require('mongoose');

const riskSnapshotSchema = new mongoose.Schema(
  {
    destination: {
      city: {
        type: String,
        required: true,
        trim: true
      },
      country: {
        type: String,
        trim: true
      }
    },
    weatherScore: {
      type: Number,
      min: 0,
      max: 100
    },
    airQualityScore: {
      type: Number,
      min: 0,
      max: 100
    },
    politicalScore: {
      type: Number,
      min: 0,
      max: 100
    },
    healthScore: {
      type: Number,
      min: 0,
      max: 100
    },
    disasterScore: {
      type: Number,
      min: 0,
      max: 100
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MODERATE', 'HIGH'],
      required: true
    },
    sources: [
      {
        type: String,
        trim: true
      }
    ],
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    collection: 'riskSnapshots'
  }
);

module.exports = mongoose.model('RiskSnapshot', riskSnapshotSchema);
