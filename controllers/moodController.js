const prisma = require('../utils/db');

// Create a new mood entry
const createMoodEntry = async (req, res) => {
    try {
        const { date, entryType, mood } = req.body;
        const userId = req.user.id;

        // Validate required fields
        if (!date || !entryType || !mood) {
            return res.status(400).json({ 
                error: 'Date, entry type, and mood are required' 
            });
        }

        // Check if a mood entry already exists for this user, date, and entry type
        const entryDate = new Date(date);
        const startOfDay = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
        const endOfDay = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate(), 23, 59, 59, 999);

        const existingEntry = await prisma.moodEntry.findFirst({
            where: {
                userId,
                date: {
                    gte: startOfDay,
                    lte: endOfDay
                },
                entryType
            }
        });

        if (existingEntry) {
            return res.status(409).json({ 
                error: 'A mood entry already exists for this date and entry type.',
                existingEntryId: existingEntry.id
            });
        }

        // Create the mood entry
        const moodEntry = await prisma.moodEntry.create({
            data: {
                date: new Date(date),
                entryType,
                mood,
                userId
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        res.status(201).json({
            success: true,
            data: moodEntry
        });

    } catch (error) {
        console.error('Create mood entry error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all mood entries for a user
const getMoodEntries = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 10, startDate, endDate } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Build where clause
        const where = { userId };
        
        if (startDate && endDate) {
            where.date = {
                gte: new Date(startDate),
                lte: new Date(endDate)
            };
        }

        // Get mood entries with pagination
        const moodEntries = await prisma.moodEntry.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: {
                date: 'desc'
            },
            skip,
            take: parseInt(limit)
        });

        // Get total count for pagination
        const total = await prisma.moodEntry.count({ where });

        res.json({
            success: true,
            data: moodEntries,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('Get mood entries error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    createMoodEntry,
    getMoodEntries,
}; 