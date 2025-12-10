const API_BASE = '/api/entries';

export async function getEntries() {
    const response = await fetch(API_BASE);
    if (!response.ok) throw new Error('Failed to fetch entries');
    return response.json();
}

export async function getFilteredEntries(range = 'all') {
    const response = await fetch(`${API_BASE}/filtered?range=${range}`);
    if (!response.ok) throw new Error('Failed to fetch filtered entries');
    return response.json();
}

export async function createEntry(entry) {
    const response = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errorData.error || `Failed to create entry: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

export async function deleteEntry(id) {
    const response = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete entry');
    return response.json();
}

export async function deleteLastEntry() {
    const response = await fetch(`${API_BASE}/last/entry`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete last entry');
    return response.json();
}

export async function clearAllEntries() {
    const response = await fetch(`${API_BASE}/all/clear`, {
        method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to clear entries');
    return response.json();
}

const MOODS_API_BASE = '/api/moods';

export async function getMoodValues() {
    const response = await fetch(MOODS_API_BASE);
    if (!response.ok) throw new Error('Failed to fetch mood values');
    return response.json();
}

export async function createMood(mood, value) {
    const response = await fetch(MOODS_API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood, value })
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errorData.error || `Failed to create mood: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

export async function updateMoodValue(mood, value) {
    const response = await fetch(`${MOODS_API_BASE}/${mood}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value })
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errorData.error || `Failed to update mood value: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

export async function deleteMood(mood) {
    const response = await fetch(`${MOODS_API_BASE}/${mood}`, {
        method: 'DELETE'
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errorData.error || `Failed to delete mood: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

