// D:\new\personal-dashboard-backend\src\controllers\fileController.js
const File = require('../models/File');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const fs = require('fs-extra');
const path = require('path');

// @desc    Upload single file
// @route   POST /api/files/upload
// @access  Private
const uploadFile = catchAsync(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded', 400);
  }

  console.log('📤 Uploading single file:', {
    name: req.file.originalname,
    type: req.file.mimetype,
    size: `${(req.file.size / 1024 / 1024).toFixed(2)}MB`
  });

  // Determine folder based on file type
  let folder = 'others';
  if (req.file.mimetype.startsWith('image/')) {
    folder = 'images';
  } else if (req.file.mimetype.startsWith('video/')) {
    folder = 'videos';
  } else if (req.file.mimetype === 'application/pdf' || 
             req.file.originalname.match(/\.(doc|docx|txt|pdf)$/i)) {
    folder = 'documents';
  }

  // Always set userId from authenticated user
  const fileData = {
    userId: req.user._id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    type: req.file.mimetype,
    mimeType: req.file.mimetype,
    folder: req.body.folder || folder,
    path: req.file.path,
    metadata: {
      extension: path.extname(req.file.originalname).toLowerCase(),
      lastModified: Date.now()
    }
  };

  const file = await File.create(fileData);
  console.log('✅ File created in database:', file._id);

  // Generate URLs for the file
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const fileResponse = {
    ...file.toObject(),
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
    thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
  };

  res.status(201).json({
    success: true,
    data: { file: fileResponse }
  });
});

// @desc    Upload multiple files
// @route   POST /api/files/upload-multiple
// @access  Private
const uploadMultipleFiles = catchAsync(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  console.log(`📤 Received ${req.files.length} files for upload from user ${req.user._id}`);
  console.log('Files details:', req.files.map(f => ({ 
    name: f.originalname, 
    type: f.mimetype, 
    size: `${(f.size / 1024 / 1024).toFixed(2)}MB`
  })));

  // Create files with userId from authenticated user
  const files = await Promise.all(
    req.files.map(async (file) => {
      // Determine folder based on file type
      let folder = 'others';
      if (file.mimetype.startsWith('image/')) {
        folder = 'images';
      } else if (file.mimetype.startsWith('video/')) {
        folder = 'videos';
      } else if (file.mimetype === 'application/pdf' || 
                 file.originalname.match(/\.(doc|docx|txt|pdf)$/i)) {
        folder = 'documents';
      }

      // Use folder from request body if provided, otherwise use detected folder
      const targetFolder = req.body.folder || folder;

      console.log(`Processing file: ${file.originalname} -> Folder: ${targetFolder}`);

      const fileData = {
        userId: req.user._id,
        fileName: file.filename,
        originalName: file.originalname,
        size: file.size,
        type: file.mimetype,
        mimeType: file.mimetype,
        folder: targetFolder,
        path: file.path,
        metadata: {
          extension: path.extname(file.originalname).toLowerCase(),
          lastModified: Date.now()
        }
      };

      return File.create(fileData);
    })
  );

  console.log(`✅ Successfully created ${files.length} file records in database`);

  // Generate URLs for all files
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const filesResponse = files.map(file => {
    const fileObj = file.toObject();
    return {
      ...fileObj,
      viewUrl: `${baseUrl}/api/view/file/${file._id}`,
      downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
      thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
    };
  });

  res.status(201).json({
    success: true,
    data: { files: filesResponse }
  });
});

// @desc    Get all files for current user
// @route   GET /api/files
// @access  Private
const getFiles = catchAsync(async (req, res) => {
  const { folder, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  
  // Filter by authenticated user
  const query = { userId: req.user._id };
  
  if (folder && folder !== 'root' && folder !== 'undefined' && folder !== 'null') {
    query.folder = folder;
  }
  
  console.log(`📂 Fetching files for user ${req.user._id} with query:`, query);

  const files = await File.find(query)
    .sort(sort)
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .lean();

  const total = await File.countDocuments(query);

  // Get folder counts for this user only
  const folderCounts = await File.aggregate([
    { $match: { userId: req.user._id } },
    { $group: { 
        _id: '$folder', 
        count: { $sum: 1 },
        totalSize: { $sum: '$size' }
      } 
    }
  ]);

  console.log(`Found ${files.length} files, total in database: ${total}`);

  // Add URLs to each file
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const filesWithUrls = files.map(file => ({
    ...file,
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
    thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
  }));

  res.status(200).json({
    success: true,
    data: {
      files: filesWithUrls,
      folderCounts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    }
  });
});

// @desc    Get single file
// @route   GET /api/files/:id
// @access  Private
const getFile = catchAsync(async (req, res) => {
  // Ensure file belongs to authenticated user
  const file = await File.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).lean();

  if (!file) {
    throw new AppError('File not found', 404);
  }

  // Add URLs
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const fileWithUrls = {
    ...file,
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
    thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
  };

  res.status(200).json({
    success: true,
    data: { file: fileWithUrls }
  });
});

// @desc    Delete file
// @route   DELETE /api/files/:id
// @access  Private
const deleteFile = catchAsync(async (req, res) => {
  // Find and delete only if file belongs to authenticated user
  const file = await File.findOne({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!file) {
    throw new AppError('File not found or access denied', 404);
  }

  console.log(`🗑️ Deleting file: ${file.originalName} (${file._id})`);

  // Delete physical file from disk
  try {
    if (await fs.pathExists(file.path)) {
      await fs.remove(file.path);
      console.log(`✅ Physical file deleted: ${file.path}`);
    } else {
      console.log(`⚠️ Physical file not found: ${file.path}`);
    }
  } catch (error) {
    console.error('Error deleting physical file:', error);
  }

  // Delete from database
  await file.deleteOne();
  console.log(`✅ Database record deleted for file: ${file._id}`);

  res.status(200).json({
    success: true,
    message: 'File deleted successfully',
    data: null
  });
});

// @desc    Update file metadata (move to folder)
// @route   PATCH /api/files/:id
// @access  Private
const updateFile = catchAsync(async (req, res) => {
  const { folder } = req.body;

  if (!folder || !['documents', 'images', 'videos', 'others'].includes(folder)) {
    throw new AppError('Invalid folder name', 400);
  }

  // Update only if file belongs to authenticated user
  const file = await File.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    { folder },
    { new: true, runValidators: true }
  ).lean();

  if (!file) {
    throw new AppError('File not found or access denied', 404);
  }

  console.log(`File ${file._id} moved to folder: ${folder}`);

  // Add URLs
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const fileWithUrls = {
    ...file,
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
    thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
  };

  res.status(200).json({
    success: true,
    data: { file: fileWithUrls }
  });
});

// @desc    Search files
// @route   GET /api/files/search
// @access  Private
const searchFiles = catchAsync(async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim() === '') {
    throw new AppError('Search query is required', 400);
  }

  console.log(`Searching files for user ${req.user._id} with query: "${q}"`);

  // Search only within user's files
  const files = await File.find({
    userId: req.user._id,
    $or: [
      { originalName: { $regex: q, $options: 'i' } },
      { fileName: { $regex: q, $options: 'i' } },
      { folder: { $regex: q, $options: 'i' } }
    ]
  })
    .sort({ createdAt: -1 })
    .lean();

  console.log(`Found ${files.length} files matching "${q}"`);

  // Add URLs
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const filesWithUrls = files.map(file => ({
    ...file,
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`,
    thumbnailUrl: file.type?.startsWith('image/') ? `${baseUrl}/api/view/file/${file._id}` : null
  }));

  res.status(200).json({
    success: true,
    data: { files: filesWithUrls }
  });
});

// @desc    Get file statistics
// @route   GET /api/files/stats
// @access  Private
const getFileStats = catchAsync(async (req, res) => {
  const userId = req.user._id;

  const totalStats = await File.aggregate([
    { $match: { userId } },
    { $group: {
        _id: null,
        totalFiles: { $sum: 1 },
        totalStorage: { $sum: '$size' },
        images: { $sum: { $cond: [{ $eq: ['$folder', 'images'] }, 1, 0] } },
        videos: { $sum: { $cond: [{ $eq: ['$folder', 'videos'] }, 1, 0] } },
        documents: { $sum: { $cond: [{ $eq: ['$folder', 'documents'] }, 1, 0] } },
        others: { $sum: { $cond: [{ $eq: ['$folder', 'others'] }, 1, 0] } }
      }
    }
  ]);

  const recentUploads = await File.find({ userId })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const recentWithUrls = recentUploads.map(file => ({
    ...file,
    viewUrl: `${baseUrl}/api/view/file/${file._id}`,
    downloadUrl: `${baseUrl}/api/view/file/${file._id}?download=true`
  }));

  res.status(200).json({
    success: true,
    data: {
      stats: totalStats[0] || {
        totalFiles: 0,
        totalStorage: 0,
        images: 0,
        videos: 0,
        documents: 0,
        others: 0
      },
      recentUploads: recentWithUrls
    }
  });
});

// @desc    Get file for viewing (used by fileViewRoutes)
const getFileForViewing = async (fileId, userId) => {
  const file = await File.findOne({
    _id: fileId,
    userId: userId
  });

  if (!file) {
    throw new AppError('File not found', 404);
  }

  return file;
};

module.exports = {
  uploadFile,
  uploadMultipleFiles,
  getFiles,
  getFile,
  deleteFile,
  updateFile,
  searchFiles,
  getFileStats,
  getFileForViewing
};