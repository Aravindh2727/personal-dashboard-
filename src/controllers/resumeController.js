// D:\new\personal-dashboard-backend\src\controllers\resumeController.js
const Resume = require('../models/Resume');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const fs = require('fs-extra');

// @desc    Upload resume
// @route   POST /api/resume/upload
// @access  Private
const uploadResume = catchAsync(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded', 400);
  }

  // Check if file is PDF
  if (req.file.mimetype !== 'application/pdf') {
    await fs.remove(req.file.path);
    throw new AppError('Only PDF files are allowed', 400);
  }

  // Check if user already has a resume
  const existingResume = await Resume.findOne({ userId: req.user._id });

  if (existingResume) {
    // Delete old file
    try {
      await fs.remove(existingResume.path);
    } catch (error) {
      console.error('Error deleting old resume:', error);
    }
    // Delete old record
    await existingResume.deleteOne();
  }

  // ✅ Always set userId from authenticated user
  const resumeData = {
    userId: req.user._id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    path: req.file.path,
    isActive: true
  };

  const resume = await Resume.create(resumeData);

  res.status(201).json({
    success: true,
    data: { resume }
  });
});

// @desc    Get current user's resume
// @route   GET /api/resume
// @access  Private
const getResume = catchAsync(async (req, res) => {
  // ✅ Get only authenticated user's resume
  const resume = await Resume.findOne({ userId: req.user._id }).lean();

  if (!resume) {
    throw new AppError('Resume not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { resume }
  });
});

// @desc    Delete resume
// @route   DELETE /api/resume
// @access  Private
const deleteResume = catchAsync(async (req, res) => {
  // ✅ Delete only authenticated user's resume
  const resume = await Resume.findOne({ userId: req.user._id });

  if (!resume) {
    throw new AppError('Resume not found', 404);
  }

  // Delete physical file
  try {
    await fs.remove(resume.path);
  } catch (error) {
    console.error('Error deleting resume file:', error);
  }

  await resume.deleteOne();

  res.status(204).json({
    success: true,
    data: null
  });
});

// @desc    Download resume
// @route   GET /api/resume/download
// @access  Private
const downloadResume = catchAsync(async (req, res) => {
  // ✅ Download only authenticated user's resume
  const resume = await Resume.findOne({ userId: req.user._id });

  if (!resume) {
    throw new AppError('Resume not found', 404);
  }

  // Check if file exists
  const fileExists = await fs.pathExists(resume.path);
  if (!fileExists) {
    throw new AppError('Resume file not found', 404);
  }

  res.download(resume.path, resume.originalName);
});

module.exports = {
  uploadResume,
  getResume,
  deleteResume,
  downloadResume
};