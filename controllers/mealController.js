const { GoogleGenerativeAI } = require('@google/generative-ai');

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

module.exports = {
    getIngredients,
    getNutrients
}