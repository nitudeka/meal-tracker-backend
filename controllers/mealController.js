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
        console.log(text);
  
      // Parse the JSON
      const ingredients = JSON.parse(extractJSONFromMarkdown(text));
      res.json({ ingredients });
    } catch (error) {
      console.error('Gemini API error (ingredients):', error.message);
      res.status(500).json({ error: 'Failed to get ingredients' });
    }

}

module.exports = {
    getIngredients
}