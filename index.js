const express = require('express');
const cors = require('cors');
const { PORT } = require('./constants');
const authRoutes = require('./routes/auth');
const moodRoutes = require('./routes/mood');
const mealRoutes = require('./routes/meal');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Routes
app.use('/auth', authRoutes);
app.use('/mood', moodRoutes);
app.use('/meal', mealRoutes);

app.get('/', (req, res) => {
    res.send('Hello World');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
