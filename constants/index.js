require('dotenv').config();

const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const JWT_SECRET = process.env.JWT_SECRET;

module.exports = {
    PORT,
    GOOGLE_CLIENT_ID,
    JWT_SECRET
}