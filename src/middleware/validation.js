// D:\new\personal-dashboard-backend\src\middleware\validation.js
const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg);
    return next(new AppError(errorMessages.join('. '), 400));
  }
  next();
};

// Auth validation
const validateAuth = [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email').optional().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  validate
];

// Note validation
const validateNote = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('content').trim().notEmpty().withMessage('Content is required'),
  body('type').optional().isIn(['general', 'daily', 'idea', 'todo']).withMessage('Invalid note type'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('color').optional().isHexColor().withMessage('Invalid color format'),
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// Event validation
const validateEvent = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('date').notEmpty().withMessage('Date is required').isISO8601().withMessage('Invalid date format'),
  body('time').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format. Use HH:MM'),
  body('isAllDay').optional().isBoolean(),
  body('color').optional().isHexColor().withMessage('Invalid color format'),
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// Project validation
const validateProject = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('techStack').optional().isArray().withMessage('Tech stack must be an array'),
  body('githubLink').optional().isURL().withMessage('Invalid GitHub URL'),
  body('demoLink').optional().isURL().withMessage('Invalid demo URL'),
  body('status').optional().isIn(['planning', 'in-progress', 'completed', 'on-hold']).withMessage('Invalid status'),
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// File validation
const validateFile = [
  body('folder').optional().isIn(['documents', 'images', 'videos', 'others']).withMessage('Invalid folder'),
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// Media validation
const validateMedia = [
  body('caption').optional().trim().isLength({ max: 500 }).withMessage('Caption cannot exceed 500 characters'),
  body('tags').optional().isString().withMessage('Tags must be a string'),
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// Resume validation
const validateResume = [
  // Ensure userId is NOT sent from client
  body('userId').isEmpty().withMessage('User ID cannot be provided manually'),
  validate
];

// ID validation
const validateId = [
  param('id').isMongoId().withMessage('Invalid ID format'),
  validate
];

// Pagination validation
const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sort').optional().isString().withMessage('Sort must be a string'),
  validate
];

// Ownership validation middleware (for routes)
const validateOwnership = (req, res, next) => {
  // This is now handled by the auth.js validateOwnership middleware
  next();
};

module.exports = {
  validate,
  validateAuth,
  validateNote,
  validateEvent,
  validateProject,
  validateFile,
  validateMedia,
  validateResume,
  validateId,
  validatePagination,
  validateOwnership
};