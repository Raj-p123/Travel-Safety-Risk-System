const mongoose = require('mongoose');

const tripOptionSchema = new mongoose.Schema(
  {
    sourceId: {
      type: String,
      trim: true
    },
    source: {
      type: String,
      default: 'OpenStreetMap',
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      trim: true
    },
    cuisine: {
      type: String,
      trim: true
    },
    distance: {
      type: Number,
      min: 0
    },
    rating: {
      type: String,
      trim: true
    },
    priceRange: {
      type: String,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    location: {
      type: String,
      trim: true
    },
    imageUrl: {
      type: String,
      trim: true
    },
    coordinates: {
      lat: Number,
      lon: Number
    },
    savedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    _id: true
  }
);

const tripSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    destination: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    sections: {
      hotels: {
        type: [tripOptionSchema],
        default: []
      },
      restaurants: {
        type: [tripOptionSchema],
        default: []
      },
      transport: {
        type: [tripOptionSchema],
        default: []
      },
      placesToVisit: {
        type: [tripOptionSchema],
        default: []
      }
    }
  },
  {
    timestamps: true
  }
);

tripSchema.index({ user: 1, startDate: 1 });

module.exports = mongoose.model('Trip', tripSchema);
