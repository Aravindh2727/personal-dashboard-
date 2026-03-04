// D:\new\personal-dashboard-backend\src\models\Resume.js
const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    unique: true,
    index: true
  },
  fileName: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Middleware to increment version on update
resumeSchema.pre('save', async function(next) {
  if (!this.isNew) {
    const previousVersion = await this.constructor.findOne({ userId: this.userId });
    this.version = (previousVersion?.version || 0) + 1;
  }
  next();
});

module.exports = mongoose.model('Resume', resumeSchema);