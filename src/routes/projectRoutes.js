const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  toggleFeatured,
  updateStatus,
  searchProjects
} = require('../controllers/projectController');
const { verifyToken, checkOwnership } = require('../middleware/auth');
const { validateProject, validateId, validatePagination } = require('../middleware/validation');
const Project = require('../models/Project');

// All project routes are protected
router.use(verifyToken);

router.route('/')
  .post(validateProject, createProject)
  .get(validatePagination, getProjects);

router.get('/search', searchProjects);
router.patch('/:id/feature', validateId, checkOwnership(Project), toggleFeatured);
router.patch('/:id/status', validateId, checkOwnership(Project), updateStatus);

router.route('/:id')
  .get(validateId, checkOwnership(Project), getProject)
  .put(validateId, validateProject, checkOwnership(Project), updateProject)
  .delete(validateId, checkOwnership(Project), deleteProject);

module.exports = router;