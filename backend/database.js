const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'wellbeing.db');

function initDatabase() {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                reject(err);
                return;
            }
            console.log('Connected to SQLite database');
        });

        db.serialize(() => {
            // Create entries table
            db.run(`CREATE TABLE IF NOT EXISTS entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                time TEXT NOT NULL CHECK(time IN ('morning', 'midday', 'evening')),
                moods TEXT NOT NULL,
                moodvalues TEXT NOT NULL,
                averageValue REAL NOT NULL,
                energyLevel INTEGER NOT NULL,
                timestamp TEXT NOT NULL,
                displayDate TEXT NOT NULL,
                notes TEXT,
                UNIQUE(date, time)
            )`, (err) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                // Add notes column if it doesn't exist (for existing databases)
                db.run(`ALTER TABLE entries ADD COLUMN notes TEXT`, (alterErr) => {
                    // Ignore error if column already exists
                    if (alterErr && !alterErr.message.includes('duplicate column')) {
                        console.warn('Note: Could not add notes column (may already exist):', alterErr.message);
                    }
                    
                    // Create mood_values table
                    db.run(`CREATE TABLE IF NOT EXISTS mood_values (
                        mood TEXT PRIMARY KEY,
                        value INTEGER NOT NULL CHECK(value >= 0 AND value <= 10)
                    )`, (moodErr) => {
                        if (moodErr) {
                            console.warn('Note: Could not create mood_values table:', moodErr.message);
                        } else {
                            // Initialize default mood values if table is empty
                            const defaultMoodValues = {
                                happy: 10, neutral: 5, sad: 0, excited: 8, frustrated: 2,
                                anxious: 3, angry: 1, content: 6, proud: 9, lonely: 1,
                                irritated: 4, goofy: 7, melancholy: 0
                            };
                            
                            db.get('SELECT COUNT(*) as count FROM mood_values', (countErr, row) => {
                                if (!countErr && row.count === 0) {
                                    const stmt = db.prepare('INSERT OR IGNORE INTO mood_values (mood, value) VALUES (?, ?)');
                                    Object.entries(defaultMoodValues).forEach(([mood, value]) => {
                                        stmt.run(mood, value);
                                    });
                                    stmt.finalize();
                                }
                            });
                        }
                        resolve(db);
                    });
                });
            });
        });
    });
}

function getDatabase() {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                reject(err);
                return;
            }
            resolve(db);
        });
    });
}

module.exports = { initDatabase, getDatabase };


