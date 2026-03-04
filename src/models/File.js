// D:\new\personal-dashboard-backend\src\models\File.js
const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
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
  size: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  folder: {
    type: String,
    enum: ['documents', 'images', 'videos', 'others'],
    default: 'others',
    index: true
  },
  path: {
    type: String,
    required: true
  },
  metadata: {
    extension: String,
    dimensions: {
      width: Number,
      height: Number
    },
    duration: Number,
    lastModified: Date
  }
}, {
  timestamps: true
});

// Indexes for better performance
fileSchema.index({ userId: 1, folder: 1 });
fileSchema.index({ userId: 1, createdAt: -1 });
fileSchema.index({ userId: 1, type: 1 });
fileSchema.index({ originalName: 'text', fileName: 'text' });

module.exports = mongoose.model('File', fileSchema);