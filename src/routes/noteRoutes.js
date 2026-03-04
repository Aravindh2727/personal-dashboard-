const express = require('express');
const router = express.Router();
const {
  createNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
  togglePin,
  getNotesByType
} = require('../controllers/noteController');
const { verifyToken, checkOwnership } = require('../middleware/auth');
const { validateNote, validateId, validatePagination } = require('../middleware/validation');
const Note = require('../models/Note');

// All note routes are protected
router.use(verifyToken);

router.route('/')
  .post(validateNote, createNote)
  .get(validatePagination, getNotes);

router.get('/types/:type', getNotesByType);
router.patch('/:id/pin', validateId, checkOwnership(Note), togglePin);

router.route('/:id')
  .get(validateId, checkOwnership(Note), getNote)
  .put(validateId, validateNote, checkOwnership(Note), updateNote)
  .delete(validateId, checkOwnership(Note), deleteNote);

module.exports = router;