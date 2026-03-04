// D:\new\personal-dashboard-backend\src\routes\fileViewRoutes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const jwt = require('jsonwebtoken');
const { verifyToken } = require('../middleware/auth');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const File = require('../models/File');
const Media = require('../models/Media');
const Resume = require('../models/Resume');
const User = require('../models/User');

// Middleware to verify token from header OR query parameter
const verifyTokenFromRequest = catchAsync(async (req, res, next) => {
  let token;

  console.log('🔐 Auth middleware - Headers:', req.headers);
  console.log('🔐 Auth middleware - Query:', req.query);

  // Check Authorization header first
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('📝 Token found in Authorization header');
  }
  
  // Check query parameter (for new tab opens)
  if (!token && req.query.token) {
    token = req.query.token;
    console.log('📝 Token found in query parameter');
  }

  // Check cookie
  if (!token && req.cookies?.token) {
    token = req.cookies.token;
    console.log('🍪 Token found in cookie');
  }

  if (!token) {
    console.log('❌ No token found');
    return next(new AppError('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    console.log('🔍 Verifying token...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ Token verified, user ID:', decoded.id);

    // Get user from database
    const user = await User.findById(decoded.id).select('-__v');

    if (!user) {
      console.log('❌ User not found in database');
      return next(new AppError('User not found', 401));
    }

    console.log('👤 User authenticated:', user.email);
    
    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    console.log('❌ Token verification error:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired. Please login again', 401));
    }
    return next(new AppError('Not authorized', 401));
  }
});

// Serve file by ID - accepts token in header OR query
router.get('/file/:id', verifyTokenFromRequest, catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { download } = req.query;
  
  console.log('🔍 File view request for ID:', id);
  
  // Try to find in Files collection
  let file = await File.findById(id);
  
  if (!file) {
    // Try Media collection
    file = await Media.findById(id);
  }
  
  if (!file) {
    // Try Resume collection
    file = await Resume.findById(id);
  }
  
  if (!file) {
    console.log('❌ File not found in any collection');
    return next(new AppError('File not found', 404));
  }
  
  console.log('📄 File found:', file.originalName || file.fileName);
  
  // Check if user owns the file
  if (file.userId.toString() !== req.user._id.toString()) {
    console.log('❌ Unauthorized: User does not own this file');
    return next(new AppError('Not authorized', 403));
  }
  
  // Check if file exists on disk
  const filePath = file.path;
  console.log('📁 File path:', filePath);
  
  if (!await fs.pathExists(filePath)) {
    console.log('❌ File not found on disk');
    return next(new AppError('File not found on server', 404));
  }
  
  // Get file extension
  const ext = path.extname(filePath).toLowerCase();
  
  // Comprehensive MIME types mapping
  const mimeTypes = {
    // Images
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.bmp': 'image/bmp',
    '.ico': 'image/x-icon',
    
    // Videos
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.ogg': 'video/ogg',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.mkv': 'video/x-matroska',
    
    // Documents
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.txt': 'text/plain',
    '.rtf': 'application/rtf',
    
    // Archives
    '.zip': 'application/zip',
    '.rar': 'application/x-rar-compressed',
    '.7z': 'application/x-7z-compressed',
    '.tar': 'application/x-tar',
    '.gz': 'application/gzip',
    
    // Data
    '.json': 'application/json',
    '.csv': 'text/csv',
    '.xml': 'application/xml',
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.md': 'text/markdown',
    
    // Default
    'default': 'application/octet-stream'
  };
  
  const contentType = mimeTypes[ext] || mimeTypes.default;
  
  // Set headers
  const filename = encodeURIComponent(file.originalName || file.fileName);
  
  // Files that can be previewed in browser
  const previewableTypes = [
    '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp',
    '.mp4', '.webm', '.ogg', '.mov',
    '.txt', '.html', '.css', '.js', '.json', '.xml', '.md'
  ];
  
  const canPreview = previewableTypes.includes(ext);
  
  // Determine if this is a download request
  const isDownload = download === 'true' || download === '1';
  
  // Set Content-Disposition header based on request
  if (isDownload) {
    // Force download
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    console.log('📥 Forcing download (attachment)');
  } else if (canPreview) {
    // Allow browser to preview
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    console.log('👁️ Allowing browser preview (inline)');
  } else {
    // Default to download for non-previewable files
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    console.log('📥 Non-previewable file, forcing download');
  }
  
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  console.log(`✅ Serving file: ${filename} (${contentType})`);
  console.log(`📊 File size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
  
  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  
  fileStream.on('error', (error) => {
    console.error('Error streaming file:', error);
    if (!res.headersSent) {
      next(new AppError('Error streaming file', 500));
    }
  });
  
  fileStream.pipe(res);
}));

// NEW: Serve resume by user ID (for the current user's resume)
router.get('/resume', verifyTokenFromRequest, catchAsync(async (req, res, next) => {
  const { download } = req.query;
  
  console.log('🔍 Resume view request for user:', req.user._id);
  
  // Find resume for the current user
  const resume = await Resume.findOne({ userId: req.user._id });
  
  if (!resume) {
    console.log('❌ Resume not found for user:', req.user._id);
    return next(new AppError('Resume not found', 404));
  }
  
  console.log('📄 Resume found:', resume.originalName || resume.fileName);
  
  // Check if file exists on disk
  const filePath = resume.path;
  console.log('📁 Resume path:', filePath);
  
  if (!await fs.pathExists(filePath)) {
    console.log('❌ Resume file not found on disk');
    return next(new AppError('Resume file not found on server', 404));
  }
  
  // Get file extension
  const ext = path.extname(filePath).toLowerCase();
  
  // Set content type
  const contentType = ext === '.pdf' ? 'application/pdf' : 'application/octet-stream';
  
  // Set headers
  const filename = encodeURIComponent(resume.originalName || resume.fileName);
  
  // Determine if this is a download request
  const isDownload = download === 'true' || download === '1';
  
  if (isDownload) {
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    console.log('📥 Forcing resume download (attachment)');
  } else {
    // Allow browser to preview PDFs
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    console.log('👁️ Allowing resume preview (inline)');
  }
  
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  console.log(`✅ Serving resume: ${filename} (${contentType})`);
  console.log(`📊 Resume size: ${(resume.size / 1024 / 1024).toFixed(2)}MB`);
  
  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  
  fileStream.on('error', (error) => {
    console.error('Error streaming resume:', error);
    if (!res.headersSent) {
      next(new AppError('Error streaming resume', 500));
    }
  });
  
  fileStream.pipe(res);
}));

// Test route
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'File view routes are working',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;