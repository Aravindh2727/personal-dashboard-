const express = require('express');
const router = express.Router();
const {
  createEvent,
  getEvents,
  getEventsByDate,
  getEventsByMonth,
  getEvent,
  updateEvent,
  deleteEvent,
  getUpcomingEvents
} = require('../controllers/eventController');
const { verifyToken, checkOwnership } = require('../middleware/auth');
const { validateEvent, validateId, validatePagination } = require('../middleware/validation');
const Event = require('../models/Event');

// All event routes are protected
router.use(verifyToken);

router.route('/')
  .post(validateEvent, createEvent)
  .get(validatePagination, getEvents);

router.get('/upcoming', getUpcomingEvents);
router.get('/date/:date', getEventsByDate);
router.get('/month/:year/:month', getEventsByMonth);

router.route('/:id')
  .get(validateId, checkOwnership(Event), getEvent)
  .put(validateId, validateEvent, checkOwnership(Event), updateEvent)
  .delete(validateId, checkOwnership(Event), deleteEvent);

module.exports = router;