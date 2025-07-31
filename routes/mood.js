const express = require('express');
const { authenticateToken } = require('../utils/auth');
const {
    createMoodEntry,
    getMoodEntries,
} = require('../controllers/moodController');

const router = express.Router();

// Apply authentication middleware to all mood routes
router.use(authenticateToken);

// POST /mood - Create a new mood entry
router.post('/', createMoodEntry);

// GET /mood - Get all mood entries for the authenticated user
router.get('/', getMoodEntries);

module.exports = router;