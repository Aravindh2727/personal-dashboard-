// D:\new\personal-dashboard-backend\src\models\Event.js
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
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
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    index: true
  },
  time: {
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
      },
      message: 'Invalid time format. Use HH:MM'
    }
  },
  endDate: {
    type: Date
  },
  reminderTime: {
    type: Date
  },
  isAllDay: {
    type: Boolean,
    default: false
  },
  color: {
    type: String,
    default: '#3B82F6'
  },
  location: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
eventSchema.index({ userId: 1, date: 1 });
eventSchema.index({ userId: 1, reminderTime: 1 });
eventSchema.index({ userId: 1, date: 1, time: 1 });

module.exports = mongoose.model('Event', eventSchema);