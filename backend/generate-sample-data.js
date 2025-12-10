const { getDatabase } = require('./database');

const moodValues = {
    happy: 10, neutral: 5, sad: 0, excited: 8, frustrated: 2,
    anxious: 3, angry: 1, content: 6, proud: 9, lonely: 1,
    irritated: 4, goofy: 7, melancholy: 0
};

const allMoods = Object.keys(moodValues);
const times = ['morning', 'midday', 'evening'];

function getMoodValue(mood) {
    return moodValues[mood] ?? 5;
}

function calculateMoodAverage(moods) {
    if (!moods || moods.length === 0) return 0;
    const values = moods.map(mood => getMoodValue(mood));
    const sum = values.reduce((acc, val) => acc + val, 0);
    return sum / values.length;
}

function getRandomMoods() {
    // Select 1-3 random moods
    const numMoods = Math.floor(Math.random() * 3) + 1;
    const shuffled = [...allMoods].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, numMoods);
}

function getRandomEnergy() {
    // Energy levels 0-10, weighted towards middle values
    const base = Math.random() * 10;
    const adjusted = Math.max(0, Math.min(10, base + (Math.random() - 0.5) * 2));
    return Math.round(adjusted);
}

async function generateSampleData() {
    const db = await getDatabase();
    const today = new Date();
    const oneYearAgo = new Date(today);
    oneYearAgo.setFullYear(today.getFullYear() - 1);
    
    let entriesCreated = 0;
    const totalDays = Math.floor((today - oneYearAgo) / (1000 * 60 * 60 * 24));
    
    console.log(`Generating sample data for ${totalDays} days...`);
    
    for (let i = 0; i < totalDays; i++) {
        const currentDate = new Date(oneYearAgo);
        currentDate.setDate(oneYearAgo.getDate() + i);
        const dateStr = currentDate.toISOString().split('T')[0];
        const displayDate = currentDate.toDateString();
        
        // Not every day has all 3 time slots - make it realistic
        // 70% chance of morning, 80% chance of midday, 60% chance of evening
        const timeSlots = [];
        if (Math.random() < 0.7) timeSlots.push('morning');
        if (Math.random() < 0.8) timeSlots.push('midday');
        if (Math.random() < 0.6) timeSlots.push('evening');
        
        // If no time slots, add at least one
        if (timeSlots.length === 0) {
            timeSlots.push(times[Math.floor(Math.random() * times.length)]);
        }
        
        for (const time of timeSlots) {
            const moods = getRandomMoods();
            const values = moods.map(mood => getMoodValue(mood));
            const averageValue = calculateMoodAverage(moods);
            const energyLevel = getRandomEnergy();
            
            db.run(
                `INSERT OR REPLACE INTO entries (date, time, moods, moodvalues, averageValue, energyLevel, timestamp, displayDate)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    dateStr,
                    time,
                    JSON.stringify(moods),
                    JSON.stringify(values),
                    averageValue,
                    energyLevel,
                    new Date().toISOString(),
                    displayDate
                ],
                function(err) {
                    if (err) {
                        console.error(`Error creating entry for ${dateStr} ${time}:`, err);
                    } else {
                        entriesCreated++;
                        if (entriesCreated % 50 === 0) {
                            console.log(`Created ${entriesCreated} entries...`);
                        }
                    }
                }
            );
        }
    }
    
    // Wait a bit for all inserts to complete
    setTimeout(() => {
        console.log(`\nSample data generation complete! Created approximately ${entriesCreated} entries.`);
        console.log('You can now view the data in your Wellbeing Tracker app.');
        process.exit(0);
    }, 2000);
}

// Run the generator
generateSampleData().catch(err => {
    console.error('Error generating sample data:', err);
    process.exit(1);
});

