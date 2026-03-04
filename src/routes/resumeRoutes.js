const express = require('express');
const router = express.Router();
const {
  uploadResume,
  getResume,
  deleteResume,
  downloadResume
} = require('../controllers/resumeController');
const { verifyToken } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

// All resume routes are protected
router.use(verifyToken);

router.post('/upload', uploadSingle('resume', 'resumes'), uploadResume);
router.get('/', getResume);
router.get('/download', downloadResume);
router.delete('/', deleteResume);

module.exports = router;