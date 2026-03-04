// D:\new\personal-dashboard-backend\src\config\multer.js
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

// Ensure upload directories exist
const createUploadDirs = () => {
  const dirs = [
    'src/uploads/files',
    'src/uploads/media',
    'src/uploads/resumes'
  ];
  
  dirs.forEach(dir => {
    fs.ensureDirSync(dir);
  });
};

createUploadDirs();

// File filter function - UPDATED TO ALLOW IMAGES AND VIDEOS
const fileFilter = (req, file, cb) => {
  console.log('File filter checking:', file.mimetype, file.originalname);
  
  // Define allowed types for different upload purposes
  const allowedTypes = {
    // For general file uploads - allow everything
    files: [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'application/zip',
      'application/x-zip-compressed',
      'application/json',
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ],
    // For resumes - only PDF
    resumes: ['application/pdf'],
    // For media gallery - images and videos only
    media: [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'video/mp4',
      'video/webm',
      'video/ogg',
      'video/quicktime'
    ]
  };

  // Determine upload type from URL or default to 'files'
  let uploadType = 'files';
  if (req.originalUrl?.includes('/api/media')) {
    uploadType = 'media';
  } else if (req.originalUrl?.includes('/api/resume')) {
    uploadType = 'resumes';
  }

  console.log('Upload type:', uploadType);
  
  const allowed = allowedTypes[uploadType] || allowedTypes.files;

  if (allowed.includes(file.mimetype)) {
    console.log('✅ File type allowed:', file.mimetype);
    cb(null, true);
  } else {
    console.log('❌ File type rejected:', file.mimetype);
    cb(new Error(`Invalid file type. Allowed types: ${allowed.join(', ')}`), false);
  }
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadType = 'files';
    if (req.originalUrl?.includes('/api/media')) {
      uploadType = 'media';
    } else if (req.originalUrl?.includes('/api/resume')) {
      uploadType = 'resumes';
    }
    
    // Create user-specific subdirectory
    const userId = req.user?._id?.toString() || 'anonymous';
    const userDir = path.join('src/uploads', uploadType, userId);
    fs.ensureDirSync(userDir);
    
    console.log('Saving file to:', userDir);
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    const filename = `${uniqueId}${ext}`;
    console.log('Generated filename:', filename);
    cb(null, filename);
  }
});

// Multer upload instance
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
    fieldSize: 50 * 1024 * 1024
  }
});

module.exports = upload;