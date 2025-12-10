const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database');

// Get all mood values
router.get('/', async (req, res) => {
    try {
        const db = await getDatabase();
        db.all('SELECT * FROM mood_values ORDER BY mood', (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            // Convert array of rows to object
            const moodValues = {};
            rows.forEach(row => {
                moodValues[row.mood] = row.value;
            });
            res.json(moodValues);
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new mood
router.post('/', async (req, res) => {
    try {
        const { mood, value } = req.body;
        
        if (!mood || typeof mood !== 'string') {
            res.status(400).json({ error: 'Mood name is required' });
            return;
        }
        
        // Validate mood name: lowercase, alphanumeric and spaces only, max 3 words
        const moodLower = mood.toLowerCase().trim();
        const words = moodLower.split(/\s+/).filter(w => w.length > 0);
        
        if (words.length === 0 || words.length > 3) {
            res.status(400).json({ error: 'Mood name must be 1-3 words' });
            return;
        }
        
        if (!/^[a-z0-9\s]+$/.test(moodLower)) {
            res.status(400).json({ error: 'Mood name can only contain letters, numbers, and spaces' });
            return;
        }
        
        if (value === undefined || value < 0 || value > 10 || !Number.isInteger(value)) {
            res.status(400).json({ error: 'Value must be an integer between 0 and 10' });
            return;
        }
        
        const db = await getDatabase();
        // Check if mood already exists
        db.get('SELECT * FROM mood_values WHERE mood = ?', [moodLower], (err, row) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (row) {
                res.status(400).json({ error: 'Mood already exists' });
                return;
            }
            
            // Insert new mood
            db.run(
                'INSERT INTO mood_values (mood, value) VALUES (?, ?)',
                [moodLower, value],
                function(insertErr) {
                    if (insertErr) {
                        res.status(500).json({ error: insertErr.message });
                        return;
                    }
                    res.json({ mood: moodLower, value, message: 'Mood created' });
                }
            );
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update mood value
router.put('/:mood', async (req, res) => {
    try {
        const { mood } = req.params;
        const { value } = req.body;
        
        if (value === undefined || value < 0 || value > 10 || !Number.isInteger(value)) {
            res.status(400).json({ error: 'Value must be an integer between 0 and 10' });
            return;
        }
        
        const db = await getDatabase();
        db.run(
            'INSERT OR REPLACE INTO mood_values (mood, value) VALUES (?, ?)',
            [mood, value],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                res.json({ mood, value, message: 'Mood value updated' });
            }
        );
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete mood
router.delete('/:mood', async (req, res) => {
    try {
        const { mood } = req.params;
        const db = await getDatabase();
        
        db.run('DELETE FROM mood_values WHERE mood = ?', [mood], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (this.changes === 0) {
                res.status(404).json({ error: 'Mood not found' });
                return;
            }
            
            res.json({ mood, message: 'Mood deleted' });
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;

