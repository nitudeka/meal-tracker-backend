const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const prisma = require('../utils/db');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const signIn = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken) {
            return res.status(400).json({ error: 'ID token is required' });
        }

        // Verify the Google ID token
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { email, name, sub: googleId } = payload;

        // Check if user exists in database
        let user = await prisma.user.findUnique({
            where: { email }
        });

        // If user doesn't exist, create a new user
        if (!user) {
            user = await prisma.user.create({
                data: {
                    email,
                    name,
                    googleId
                }
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user.id, 
                email: user.email 
            },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            }
        });

    } catch (error) {
        console.error('Authentication error:', error);
        
        if (error.message.includes('Invalid token')) {
            return res.status(401).json({ error: 'Invalid Google token' });
        }
        
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    signIn
}; 