// D:\new\personal-dashboard-backend\src\controllers\authController.js
const User = require('../models/User');
const Note = require('../models/Note');
const Event = require('../models/Event');
const File = require('../models/File');
const Project = require('../models/Project');
const Media = require('../models/Media');
const Resume = require('../models/Resume');
const { generateToken } = require('../middleware/auth');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const fs = require('fs-extra');
const path = require('path');

// @desc    Google OAuth callback
// @route   GET /api/auth/google/callback
// @access  Public
const googleCallback = catchAsync(async (req, res) => {
  const token = generateToken(req.user._id);
  
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  await User.findByIdAndUpdate(req.user._id, { lastLogin: Date.now() });

  res.redirect(`${process.env.CLIENT_URL}/auth/callback?token=${token}`);
});

// @desc    Get current user with counts
// @route   GET /api/auth/me
// @access  Private
const getMe = catchAsync(async (req, res) => {
  console.log('Getting user data for:', req.user._id);
  
  const user = await User.findById(req.user._id)
    .select('-__v')
    .lean();

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Get counts from respective collections
  const [notesCount, eventsCount, filesCount, projectsCount, mediaCount, resumeCount] = await Promise.all([
    Note.countDocuments({ userId: req.user._id }),
    Event.countDocuments({ userId: req.user._id }),
    File.countDocuments({ userId: req.user._id }),
    Project.countDocuments({ userId: req.user._id }),
    Media.countDocuments({ userId: req.user._id }),
    Resume.countDocuments({ userId: req.user._id })
  ]);

  // Get recent items for dashboard (optional)
  const [recentNotes, recentEvents, recentFiles, recentProjects] = await Promise.all([
    Note.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    Event.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    File.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
    Project.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean()
  ]);

  // Add counts and recent items to user object
  const userWithData = {
    ...user,
    counts: {
      notes: notesCount,
      events: eventsCount,
      files: filesCount,
      projects: projectsCount,
      media: mediaCount,
      resume: resumeCount
    },
    recent: {
      notes: recentNotes,
      events: recentEvents,
      files: recentFiles,
      projects: recentProjects
    }
  };

  console.log('User data with counts:', {
    name: user.name,
    email: user.email,
    counts: userWithData.counts,
    socialLinksCount: user.socialLinks?.length || 0
  });

  res.status(200).json({
    success: true,
    data: { user: userWithData }
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = catchAsync(async (req, res) => {
  const { name, bio, profilePhoto, socialLinks } = req.body;

  console.log('Updating profile for user:', req.user._id);
  console.log('Received data:', { 
    name: name !== undefined, 
    bio: bio !== undefined, 
    hasProfilePhoto: !!profilePhoto, 
    socialLinks: socialLinks !== undefined 
  });

  // Get current user first to preserve existing data
  const currentUser = await User.findById(req.user._id);
  
  if (!currentUser) {
    throw new AppError('User not found', 404);
  }

  // Prepare update data - only update fields that are provided
  const updateData = {};
  
  if (name !== undefined) updateData.name = name;
  if (bio !== undefined) updateData.bio = bio;
  
  // Handle profile photo if provided
  if (profilePhoto !== undefined) {
    // Check if it's a valid image
    if (profilePhoto && !profilePhoto.startsWith('data:image') && !profilePhoto.startsWith('http')) {
      console.log('Invalid image format');
      throw new AppError('Invalid image format', 400);
    }

    // For base64 images, validate
    if (profilePhoto && profilePhoto.startsWith('data:image')) {
      const matches = profilePhoto.match(/^data:image\/([a-zA-Z0-9]+);base64,/);
      if (!matches) {
        throw new AppError('Invalid image format', 400);
      }

      const imageType = matches[1];
      const validTypes = ['jpeg', 'jpg', 'png', 'gif', 'webp'];
      
      if (!validTypes.includes(imageType)) {
        throw new AppError(`Invalid image type. Allowed: ${validTypes.join(', ')}`, 400);
      }

      // Check size (base64 string length to approximate file size)
      const base64Size = Math.round((profilePhoto.length * 3) / 4);
      if (base64Size > 5 * 1024 * 1024) {
        throw new AppError('Profile photo too large. Max 5MB', 413);
      }
    }

    updateData.profilePhoto = profilePhoto;
  }

  // Handle social links if provided
  if (socialLinks !== undefined) {
    updateData.socialLinks = socialLinks;
  }

  // Only update if there are changes
  if (Object.keys(updateData).length === 0) {
    console.log('No changes to update');
    
    // Still return user with counts
    const [notesCount, eventsCount, filesCount, projectsCount, mediaCount, resumeCount] = await Promise.all([
      Note.countDocuments({ userId: req.user._id }),
      Event.countDocuments({ userId: req.user._id }),
      File.countDocuments({ userId: req.user._id }),
      Project.countDocuments({ userId: req.user._id }),
      Media.countDocuments({ userId: req.user._id }),
      Resume.countDocuments({ userId: req.user._id })
    ]);

    const userWithCounts = {
      ...currentUser.toObject(),
      counts: {
        notes: notesCount,
        events: eventsCount,
        files: filesCount,
        projects: projectsCount,
        media: mediaCount,
        resume: resumeCount
      }
    };

    return res.status(200).json({
      success: true,
      data: { user: userWithCounts },
      message: 'No changes detected'
    });
  }

  // Update user
  const user = await User.findByIdAndUpdate(
    req.user._id,
    updateData,
    { new: true, runValidators: true }
  ).select('-__v');

  console.log('Profile updated successfully');

  // Get counts for the updated user
  const [notesCount, eventsCount, filesCount, projectsCount, mediaCount, resumeCount] = await Promise.all([
    Note.countDocuments({ userId: req.user._id }),
    Event.countDocuments({ userId: req.user._id }),
    File.countDocuments({ userId: req.user._id }),
    Project.countDocuments({ userId: req.user._id }),
    Media.countDocuments({ userId: req.user._id }),
    Resume.countDocuments({ userId: req.user._id })
  ]);

  // Add counts to user object
  const userWithCounts = {
    ...user.toObject(),
    counts: {
      notes: notesCount,
      events: eventsCount,
      files: filesCount,
      projects: projectsCount,
      media: mediaCount,
      resume: resumeCount
    }
  };

  console.log('Updated user data with counts:', {
    name: userWithCounts.name,
    email: userWithCounts.email,
    counts: userWithCounts.counts,
    socialLinksCount: userWithCounts.socialLinks?.length || 0
  });

  res.status(200).json({
    success: true,
    data: { user: userWithCounts }
  });
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logout = catchAsync(async (req, res) => {
  res.clearCookie('token');
  
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

// @desc    Delete account
// @route   DELETE /api/auth/account
// @access  Private
const deleteAccount = catchAsync(async (req, res) => {
  const userId = req.user._id;

  // Delete all user data from all collections
  await Promise.all([
    Note.deleteMany({ userId }),
    Event.deleteMany({ userId }),
    File.deleteMany({ userId }),
    Project.deleteMany({ userId }),
    Media.deleteMany({ userId }),
    Resume.deleteMany({ userId })
  ]);

  // Delete user's uploaded files from disk
  const uploadDirs = [
    path.join('src/uploads/files', userId.toString()),
    path.join('src/uploads/media', userId.toString()),
    path.join('src/uploads/resumes', userId.toString())
  ];

  for (const dir of uploadDirs) {
    if (await fs.pathExists(dir)) {
      await fs.remove(dir);
    }
  }

  // Delete user
  await User.findByIdAndDelete(userId);

  res.clearCookie('token');
  
  res.status(200).json({
    success: true,
    message: 'Account deleted successfully'
  });
});

module.exports = {
  googleCallback,
  getMe,
  updateProfile,
  logout,
  deleteAccount
};