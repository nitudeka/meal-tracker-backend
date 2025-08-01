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

module.exports = {
    getIngredients,
    getNutrients,
    createMealEntry,
    getMealEntries
}