const express = require('express');
const { authenticateToken } = require('../utils/auth');
const {
    getIngredients,
} = require('../controllers/mealController');

const router = express.Router();

// Apply authentication middleware to all meal routes
router.use(authenticateToken);

// GET /meal/ingredients - Get ingredients for a dish
router.get('/ingredients', getIngredients);

module.exports = router;