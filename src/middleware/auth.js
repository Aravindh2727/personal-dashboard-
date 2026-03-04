// D:\new\personal-dashboard-backend\src\middleware\auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// Generate JWT token using MongoDB _id
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Verify JWT token and attach user to request
const verifyToken = catchAsync(async (req, res, next) => {
  let token;

  console.log('🔐 Auth middleware - Headers:', req.headers);

  // Check Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('📝 Token found in Authorization header');
    console.log('🔐 Token:', token);
  }

  // Check cookie (if using cookies)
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

    // Get user from database using the _id from token
    const user = await User.findById(decoded.id).select('-__v');

    if (!user) {
      console.log('❌ User not found in database');
      return next(new AppError('User not found', 401));
    }

    console.log('👤 User authenticated:', user.email);
    
    // Add full user object to request
    req.user = user;
    req.userId = user._id; // Also add userId for convenience
    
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

// Generic ownership validation middleware
const validateOwnership = (Model, resourceName = 'resource') => {
  return catchAsync(async (req, res, next) => {
    const resourceId = req.params.id;
    const userId = req.user._id;

    if (!resourceId) {
      return next(new AppError('Resource ID is required', 400));
    }

    console.log(`🔍 Checking ownership of ${resourceName} ${resourceId} for user ${userId}`);

    // Find resource by ID AND userId
    const resource = await Model.findOne({
      _id: resourceId,
      userId: userId
    });

    if (!resource) {
      console.log(`❌ ${resourceName} not found or not owned by user`);
      return next(new AppError(`${resourceName} not found or access denied`, 403));
    }

    console.log(`✅ Ownership verified for ${resourceName}`);
    
    // Attach resource to request for later use
    req.resource = resource;
    next();
  });
};

// Check if user owns the resource (alternative method using query)
const checkOwnership = (Model) => {
  return catchAsync(async (req, res, next) => {
    const resourceId = req.params.id;
    const userId = req.user._id;

    const resource = await Model.findById(resourceId);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    // Check if the userId field exists and matches
    if (!resource.userId) {
      return next(new AppError('Resource has no owner field', 500));
    }

    if (resource.userId.toString() !== userId.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to access this resource', 403));
    }

    req.resource = resource;
    next();
  });
};

// Optional auth - doesn't error if no token (for public routes)
const optionalAuth = catchAsync(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) {
        req.user = user;
        req.userId = user._id;
      }
    } catch (error) {
      // Ignore token errors for optional auth
    }
  }
  next();
});

// Admin only middleware
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  next();
};

module.exports = {
  generateToken,
  verifyToken,
  validateOwnership,
  checkOwnership,
  optionalAuth,
  adminOnly
};