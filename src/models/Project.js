// D:\new\personal-dashboard-backend\src\models\Project.js
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  techStack: [{
    type: String,
    trim: true
  }],
  githubLink: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        // Allow empty string or null
        if (!v) return true;
        // More flexible GitHub URL validation
        return /^(https?:\/\/)?(www\.)?github\.com\/[\w-]+\/[\w.-]+/.test(v) || 
               /^(https?:\/\/)?(www\.)?github\.com\/[\w-]+/.test(v);
      },
      message: 'Please provide a valid GitHub URL or leave empty'
    }
  },
  demoLink: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        // Allow empty string or null
        if (!v) return true;
        // Basic URL validation
        return /^(https?:\/\/)/.test(v);
      },
      message: 'Please provide a valid URL starting with http:// or https://'
    }
  },
  image: {
    type: String,
    default: null
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['planning', 'in-progress', 'completed', 'on-hold'],
    default: 'planning',
    index: true
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
projectSchema.index({ userId: 1, status: 1 });
projectSchema.index({ userId: 1, isFeatured: 1 });
projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ title: 'text', description: 'text', techStack: 'text' });

module.exports = mongoose.model('Project', projectSchema);