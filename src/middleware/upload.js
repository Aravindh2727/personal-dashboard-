// D:\new\personal-dashboard-backend\src\middleware\upload.js
const multer = require('multer');
const AppError = require('../utils/AppError');
const upload = require('../config/multer');
const fs = require('fs-extra');
const path = require('path');

// Handle single file upload
const uploadSingle = (fieldName, type) => {
  return (req, res, next) => {
    req.params.type = type;
    const uploadMiddleware = upload.single(fieldName);
    
    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new AppError('File too large. Max size is 10MB', 400));
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(new AppError('Too many files or wrong field name', 400));
        }
        return next(new AppError(err.message, 400));
      } else if (err) {
        return next(new AppError(err.message, 400));
      }
      
      // Add user-specific path if needed
      if (req.file && req.user) {
        // You can modify the file path here if needed
        console.log(`📁 File uploaded by user ${req.user._id}: ${req.file.filename}`);
      }
      
      next();
    });
  };
};

// Handle multiple files upload
const uploadMultiple = (fieldName, maxCount, type) => {
  return (req, res, next) => {
    req.params.type = type;
    const uploadMiddleware = upload.array(fieldName, maxCount);
    
    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new AppError('File too large. Max size is 10MB', 400));
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return next(new AppError(`Too many files. Max ${maxCount} files allowed`, 400));
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(new AppError('Unexpected field name', 400));
        }
        return next(new AppError(err.message, 400));
      } else if (err) {
        return next(new AppError(err.message, 400));
      }
      
      // Log uploads
      if (req.files && req.files.length > 0 && req.user) {
        console.log(`📁 ${req.files.length} files uploaded by user ${req.user._id}`);
      }
      
      next();
    });
  };
};

// Clean up temporary files on error
const cleanupOnError = (err, req, res, next) => {
  // If there are uploaded files and an error occurred, delete them
  if (req.file) {
    fs.remove(req.file.path).catch(console.error);
  }
  if (req.files && req.files.length > 0) {
    req.files.forEach(file => {
      fs.remove(file.path).catch(console.error);
    });
  }
  next(err);
};

module.exports = {
  uploadSingle,
  uploadMultiple,
  cleanupOnError
};