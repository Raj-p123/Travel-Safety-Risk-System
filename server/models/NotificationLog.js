const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    alertId: {
      type: String,
      required: true,
      index: true
    },
    destinationKey: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    category: {
      type: String
    },
    severity: {
      type: String
    },
    status: {
      type: String,
      enum: ['Sent', 'Failed', 'Simulated', 'Skipped'],
      default: 'Sent'
    },
    messageId: {
      type: String
    },
    sentAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    collection: 'notificationLogs',
    timestamps: true
  }
);

// Compound index to guarantee no duplicate email is logged/sent for the same user + alertId
notificationLogSchema.index({ user: 1, alertId: 1 }, { unique: true });

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
