// D:\new\personal-dashboard-backend\src\controllers\fileViewController.js
const path = require('path');
const fs = require('fs-extra');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const File = require('../models/File');
const Media = require('../models/Media');
const Resume = require('../models/Resume');

// Serve file by ID
const serveFileById = catchAsync(async (req, res) => {
  const { id } = req.params;
  
  // Try to find in Files collection
  let file = await File.findById(id);
  let fileType = 'file';
  
  if (!file) {
    // Try Media collection
    file = await Media.findById(id);
    fileType = 'media';
  }
  
  if (!file) {
    // Try Resume collection
    file = await Resume.findById(id);
    fileType = 'resume';
  }
  
  if (!file) {
    throw new AppError('File not found', 404);
  }
  
  // Check if user owns the file
  if (file.userId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized', 403);
  }
  
  // Check if file exists on disk
  const filePath = file.path;
  if (!await fs.pathExists(filePath)) {
    throw new AppError('File not found on server', 404);
  }
  
  // Set proper content type
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.txt': 'text/plain',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName || file.fileName)}"`);
  
  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
});

// Serve file by path
const serveFileByPath = catchAsync(async (req, res) => {
  const { type, filename } = req.params;
  const userId = req.user._id.toString();
  
  const filePath = path.join(__dirname, '..', 'uploads', type, userId, filename);
  
  if (!await fs.pathExists(filePath)) {
    throw new AppError('File not found', 404);
  }
  
  res.sendFile(filePath);
});

module.exports = {
  serveFileById,
  serveFileByPath
};