const mongoose = require('mongoose');

const travelTipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: ['Weather', 'Health', 'Security', 'Planning', 'Emergency'],
      default: 'Planning'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    collection: 'travelTips',
    timestamps: true
  }
);

module.exports = mongoose.model('TravelTip', travelTipSchema);
