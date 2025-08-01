const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../utils/db');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function extractJSONFromMarkdown(text) {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) {
      return match[1];
    }
    return text;
  }

const getIngredients = async (req, res) => {
    const { dish } = req.query;
    if (!dish) return res.status(400).json({ error: 'Dish name is required' });
  
    const prompt = `
  You are a professional chef. Please provide the list of ingredients for "${dish}", with quantity in grams.
  
  Return ONLY a JSON array like:
  [
    { "name": "Chicken", "quantity": "500g" },
    { "name": "Butter", "quantity": "100g" }
  ]
  Do not include any explanations. Only output valid JSON.
    `;
  
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text().trim();
  
      // Parse the JSON
      const ingredients = JSON.parse(extractJSONFromMarkdown(text));
      res.json({ ingredients });
    } catch (error) {
      console.error('Gemini API error (ingredients):', error.message);
      res.status(500).json({ error: 'Failed to get ingredients' });
    }

}

const getNutrients = async (req, res) => {
    const { ingredients } = req.body;
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({ error: 'Ingredients array is required' });
    }
  
    const prompt = `
  You are a professional nutritionist. Given the following ingredients and their quantities, calculate the **total nutritional value** of the entire dish.
  
  Ingredients:
  ${JSON.stringify(ingredients, null, 2)}
  
  Return ONLY this JSON format:
  {
    "calories": 1800,
    "protein": "130g",
    "fat": "90g",
    "carbohydrates": "25g",
    "fibre": "8g",
    "sugar": "10g"
  }
  No explanation. Only return valid JSON.
    `;
  
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text().trim();
  
      // Parse the JSON
      const summary = JSON.parse(extractJSONFromMarkdown(text));
      res.json(summary);
    } catch (error) {
      console.error('Gemini API error (nutrients):', error.message);
      res.status(500).json({ error: 'Failed to get nutrition data' });
    }
}

// Create a new meal entry
const createMealEntry = async (req, res) => {
    try {
        const { dish, ingredients, nutrients, date, mealType } = req.body;
        const userId = req.user.id;

        // Validate required fields
        if (!dish || !ingredients || !nutrients || !date || !mealType) {
            return res.status(400).json({ 
                error: 'Dish, ingredients, nutrients, date, and meal type are required' 
            });
        }

        // Validate nutrients object
        const requiredNutrients = ['calories', 'protein', 'fat', 'carbohydrates', 'fibre', 'sugar'];
        for (const nutrient of requiredNutrients) {
            if (nutrients[nutrient] === undefined || nutrients[nutrient] === null) {
                return res.status(400).json({ 
                    error: `Nutrient '${nutrient}' is required` 
                });
            }
        }

        // Validate ingredients array
        if (!Array.isArray(ingredients) || ingredients.length === 0) {
            return res.status(400).json({ 
                error: 'Ingredients must be a non-empty array' 
            });
        }

        for (const ingredient of ingredients) {
            if (!ingredient.name || ingredient.quantity === undefined || !ingredient.unit) {
                return res.status(400).json({ 
                    error: 'Each ingredient must have name, quantity, and unit' 
                });
            }
        }

        // Create the meal entry with ingredients
        const mealEntry = await prisma.mealEntry.create({
            data: {
                dish,
                date: new Date(date),
                mealType,
                calories: nutrients.calories,
                protein: nutrients.protein,
                fat: nutrients.fat,
                carbohydrates: nutrients.carbohydrates,
                fibre: nutrients.fibre,
                sugar: nutrients.sugar,
                userId,
                ingredients: {
                    create: ingredients.map(ingredient => ({
                        name: ingredient.name,
                        quantity: ingredient.quantity,
                        unit: ingredient.unit
                    }))
                }
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                ingredients: true
            }
        });

        res.status(201).json({
            success: true,
            data: mealEntry
        });

    } catch (error) {
        console.error('Create meal entry error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all meal entries for a user
const getMealEntries = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 10, startDate, endDate, mealType } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Build where clause
        const where = { userId };
        
        if (startDate && endDate) {
            where.date = {
                gte: new Date(startDate),
                lte: new Date(endDate)
            };
        }

        if (mealType) {
            where.mealType = mealType;
        }

        // Get meal entries with pagination
        const mealEntries = await prisma.mealEntry.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                ingredients: true
            },
            orderBy: {
                date: 'desc'
            },
            skip,
            take: parseInt(limit)
        });

        // Get total count for pagination
        const total = await prisma.mealEntry.count({ where });

        res.json({
            success: true,
            data: mealEntries,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Get meal entries error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get daily nutrition summary (total calories and protein for a specific date)
const getDailyNutrition = async (req, res) => {
    try {
        const { date } = req.query;
        const userId = req.user.id;

        if (!date) {
            return res.status(400).json({ 
                error: 'Date parameter is required (format: YYYY-MM-DD or ISO date string)' 
            });
        }

        // Parse the date and create date range for the entire day
        const targetDate = new Date(date);
        const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
        const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

        // Get all meal entries for the specified date
        const mealEntries = await prisma.mealEntry.findMany({
            where: {
                userId,
                date: {
                    gte: startOfDay,
                    lte: endOfDay
                }
            },
            select: {
                calories: true,
                protein: true
            }
        });

        // Calculate totals
        const totalCalories = mealEntries.reduce((sum, meal) => sum + meal.calories, 0);
        const totalProtein = mealEntries.reduce((sum, meal) => sum + meal.protein, 0);

        res.json({
            calories: totalCalories,
            protein: totalProtein
        });

    } catch (error) {
        console.error('Get daily nutrition error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get meal history for the last 3 days
const getMealHistory = async (req, res) => {
    try {
        const userId = req.user.id;

        // Calculate date range for last 3 days
        const today = new Date();
        const threeDaysAgo = new Date(today);
        threeDaysAgo.setDate(today.getDate() - 3);

        // Get all meal entries for the last 3 days
        const mealEntries = await prisma.mealEntry.findMany({
            where: {
                userId,
                date: {
                    gte: threeDaysAgo
                }
            },
            select: {
                id: true,
                dish: true,
                mealType: true,
                date: true
            },
            orderBy: {
                date: 'desc'
            }
        });

        // Group meals by date
        const mealsByDate = mealEntries.reduce((acc, meal) => {
            const dateKey = meal.date.toISOString();
            
            if (!acc[dateKey]) {
                acc[dateKey] = [];
            }
            
            acc[dateKey].push({
                dish: meal.dish,
                mealType: meal.mealType
            });
            
            return acc;
        }, {});

        // Convert to array format and sort by date (newest first)
        const history = Object.keys(mealsByDate)
            .sort((a, b) => new Date(b) - new Date(a))
            .map(date => ({
                date: date,
                meals: mealsByDate[date]
            }));

        res.json(history);

    } catch (error) {
        console.error('Get meal history error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get weekly nutrition data for the last 7 days
const getWeeklyNutrition = async (req, res) => {
    try {
        const userId = req.user.id;

        // Calculate date range for last 7 days
        const today = new Date();
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate() - 7);

        // Get all meal entries for the last 7 days
        const mealEntries = await prisma.mealEntry.findMany({
            where: {
                userId,
                date: {
                    gte: sevenDaysAgo
                }
            },
            select: {
                protein: true,
                carbohydrates: true,
                date: true
            }
        });

        // Group meals by date and calculate daily totals
        const dailyTotals = mealEntries.reduce((acc, meal) => {
            const dateKey = meal.date.toISOString().split('T')[0]; // YYYY-MM-DD format
            
            if (!acc[dateKey]) {
                acc[dateKey] = {
                    protein: 0,
                    carbs: 0
                };
            }
            
            acc[dateKey].protein += meal.protein;
            acc[dateKey].carbs += meal.carbohydrates;
            
            return acc;
        }, {});

        // Generate data for the last 7 days
        const weekData = [];
        const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            
            const dateKey = date.toISOString().split('T')[0];
            const dayOfWeek = date.getDay();
            const dayOfMonth = date.getDate();
            const month = monthNames[date.getMonth()];
            
            const dayData = dailyTotals[dateKey] || { protein: 0, carbs: 0 };
            
            weekData.push({
                day: dayNames[dayOfWeek],
                date: dayOfMonth.toString(),
                month: month,
                protein: Math.round(dayData.protein * 100) / 100,
                carbs: Math.round(dayData.carbs * 100) / 100,
                proteinGoal: 5,
                carbsGoal: 3
            });
        }

        res.json({
            data: weekData
        });

    } catch (error) {
        console.error('Get weekly nutrition error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getIngredients,
    getNutrients,
    createMealEntry,
    getMealEntries,
    getDailyNutrition,
    getMealHistory,
    getWeeklyNutrition
};