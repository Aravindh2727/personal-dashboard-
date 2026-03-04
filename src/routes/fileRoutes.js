const express = require('express');
const router = express.Router();
const {
  uploadFile,
  uploadMultipleFiles,
  getFiles,
  getFile,
  deleteFile,
  updateFile,
  searchFiles
} = require('../controllers/fileController');
const { verifyToken, checkOwnership } = require('../middleware/auth');
const { uploadSingle, uploadMultiple } = require('../middleware/upload');
const { validateId } = require('../middleware/validation');
const File = require('../models/File');

// All file routes are protected
router.use(verifyToken);

router.post('/upload', uploadSingle('file', 'files'), uploadFile);
router.post('/upload-multiple', uploadMultiple('files', 10, 'files'), uploadMultipleFiles);

router.get('/search', searchFiles);
router.get('/', getFiles);

router.route('/:id')
  .get(validateId, checkOwnership(File), getFile)
  .patch(validateId, checkOwnership(File), updateFile)
  .delete(validateId, checkOwnership(File), deleteFile);

module.exports = router;