// D:\new\personal-dashboard-backend\src\controllers\eventController.js
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// Helper functions for date manipulation (no date-fns needed)
const startOfDay = (date) => {
  const newDate = new Date(date);
  newDate.setHours(0, 0, 0, 0);
  return newDate;
};

const endOfDay = (date) => {
  const newDate = new Date(date);
  newDate.setHours(23, 59, 59, 999);
  return newDate;
};

const startOfMonth = (date) => {
  const newDate = new Date(date);
  newDate.setDate(1);
  newDate.setHours(0, 0, 0, 0);
  return newDate;
};

const endOfMonth = (date) => {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + 1);
  newDate.setDate(0);
  newDate.setHours(23, 59, 59, 999);
  return newDate;
};

// @desc    Create a new event
// @route   POST /api/events
// @access  Private
const createEvent = catchAsync(async (req, res) => {
  // ✅ Always set userId from authenticated user
  const eventData = {
    ...req.body,
    userId: req.user._id
  };

  const event = await Event.create(eventData);

  res.status(201).json({
    success: true,
    data: { event }
  });
});

// @desc    Get all events for current user
// @route   GET /api/events
// @access  Private
const getEvents = catchAsync(async (req, res) => {
  const { start, end, page = 1, limit = 50 } = req.query;
  
  // ✅ Filter by authenticated user
  const query = { userId: req.user._id };
  
  // Filter by date range
  if (start && end) {
    query.date = {
      $gte: new Date(start),
      $lte: new Date(end)
    };
  } else if (start) {
    query.date = { $gte: new Date(start) };
  } else if (end) {
    query.date = { $lte: new Date(end) };
  }
  
  const events = await Event.find(query)
    .sort('date')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

  const total = await Event.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      events,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

// @desc    Get events for a specific date
// @route   GET /api/events/date/:date
// @access  Private
const getEventsByDate = catchAsync(async (req, res) => {
  const { date } = req.params;
  
  const start = startOfDay(new Date(date));
  const end = endOfDay(new Date(date));
  
  // ✅ Filter by authenticated user
  const events = await Event.find({
    userId: req.user._id,
    date: { $gte: start, $lte: end }
  }).sort('time').lean();

  res.status(200).json({
    success: true,
    data: { events }
  });
});

// @desc    Get events for a month
// @route   GET /api/events/month/:year/:month
// @access  Private
const getEventsByMonth = catchAsync(async (req, res) => {
  const { year, month } = req.params;
  
  const date = new Date(year, month - 1, 1);
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  
  // ✅ Filter by authenticated user
  const events = await Event.find({
    userId: req.user._id,
    date: { $gte: start, $lte: end }
  }).sort('date').lean();

  res.status(200).json({
    success: true,
    data: { events }
  });
});

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Private
const getEvent = catchAsync(async (req, res) => {
  // ✅ Ensure event belongs to authenticated user
  const event = await Event.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).lean();

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { event }
  });
});

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private
const updateEvent = catchAsync(async (req, res) => {
  // ✅ Update only if event belongs to authenticated user
  const event = await Event.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    req.body,
    { new: true, runValidators: true }
  );

  if (!event) {
    throw new AppError('Event not found or access denied', 404);
  }

  res.status(200).json({
    success: true,
    data: { event }
  });
});

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private
const deleteEvent = catchAsync(async (req, res) => {
  // ✅ Delete only if event belongs to authenticated user
  const event = await Event.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!event) {
    throw new AppError('Event not found or access denied', 404);
  }

  res.status(204).json({
    success: true,
    data: null
  });
});

// @desc    Get upcoming events
// @route   GET /api/events/upcoming
// @access  Private
const getUpcomingEvents = catchAsync(async (req, res) => {
  const { limit = 5 } = req.query;
  
  // ✅ Filter by authenticated user
  const events = await Event.find({
    userId: req.user._id,
    date: { $gte: new Date() }
  })
    .sort('date')
    .limit(limit * 1)
    .lean();

  res.status(200).json({
    success: true,
    data: { events }
  });
});

module.exports = {
  createEvent,
  getEvents,
  getEventsByDate,
  getEventsByMonth,
  getEvent,
  updateEvent,
  deleteEvent,
  getUpcomingEvents
};