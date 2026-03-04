const express = require('express');
const router = express.Router();
const {
  uploadMedia,
  uploadMultipleMedia,
  getMedia,
  getMediaItem,
  updateMedia,
  deleteMedia,
  searchMedia
} = require('../controllers/mediaController');
const { verifyToken, checkOwnership } = require('../middleware/auth');
const { uploadSingle, uploadMultiple } = require('../middleware/upload');
const { validateId } = require('../middleware/validation');
const Media = require('../models/Media');

// All media routes are protected
router.use(verifyToken);

router.post('/upload', uploadSingle('media', 'media'), uploadMedia);
router.post('/upload-multiple', uploadMultiple('media', 10, 'media'), uploadMultipleMedia);

router.get('/search', searchMedia);
router.get('/', getMedia);

router.route('/:id')
  .get(validateId, checkOwnership(Media), getMediaItem)
  .put(validateId, checkOwnership(Media), updateMedia)
  .delete(validateId, checkOwnership(Media), deleteMedia);

module.exports = router;