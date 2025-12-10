<script>
    import { onMount } from 'svelte';
    import { createEntry, getEntries, getMoodValues } from '../lib/api';
    import { calculateMoodAverage, getMoodValue, moodValues } from '../lib/utils';
    
    let moods = [];
    const times = ['morning', 'midday', 'evening'];
    
    let selectedDate = '';
    let selectedTime = null;
    let selectedMoods = [];
    let selectedEnergyLevel = 5;
    let notes = '';
    let allEntries = [];
    
    // Reactive variable for submit button state
    $: canSubmitValue = selectedDate && selectedTime && selectedMoods.length > 0;
    
    // Word count for notes
    function countWords(text) {
        if (!text || text.trim() === '') return 0;
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
    
    $: wordCount = countWords(notes);
    $: maxWords = 50;
    $: isNotesValid = wordCount <= maxWords;
    
    onMount(async () => {
        await loadMoods();
        loadEntries();
        initializeDatePicker();
    });
    
    async function loadMoods() {
        try {
            const moodValuesData = await getMoodValues();
            moods = Object.keys(moodValuesData).sort();
        } catch (error) {
            console.error('Failed to load moods:', error);
            // Fallback to default moods if API fails
            moods = Object.keys(moodValues).sort();
        }
    }
    
    function initializeDatePicker() {
        const today = new Date().toISOString().split('T')[0];
        selectedDate = today;
        updateTimeSlotsStatus();
    }
    
    async function loadEntries() {
        try {
            allEntries = await getEntries();
            updateTimeSlotsStatus();
        } catch (error) {
            console.error('Failed to load entries:', error);
        }
    }
    
    function updateTimeSlotsStatus() {
        // This will be handled by checking hasEntry in the template
    }
    
    function checkDuplicateEntry(date, time) {
        return allEntries.findIndex(entry => entry.date === date && entry.time === time);
    }
    
    function hasEntry(time) {
        if (!selectedDate) return false;
        return checkDuplicateEntry(selectedDate, time) !== -1;
    }
    
    function selectTime(time) {
        selectedTime = time;
    }
    
    function selectMood(mood) {
        if (selectedMoods.includes(mood)) {
            // Remove mood if already selected
            selectedMoods = selectedMoods.filter(m => m !== mood);
        } else {
            // Add mood if not selected (allows multiple)
            selectedMoods = [...selectedMoods, mood];
        }
    }
    
    function isMoodSelected(mood) {
        return selectedMoods.includes(mood);
    }
    
    function canSubmit() {
        return canSubmitValue;
    }
    
    async function submitMood() {
        if (!canSubmit()) {
            alert('Please select a date, time, and at least one mood before submitting.');
            return;
        }
        
        const existingIndex = checkDuplicateEntry(selectedDate, selectedTime);
        
        if (existingIndex !== -1) {
            const timeLabel = selectedTime.charAt(0).toUpperCase() + selectedTime.slice(1);
            const dateLabel = new Date(selectedDate).toDateString();
            
            if (!confirm(`An entry already exists for ${timeLabel} on ${dateLabel}. Replace it?`)) {
                return;
            }
        }
        
        const values = selectedMoods.map(mood => getMoodValue(mood));
        const averageValue = calculateMoodAverage(selectedMoods);
        const displayDate = new Date(selectedDate).toDateString();
        
        const entryData = {
            date: selectedDate,
            time: selectedTime,
            moods: selectedMoods,
            values: values,
            averageValue: averageValue,
            energyLevel: selectedEnergyLevel,
            displayDate: displayDate,
            notes: notes.trim()
        };
        
        try {
            await createEntry(entryData);
            
            // Reset form
            selectedTime = null;
            selectedMoods = [];
            selectedEnergyLevel = 5;
            notes = '';
            
            await loadEntries();
        } catch (error) {
            console.error('Failed to submit entry:', error);
            alert(`Failed to submit entry: ${error.message}`);
        }
    }
</script>

<div class="screen">
    <div class="date-selection">
        <h2>Select Date:</h2>
        <input 
            type="date" 
            bind:value={selectedDate}
            class="date-picker"
            max={new Date().toISOString().split('T')[0]}
            on:change={() => updateTimeSlotsStatus()}
        />
    </div>
    
    <div class="time-selection">
        <h2>Select Time of Day:</h2>
        <div class="time-buttons">
            {#each times as time}
                <button
                    class="time-btn"
                    class:active={selectedTime === time}
                    class:has-entry={hasEntry(time)}
                    on:click={() => selectTime(time)}
                >
                    {time.charAt(0).toUpperCase() + time.slice(1)}
                </button>
            {/each}
        </div>
    </div>
    
    <div class="mood-selection">
        <h2>Select Your Mood(s):</h2>
        <p class="selection-hint">You can select multiple moods</p>
        <div class="mood-bubbles">
            {#each moods as mood (mood)}
                {@const isSelected = selectedMoods.includes(mood)}
                <button
                    class="mood-bubble"
                    class:selected={isSelected}
                    on:click={() => selectMood(mood)}
                    type="button"
                >
                    <span class="mood-text">{mood.charAt(0).toUpperCase() + mood.slice(1)}</span>
                </button>
            {/each}
        </div>
    </div>
    
    <div class="energy-selection">
        <h2>Energy Level</h2>
        <div class="energy-slider-container">
            <input 
                type="range" 
                bind:value={selectedEnergyLevel}
                min="0" 
                max="10" 
                step="1"
                class="energy-slider"
            />
            <div class="energy-slider-labels">
                <span class="energy-label">0</span>
                <span class="energy-value">{selectedEnergyLevel}</span>
                <span class="energy-label">10</span>
            </div>
        </div>
    </div>
    
    <div class="notes-selection">
        <h2>Notes</h2>
        <div class="notes-container">
            <textarea
                bind:value={notes}
                placeholder="Add any notes about your day (optional, max 50 words)..."
                class="notes-textarea"
                class:invalid={!isNotesValid}
                rows="4"
            ></textarea>
            <div class="word-count">
                <span class:over-limit={!isNotesValid}>
                    {wordCount} / {maxWords} words
                </span>
            </div>
        </div>
    </div>
    
    <button 
        class="submit-btn" 
        class:disabled={!canSubmitValue}
        disabled={!canSubmitValue}
        on:click={submitMood}
        title={!canSubmitValue ? 'Please select a date, time, and at least one mood' : 'Submit your mood entry'}
    >
        Submit
    </button>
    
    {#if !canSubmitValue}
        <p class="submit-hint">
            {#if !selectedDate}Select a date. {/if}
            {#if !selectedTime}Select a time. {/if}
            {#if selectedMoods.length === 0}Select at least one mood.{/if}
        </p>
    {/if}
</div>

<style>
    .screen {
        background: transparent;
        border-radius: 20px;
        padding: 40px;
        min-height: 500px;
    }

    h1 {
        text-align: center;
        color: #e2e8f0;
        margin-bottom: 30px;
        font-size: 2.5em;
    }

    .date-selection, .time-selection, .mood-selection {
        margin-bottom: 30px;
    }

    h2 {
        text-align: center;
        color: #cbd5e0;
        margin-bottom: 20px;
        font-size: 1.5em;
    }

    .date-picker {
        display: block;
        margin: 0 auto;
        padding: 12px 20px;
        border: 2px solid rgba(61, 155, 133, 0.3);
        border-radius: 10px;
        font-size: 16px;
        color: #e2e8f0;
        background: rgba(42, 61, 82, 0.6);
        cursor: pointer;
        transition: all 0.3s ease;
        max-width: 200px;
    }

    .date-picker:focus {
        outline: none;
        border-color: #3d9b85;
        box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
    }

    .time-buttons {
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-bottom: 30px;
    }

    .time-btn {
        background: rgba(42, 61, 82, 0.6);
        border: 2px solid rgba(61, 155, 133, 0.3);
        padding: 10px 20px;
        border-radius: 25px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s ease;
        color: #cbd5e0;
    }

    .time-btn:hover {
        background: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }

    .time-btn.active {
        background: linear-gradient(135deg, #3d9b85 0%, #2d7a6a 100%);
        color: white;
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(61, 155, 133, 0.4);
        border-color: transparent;
    }

    .time-btn.has-entry {
        background: rgba(61, 155, 133, 0.15);
        position: relative;
    }

    .time-btn.has-entry::after {
        content: '✓';
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 12px;
        color: #3d9b85;
        font-weight: bold;
    }

    .mood-bubbles {
        display: flex;
        justify-content: center;
        gap: 15px;
        flex-wrap: wrap;
    }

    .mood-bubble {
        border: 2px solid rgba(61, 155, 133, 0.3);
        padding: 12px 24px;
        border-radius: 25px;
        cursor: pointer;
        font-size: 16px;
        font-weight: 500;
        transition: all 0.3s ease;
        color: #cbd5e0;
        background: rgba(42, 61, 82, 0.6);
        position: relative;
        z-index: 1;
    }

    .mood-bubble:hover:not(.selected) {
        transform: translateY(-1px);
        background: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }

    .mood-bubble.selected {
        color: white;
        background: linear-gradient(135deg, #3d9b85 0%, #2d7a6a 100%);
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(61, 155, 133, 0.4);
        border-color: transparent;
    }

    .mood-bubble.selected:hover {
        transform: translateY(-2px);
        opacity: 0.9;
    }

    .selection-hint {
        text-align: center;
        color: #a0aec0;
        font-size: 14px;
        margin-bottom: 15px;
        font-style: italic;
    }

    .energy-selection {
        margin-bottom: 30px;
    }

    .energy-slider-container {
        max-width: 500px;
        margin: 0 auto;
        padding: 20px;
    }

    .energy-slider {
        width: 100%;
        height: 8px;
        border-radius: 5px;
        background: rgba(42, 61, 82, 0.6);
        outline: none;
        -webkit-appearance: none;
        appearance: none;
        margin-bottom: 15px;
    }

    .energy-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #3d9b85;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(61, 155, 133, 0.4);
    }

    .energy-slider::-moz-range-thumb {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #3d9b85;
        cursor: pointer;
        border: none;
        box-shadow: 0 2px 8px rgba(61, 155, 133, 0.4);
    }

    .energy-slider-labels {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 14px;
        color: #a0aec0;
    }

    .energy-value {
        font-size: 24px;
        font-weight: 600;
        color: #3d9b85;
        min-width: 30px;
        text-align: center;
    }

    .submit-btn {
        display: block;
        margin: 30px auto;
        background: linear-gradient(135deg, #3d9b85 0%, #2d7a6a 100%);
        color: white;
        border: none;
        padding: 15px 40px;
        border-radius: 25px;
        font-size: 18px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(61, 155, 133, 0.4);
    }

    .submit-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(61, 155, 133, 0.5);
    }

    .submit-btn:disabled,
    .submit-btn.disabled {
        background: rgba(42, 61, 82, 0.6);
        cursor: not-allowed;
        opacity: 0.6;
        box-shadow: none;
    }

    .submit-hint {
        text-align: center;
        color: #fc8181;
        font-size: 14px;
        margin-top: 10px;
        font-style: italic;
    }

    .notes-selection {
        margin-bottom: 30px;
    }

    .notes-container {
        max-width: 600px;
        margin: 0 auto;
    }

    .notes-textarea {
        width: 100%;
        padding: 12px 16px;
        border: 2px solid rgba(61, 155, 133, 0.3);
        border-radius: 10px;
        font-size: 16px;
        font-family: inherit;
        color: #e2e8f0;
        background: rgba(42, 61, 82, 0.6);
        resize: vertical;
        transition: all 0.3s ease;
        box-sizing: border-box;
    }

    .notes-textarea::placeholder {
        color: #a0aec0;
    }

    .notes-textarea:focus {
        outline: none;
        border-color: #3d9b85;
        box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
    }

    .notes-textarea.invalid {
        border-color: #fc8181;
    }

    .notes-textarea.invalid:focus {
        border-color: #fc8181;
        box-shadow: 0 0 0 3px rgba(252, 129, 129, 0.2);
    }

    .word-count {
        text-align: right;
        margin-top: 8px;
        font-size: 14px;
        color: #a0aec0;
    }

    .word-count .over-limit {
        color: #fc8181;
        font-weight: 600;
    }

    @media (max-width: 375px) {
        .screen {
            padding: 10px;
            border-radius: 0;
            margin: 0;
            box-shadow: none;
            background: #1a2a3a;
            color: #e2e8f0;
        }
        
        h1 {
            font-size: 1.8em;
            margin-bottom: 15px;
            color: #e2e8f0;
        }
        
        h2 {
            font-size: 1.2em;
            margin-bottom: 12px;
            color: #cbd5e0;
        }
        
        .date-selection, .time-selection, .mood-selection, .energy-selection, .notes-selection {
            margin-bottom: 15px;
        }
        
        .mood-bubbles {
            gap: 8px;
        }
        
        .mood-bubble {
            padding: 8px 14px;
            font-size: 13px;
        }
        
        .energy-slider-container {
            padding: 10px;
        }
        
        .submit-btn {
            padding: 12px 30px;
            font-size: 16px;
            margin: 20px auto;
        }
        
        .notes-container {
            max-width: 100%;
        }
    }
</style>


