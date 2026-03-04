const express = require('express');
const passport = require('passport');
const router = express.Router();
const {
  googleCallback,
  getMe,
  updateProfile,
  logout,
  deleteAccount
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const { validateAuth } = require('../middleware/validation');

// Google OAuth routes
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  googleCallback
);

// Protected routes
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, validateAuth, updateProfile);
router.post('/logout', verifyToken, logout);
router.delete('/account', verifyToken, deleteAccount);

module.exports = router;