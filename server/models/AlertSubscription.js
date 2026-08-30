const mongoose = require('mongoose');

const alertSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    destination: {
      city: {
        type: String,
        required: true,
        trim: true
      },
      country: {
        type: String,
        trim: true,
        default: ''
      }
    },
    destinationKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },
    categories: {
      type: [String],
      enum: [
        'Weather',
        'Security',
        'Political',
        'Health',
        'Air Quality',
        'Natural Disaster',
        'General'
      ],
      default: [
        'Weather',
        'Security',
        'Political',
        'Health',
        'Air Quality',
        'Natural Disaster'
      ]
    },
    emailNotifications: {
      type: Boolean,
      default: true
    },
    minSeverity: {
      type: String,
      enum: ['Low', 'Moderate', 'High', 'Critical'],
      default: 'High'
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    collection: 'alertSubscriptions',
    timestamps: true
  }
);

// Compound unique index to prevent duplicate subscriptions per user for the same destination
alertSubscriptionSchema.index({ user: 1, destinationKey: 1 }, { unique: true });

module.exports = mongoose.model('AlertSubscription', alertSubscriptionSchema);
