// D:\new\personal-dashboard-backend\src\models\User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  profilePhoto: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    default: '',
    maxlength: 500
  },
  socialLinks: {
    type: [{
      platform: {
        type: String,
        enum: ['linkedin', 'github', 'twitter', 'portfolio', 'drive', 'other'],
        required: true
      },
      url: {
        type: String,
        required: true
      }
    }],
    default: []
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Virtual fields for user's data (for population if needed)
userSchema.virtual('notes', {
  ref: 'Note',
  localField: '_id',
  foreignField: 'userId',
  count: true
});

userSchema.virtual('events', {
  ref: 'Event',
  localField: '_id',
  foreignField: 'userId',
  count: true
});

userSchema.virtual('files', {
  ref: 'File',
  localField: '_id',
  foreignField: 'userId',
  count: true
});

userSchema.virtual('projects', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'userId',
  count: true
});

userSchema.virtual('media', {
  ref: 'Media',
  localField: '_id',
  foreignField: 'userId',
  count: true
});

module.exports = mongoose.model('User', userSchema);