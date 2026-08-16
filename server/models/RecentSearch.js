const mongoose = require('mongoose');

const recentSearchSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination'
    },
    destinationName: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      required: true,
      trim: true
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      default: 'Low'
    },
    searchedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    collection: 'recentSearches',
    timestamps: true
  }
);

module.exports = mongoose.model('RecentSearch', recentSearchSchema);
