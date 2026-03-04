// D:\new\personal-dashboard-backend\src\controllers\noteController.js
const Note = require('../models/Note');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// @desc    Create a new note
// @route   POST /api/notes
// @access  Private
const createNote = catchAsync(async (req, res) => {
  // ✅ CRITICAL: Always set userId from authenticated user
  const noteData = {
    ...req.body,
    userId: req.user._id  // Never trust client to send userId
  };

  const note = await Note.create(noteData);

  res.status(201).json({
    success: true,
    data: { note }
  });
});

// @desc    Get all notes for current user
// @route   GET /api/notes
// @access  Private
const getNotes = catchAsync(async (req, res) => {
  const { page = 1, limit = 10, type, search, sort = '-createdAt' } = req.query;
  
  // ✅ Filter by authenticated user only
  const query = { userId: req.user._id };
  
  // Filter by type
  if (type) {
    query.type = type;
  }
  
  // Search in title, content, and tags
  if (search) {
    query.$text = { $search: search };
  }
  
  const notes = await Note.find(query)
    .sort(sort)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

  const total = await Note.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

// @desc    Get single note
// @route   GET /api/notes/:id
// @access  Private
const getNote = catchAsync(async (req, res) => {
  // ✅ Ensure note belongs to authenticated user
  const note = await Note.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).lean();

  if (!note) {
    throw new AppError('Note not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { note }
  });
});

// @desc    Update note
// @route   PUT /api/notes/:id
// @access  Private
const updateNote = catchAsync(async (req, res) => {
  // ✅ Update only if note belongs to authenticated user
  const note = await Note.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    req.body,
    { new: true, runValidators: true }
  );

  if (!note) {
    throw new AppError('Note not found or access denied', 404);
  }

  res.status(200).json({
    success: true,
    data: { note }
  });
});

// @desc    Delete note
// @route   DELETE /api/notes/:id
// @access  Private
const deleteNote = catchAsync(async (req, res) => {
  // ✅ Delete only if note belongs to authenticated user
  const note = await Note.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!note) {
    throw new AppError('Note not found or access denied', 404);
  }

  res.status(204).json({
    success: true,
    data: null
  });
});

// @desc    Toggle pin status
// @route   PATCH /api/notes/:id/pin
// @access  Private
const togglePin = catchAsync(async (req, res) => {
  // ✅ Update only if note belongs to authenticated user
  const note = await Note.findOne({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!note) {
    throw new AppError('Note not found', 404);
  }

  note.isPinned = !note.isPinned;
  await note.save();

  res.status(200).json({
    success: true,
    data: { note }
  });
});

// @desc    Get notes by type
// @route   GET /api/notes/types/:type
// @access  Private
const getNotesByType = catchAsync(async (req, res) => {
  const { type } = req.params;
  const { page = 1, limit = 10 } = req.query;

  if (!['general', 'daily', 'idea', 'todo'].includes(type)) {
    throw new AppError('Invalid note type', 400);
  }

  // ✅ Filter by authenticated user
  const notes = await Note.find({
    userId: req.user._id,
    type
  })
    .sort('-createdAt')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

  const total = await Note.countDocuments({ userId: req.user._id, type });

  res.status(200).json({
    success: true,
    data: {
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

module.exports = {
  createNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
  togglePin,
  getNotesByType
};