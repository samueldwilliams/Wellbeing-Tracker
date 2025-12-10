export const timeOrder = { morning: 0, midday: 1, evening: 2 };

// Default mood values (fallback if API fails)
const defaultMoodValues = {
    happy: 10, neutral: 5, sad: 0, excited: 8, frustrated: 2,
    anxious: 3, angry: 1, content: 6, proud: 9, lonely: 1,
    irritated: 4, goofy: 7, melancholy: 0
};

// Mutable mood values cache (loaded from API)
export let moodValues = { ...defaultMoodValues };

// Track if mood values have been loaded from API
let moodValuesLoaded = false;

const _colorCache = new Map();

export function getMoodValue(mood) {
    return moodValues[mood] ?? 5;
}

// Load mood values from API
export async function loadMoodValues() {
    try {
        const { getMoodValues } = await import('./api');
        const apiMoodValues = await getMoodValues();
        // Merge with defaults to ensure all moods are present
        moodValues = { ...defaultMoodValues, ...apiMoodValues };
        moodValuesLoaded = true;
        return moodValues;
    } catch (error) {
        console.warn('Failed to load mood values from API, using defaults:', error);
        moodValues = { ...defaultMoodValues };
        moodValuesLoaded = false;
        return moodValues;
    }
}

// Update mood value in cache (called from Settings page)
export function updateMoodValueInCache(mood, value) {
    moodValues[mood] = value;
}

// Remove mood from cache (called from Settings page)
export function removeMoodFromCache(mood) {
    delete moodValues[mood];
}

// Check if mood values have been loaded
export function areMoodValuesLoaded() {
    return moodValuesLoaded;
}

export function calculateMoodAverage(moods) {
    if (!moods || moods.length === 0) return 0;
    const values = moods.map(mood => getMoodValue(mood));
    const sum = values.reduce((acc, val) => acc + val, 0);
    return sum / values.length;
}

export function getColorFromValue(value) {
    if (_colorCache.has(value)) return _colorCache.get(value);
    
    const v = Math.max(0, Math.min(10, value));
    const normalizedValue = v / 10;
    const lerp = (a, b, t) => Math.round(a + (b - a) * t);
    
    const blue = { r: 66, g: 146, b: 185 };     // #4292b9
    const green = { r: 143, g: 215, b: 159 };   // #8fd79f
    const yellow = { r: 255, g: 245, b: 78 };   // #fff54e
    
    let r, g, b;
    if (normalizedValue < 0.5) {
        const t = normalizedValue * 2;
        r = lerp(blue.r, green.r, t);
        g = lerp(blue.g, green.g, t);
        b = lerp(blue.b, green.b, t);
    } else {
        const t = (normalizedValue - 0.5) * 2;
        r = lerp(green.r, yellow.r, t);
        g = lerp(green.g, yellow.g, t);
        b = lerp(green.b, yellow.b, t);
    }
    
    const color = `rgb(${r}, ${g}, ${b})`;
    _colorCache.set(value, color);
    return color;
}

export function sortEntries(entries) {
    return [...entries].sort((a, b) => {
        const dateCompare = new Date(a.date) - new Date(b.date);
        if (dateCompare !== 0) return dateCompare;
        const timeA = timeOrder[a.time] ?? 999;
        const timeB = timeOrder[b.time] ?? 999;
        return timeA - timeB;
    });
}

export function getMoodText(entry) {
    return entry.moods.map(mood => mood.charAt(0).toUpperCase() + mood.slice(1)).join(', ');
}


