const express = require('express');
const { authenticateToken } = require('../utils/auth');
const {
    getIngredients,
    getNutrients
} = require('../controllers/mealController');

const router = express.Router();

// Apply authentication middleware to all meal routes
router.use(authenticateToken);

// GET /meal/ingredients - Get ingredients for a dish
router.get('/ingredients', getIngredients);

// POST /meal/nutrients - Get nutrients for a dish
router.post('/nutrients', getNutrients);

module.exports = router;