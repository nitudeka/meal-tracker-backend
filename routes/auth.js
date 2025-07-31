const express = require('express');
const { signIn, refreshToken } = require('../controllers/authController');

const router = express.Router();

// POST /signin - Google OAuth sign in
router.post('/login', signIn);

// POST /refresh - Refresh access token
router.post('/refresh', refreshToken);

module.exports = router; 