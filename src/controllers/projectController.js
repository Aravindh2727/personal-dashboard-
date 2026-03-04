// D:\new\personal-dashboard-backend\src\controllers\projectController.js
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private
const createProject = catchAsync(async (req, res) => {
  console.log('Creating project with data:', req.body);
  
  // Clean up URLs - if they're empty strings, set to undefined
  const projectData = {
    ...req.body,
    userId: req.user._id
  };

  // Handle empty URLs
  if (projectData.githubLink === '') {
    delete projectData.githubLink;
  }
  if (projectData.demoLink === '') {
    delete projectData.demoLink;
  }

  // Handle techStack - if it's a string, convert to array
  if (typeof projectData.techStack === 'string') {
    projectData.techStack = projectData.techStack.split(',').map(t => t.trim()).filter(t => t);
  }

  const project = await Project.create(projectData);

  res.status(201).json({
    success: true,
    data: { project }
  });
});

// @desc    Get all projects for current user
// @route   GET /api/projects
// @access  Private
const getProjects = catchAsync(async (req, res) => {
  const { status, featured, page = 1, limit = 10, sort = '-createdAt' } = req.query;
  
  const query = { userId: req.user._id };
  
  if (status) {
    query.status = status;
  }
  
  if (featured === 'true') {
    query.isFeatured = true;
  }
  
  const projects = await Project.find(query)
    .sort(sort)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

  const total = await Project.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      projects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
const getProject = catchAsync(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.id,
    userId: req.user._id
  }).lean();

  if (!project) {
    throw new AppError('Project not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { project }
  });
});

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private
const updateProject = catchAsync(async (req, res) => {
  console.log('Updating project with data:', req.body);
  
  // Clean up URLs - if they're empty strings, set to undefined
  const updateData = { ...req.body };
  
  if (updateData.githubLink === '') {
    delete updateData.githubLink;
  }
  if (updateData.demoLink === '') {
    delete updateData.demoLink;
  }

  // Handle techStack
  if (typeof updateData.techStack === 'string') {
    updateData.techStack = updateData.techStack.split(',').map(t => t.trim()).filter(t => t);
  }

  const project = await Project.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    updateData,
    { new: true, runValidators: true }
  );

  if (!project) {
    throw new AppError('Project not found or access denied', 404);
  }

  res.status(200).json({
    success: true,
    data: { project }
  });
});

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private
const deleteProject = catchAsync(async (req, res) => {
  const project = await Project.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!project) {
    throw new AppError('Project not found or access denied', 404);
  }

  res.status(204).json({
    success: true,
    data: null
  });
});

// @desc    Toggle featured status
// @route   PATCH /api/projects/:id/feature
// @access  Private
const toggleFeatured = catchAsync(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.id,
    userId: req.user._id
  });

  if (!project) {
    throw new AppError('Project not found', 404);
  }

  project.isFeatured = !project.isFeatured;
  await project.save();

  res.status(200).json({
    success: true,
    data: { project }
  });
});

// @desc    Update project status
// @route   PATCH /api/projects/:id/status
// @access  Private
const updateStatus = catchAsync(async (req, res) => {
  const { status } = req.body;

  if (!['planning', 'in-progress', 'completed', 'on-hold'].includes(status)) {
    throw new AppError('Invalid status', 400);
  }

  const project = await Project.findOneAndUpdate(
    { 
      _id: req.params.id, 
      userId: req.user._id 
    },
    { status },
    { new: true, runValidators: true }
  );

  if (!project) {
    throw new AppError('Project not found or access denied', 404);
  }

  res.status(200).json({
    success: true,
    data: { project }
  });
});

// @desc    Search projects
// @route   GET /api/projects/search
// @access  Private
const searchProjects = catchAsync(async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim() === '') {
    throw new AppError('Search query is required', 400);
  }

  const projects = await Project.find({
    userId: req.user._id,
    $text: { $search: q }
  })
    .sort({ score: { $meta: 'textScore' } })
    .lean();

  res.status(200).json({
    success: true,
    data: { projects }
  });
});

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  toggleFeatured,
  updateStatus,
  searchProjects
};