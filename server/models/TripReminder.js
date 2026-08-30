const mongoose = require('mongoose');

const tripReminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true
    },
    destination: {
      type: String,
      required: true,
      trim: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date
    },
    reminderSentAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Sent', 'Dismissed', 'Read'],
      default: 'Sent'
    }
  },
  {
    collection: 'tripReminders',
    timestamps: true
  }
);

// Prevent duplicate reminder records per trip
tripReminderSchema.index({ trip: 1 }, { unique: true });

module.exports = mongoose.model('TripReminder', tripReminderSchema);
