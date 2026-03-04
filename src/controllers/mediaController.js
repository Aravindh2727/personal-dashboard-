// D:\new\personal-dashboard-backend\src\controllers\mediaController.js
const Media = require('../models/Media');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const fs = require('fs-extra');
const path = require('path');

// Helper functions
const isImageFile = (mimeType) => mimeType?.startsWith('image/');
const isVideoFile = (mimeType) => mimeType?.startsWith('video/');

// @desc    Upload media
// @route   POST /api/media/upload
// @access  Private
const uploadMedia = catchAsync(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded', 400);
  }

  const mediaType = isImageFile(req.file.mimetype) ? 'image' : 'video';

  // ✅ Always set userId from authenticated user
  const mediaData = {
    userId: req.user._id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    caption: req.body.caption || '',
    size: req.file.size,
    type: mediaType,
    mimeType: req.file.mimetype,
    path: req.file.path,
    tags: req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : []
  };

  const media = await Media.create(mediaData);

  res.status(201).json({
    success: true,
    data: { media }
  });
});

// @desc    Upload multiple media
// @route   POST /api/media/upload-multiple
// @access  Private
const uploadMultipleMedia = catchAsync(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  // ✅ Create media with userId from authenticated user
  const media = await Promise.all(
    req.files.map(async (file) => {
      const mediaType = isImageFile(file.mimetype) ? 'image' : 'video';
      
      const mediaData = {
        userId: req.user._id,
        fileName: file.filename,
        originalName: file.originalname,
        caption: req.body.caption || '',
        size: file.size,
        type: mediaType,
        mimeType: file.mimetype,
        path: file.path,
        tags: req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : []
      };
      
      return Media.create(mediaData);
    })
  );

  res.status(201).json({
    success: true,
    data: { media }
  });
});

// @desc    Get all media for current user
// @route   GET /api/media
// @access  Private
const getMedia = catchAsync(async (req, res) => {
  const { type, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  
  // ✅ Filter by authenticated user
  const query = { userId: req.user._id };
  
  if (type && ['image', 'video'].includes(type)) {
    query.type = type;
  }
  
  const media = await Media.find(query)
    .sort(sort)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

  const total = await Media.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      media,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

// @desc    Get single media item
// @route   GET /api/media/:id
// @access  Private
const getMediaItem = catchAsync(async (req, res) => {
  // ✅ Ensure media belongs to authenticated user
  const media = await Media.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).lean();

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { media }
  });
});

// @desc    Update media
// @route   PUT /api/media/:id
// @access  Private
const updateMedia = catchAsync(async (req, res) => {
  const { caption, tags } = req.body;

  const updateData = {};
  if (caption !== undefined) updateData.caption = caption;
  if (tags !== undefined) updateData.tags = tags.split(',').map(t => t.trim());

  // ✅ Update only if media belongs to authenticated user
  const media = await Media.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    updateData,
    { new: true, runValidators: true }
  );

  if (!media) {
    throw new AppError('Media not found or access denied', 404);
  }

  res.status(200).json({
    success: true,
    data: { media }
  });
});

// @desc    Delete media
// @route   DELETE /api/media/:id
// @access  Private
const deleteMedia = catchAsync(async (req, res) => {
  // ✅ Delete only if media belongs to authenticated user
  const media = await Media.findOne({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!media) {
    throw new AppError('Media not found or access denied', 404);
  }

  // Delete physical file
  try {
    await fs.remove(media.path);
    
    if (media.thumbnail) {
      await fs.remove(media.thumbnail);
    }
  } catch (error) {
    console.error('Error deleting media file:', error);
  }

  await media.deleteOne();

  res.status(204).json({
    success: true,
    data: null
  });
});

// @desc    Search media
// @route   GET /api/media/search
// @access  Private
const searchMedia = catchAsync(async (req, res) => {
  const { q } = req.query;

  if (!q) {
    throw new AppError('Search query is required', 400);
  }

  // ✅ Search only within user's media
  const media = await Media.find({
    userId: req.user._id,
    $text: { $search: q }
  })
    .sort({ score: { $meta: 'textScore' } })
    .lean();

  res.status(200).json({
    success: true,
    data: { media }
  });
});

module.exports = {
  uploadMedia,
  uploadMultipleMedia,
  getMedia,
  getMediaItem,
  updateMedia,
  deleteMedia,
  searchMedia
};