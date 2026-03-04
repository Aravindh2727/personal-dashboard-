// D:\new\personal-dashboard-backend\src\server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const passport = require('passport');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const eventRoutes = require('./routes/eventRoutes');
const fileRoutes = require('./routes/fileRoutes');
const projectRoutes = require('./routes/projectRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const fileViewRoutes = require('./routes/fileViewRoutes');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');

// Import config
require('./config/passport');

const app = express();

// ==================== MIDDLEWARE ====================

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Security headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      frameSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      connectSrc: ["'self'", "http://localhost:3000", "http://localhost:5000"],
      fontSrc: ["'self'", "https:", "data:"],
      objectSrc: ["'self'", "data:", "blob:"],
      mediaSrc: ["'self'", "data:", "blob:"],
      frameAncestors: ["'self'", "http://localhost:3000"]
    }
  }
}));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ==================== RATE LIMITING (DISABLED IN DEVELOPMENT) ====================

// Check if we're in development mode
const isDevelopment = process.env.NODE_ENV === 'development';

if (isDevelopment) {
  console.log('🔓 Development mode: Rate limiting DISABLED');
  
  // In development, we still create the limiters but with very high limits
  // or we can skip them entirely
  
  // General API rate limiter (very high limit for development)
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 1000, // 1000 requests per minute (practically unlimited)
    message: 'Too many requests',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => true // Skip all rate limiting in development
  });

  // Auth routes rate limiter (also skipped)
  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 1000,
    message: 'Too many authentication attempts',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => true
  });

  // File upload rate limiter (also skipped)
  const uploadLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 1000,
    message: 'Too many upload attempts',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => true
  });

  // Apply rate limiters (they will be skipped)
  app.use('/api/auth', authLimiter);
  app.use('/api/files/upload', uploadLimiter);
  app.use('/api/files/upload-multiple', uploadLimiter);
  app.use('/api/media/upload', uploadLimiter);
  app.use('/api/media/upload-multiple', uploadLimiter);
  app.use('/api', apiLimiter);
  
} else {
  // Production rate limiting (stricter)
  console.log('🔒 Production mode: Rate limiting ENABLED');
  
  // General API rate limiter
  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 15 minutes
    max: 100,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Auth routes rate limiter
  const authLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100,
    message: 'Too many authentication attempts, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
  });

  // File upload rate limiter
  const uploadLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 hour
    max: 100,
    message: 'Too many upload attempts, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Apply rate limiters
  app.use('/api/auth', authLimiter);
  app.use('/api/files/upload', uploadLimiter);
  app.use('/api/files/upload-multiple', uploadLimiter);
  app.use('/api/media/upload', uploadLimiter);
  app.use('/api/media/upload-multiple', uploadLimiter);
  app.use('/api', apiLimiter);
}

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: 'lax'
  }
}));

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// ==================== STATIC FILE SERVING ====================

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  }
}));

app.use('/files', express.static(path.join(__dirname, 'uploads/files'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  }
}));

app.use('/media', express.static(path.join(__dirname, 'uploads/media'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  }
}));

app.use('/resumes', express.static(path.join(__dirname, 'uploads/resumes'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:3000');
  }
}));

// ==================== TEST ROUTES ====================

app.get('/api/test', (req, res) => {
  res.status(200).json({ 
    success: true, 
    message: 'Backend is working!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    success: true, 
    status: 'OK', 
    message: 'Server is running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// ==================== API ROUTES ====================

app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/view', fileViewRoutes);

// ==================== ERROR HANDLING ====================

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.originalUrl} not found` 
  });
});

// Error handling middleware
app.use(errorHandler);

// ==================== DATABASE CONNECTION ====================

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => {
    console.log('✅ Connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📍 Local: http://localhost:${PORT}`);
      console.log(`🔧 Test endpoint: http://localhost:${PORT}/api/test`);
      console.log(`🔗 Google Auth enabled`);
      console.log(`🌐 CORS enabled for: ${process.env.CLIENT_URL || 'http://localhost:3000'}`);
      console.log(`🔓 Rate limiting: ${isDevelopment ? 'DISABLED (Development Mode)' : 'ENABLED'}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  mongoose.connection.close();
  process.exit(0);
});