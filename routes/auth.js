const express = require('express');
const { signIn, refreshToken, getProfile } = require('../controllers/authController');
const { authenticateToken } = require('../utils/auth');

const router = express.Router();

// POST /signin - Google OAuth sign in
router.post('/login', signIn);

// POST /refresh - Refresh access token
router.post('/refresh', refreshToken);

// GET /profile - Get user profile (requires authentication)
router.get('/profile', authenticateToken, getProfile);

module.exports = router; 