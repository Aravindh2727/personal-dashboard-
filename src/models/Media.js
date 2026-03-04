// D:\new\personal-dashboard-backend\src\models\Media.js
const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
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
  caption: {
    type: String,
    trim: true,
    maxlength: [500, 'Caption cannot exceed 500 characters']
  },
  size: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    enum: ['image', 'video'],
    required: true,
    index: true
  },
  mimeType: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  thumbnail: {
    type: String,
    default: null
  },
  metadata: {
    width: Number,
    height: Number,
    duration: Number,
    format: String
  },
  tags: [{
    type: String,
    trim: true
  }],
  isPublic: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
mediaSchema.index({ userId: 1, type: 1 });
mediaSchema.index({ userId: 1, createdAt: -1 });
mediaSchema.index({ userId: 1, tags: 1 });
mediaSchema.index({ caption: 'text', tags: 'text' });

module.exports = mongoose.model('Media', mediaSchema);