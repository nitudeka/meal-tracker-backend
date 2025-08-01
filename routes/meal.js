const express = require('express');
const { authenticateToken } = require('../utils/auth');
const {
    getIngredients,
    getNutrients,
    createMealEntry,
    getMealEntries,
    getDailyNutrition,
    getMealHistory,
    getWeeklyNutrition
} = require('../controllers/mealController');

const router = express.Router();

// Apply authentication middleware to all meal routes
router.use(authenticateToken);

// GET /meal/ingredients - Get ingredients for a dish
router.get('/ingredients', getIngredients);

// POST /meal/nutrients - Get nutrients for a dish
router.post('/nutrients', getNutrients);

// GET /meal/daily-nutrition - Get daily nutrition summary
router.get('/daily-nutrition', getDailyNutrition);

// GET /meal/history - Get meal history for last 3 days
router.get('/history', getMealHistory);

// GET /meal/weekly-nutrition - Get weekly nutrition data
router.get('/weekly-nutrition', getWeeklyNutrition);

// POST /meal - Create a new meal entry
router.post('/', createMealEntry);

// GET /meal - Get all meal entries for the authenticated user
router.get('/', getMealEntries);

module.exports = router;