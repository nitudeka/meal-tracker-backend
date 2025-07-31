const express = require('express');
const { signIn } = require('../controllers/authController');

const router = express.Router();

// POST /signin - Google OAuth sign in
router.post('/signin', signIn);

module.exports = router; 