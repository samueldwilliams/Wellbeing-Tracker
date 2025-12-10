const express = require('express');
const router = express.Router();
const { getDatabase } = require('../database');

// Get all entries
router.get('/', async (req, res) => {
    try {
        const db = await getDatabase();
        db.all('SELECT * FROM entries ORDER BY date DESC, time ASC', (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            // Parse JSON strings back to arrays
            const entries = rows.map(row => ({
                ...row,
                moods: JSON.parse(row.moods),
                values: JSON.parse(row.moodvalues)
            }));
            res.json(entries);
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get entries filtered by date range
router.get('/filtered', async (req, res) => {
    try {
        const { range } = req.query;
        const db = await getDatabase();
        
        let query = 'SELECT * FROM entries';
        let params = [];
        
        if (range && range !== 'all') {
            const days = parseInt(range);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);
            const cutoffDateStr = cutoffDate.toISOString().split('T')[0];
            query += ' WHERE date >= ?';
            params.push(cutoffDateStr);
        }
        
        query += ' ORDER BY date DESC, time ASC';
        
        db.all(query, params, (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            const entries = rows.map(row => ({
                ...row,
                moods: JSON.parse(row.moods),
                values: JSON.parse(row.moodvalues)
            }));
            res.json(entries);
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new entry
router.post('/', async (req, res) => {
    try {
        const { date, time, moods, values, averageValue, energyLevel, displayDate, notes } = req.body;
        
        if (!date || !time || !moods || !values || averageValue === undefined || energyLevel === undefined) {
            res.status(400).json({ error: 'Missing required fields' });
            return;
        }
        
        const db = await getDatabase();
        const timestamp = new Date().toISOString();
        
        db.run(
            `INSERT OR REPLACE INTO entries (date, time, moods, moodvalues, averageValue, energyLevel, timestamp, displayDate, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                date,
                time,
                JSON.stringify(moods),
                JSON.stringify(values),
                averageValue,
                energyLevel,
                timestamp,
                displayDate || new Date(date).toDateString(),
                notes || null
            ],
            function(err) {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                res.json({ id: this.lastID, ...req.body });
            }
        );
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete entry
router.delete('/:id', async (req, res) => {
    try {
        const db = await getDatabase();
        db.run('DELETE FROM entries WHERE id = ?', [req.params.id], function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Entry deleted', changes: this.changes });
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete last entry
router.delete('/last/entry', async (req, res) => {
    try {
        const db = await getDatabase();
        db.run('DELETE FROM entries WHERE id = (SELECT MAX(id) FROM entries)', function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'Last entry deleted', changes: this.changes });
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Clear all entries
router.delete('/all/clear', async (req, res) => {
    try {
        const db = await getDatabase();
        db.run('DELETE FROM entries', function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ message: 'All entries cleared', changes: this.changes });
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;


