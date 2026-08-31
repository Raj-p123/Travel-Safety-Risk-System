const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [80, 'Name cannot exceed 80 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    avatar: {
      type: String,
      default: ''
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    },
    phone: {
      type: String,
      default: '',
      trim: true
    },
    dateOfBirth: {
      type: String,
      default: '',
      trim: true
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say', ''],
      default: ''
    },
    address: {
      type: String,
      default: '',
      trim: true
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters']
    },
    travelPreferences: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Travel preferences cannot exceed 500 characters']
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    },
    notifications: {
      emailAlerts: {
        type: Boolean,
        default: true
      },
      criticalSafety: {
        type: Boolean,
        default: true
      },
      weatherAlerts: {
        type: Boolean,
        default: true
      },
      tripUpdates: {
        type: Boolean,
        default: true
      }
    },
    emergencyContact: {
      name: {
        type: String,
        default: '',
        trim: true
      },
      relationship: {
        type: String,
        default: '',
        trim: true
      },
      phone: {
        type: String,
        default: '',
        trim: true
      }
    }
  },
  {
    collection: 'users',
    timestamps: true
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword
) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
