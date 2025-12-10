<script>
    import { onMount } from 'svelte';
    import { deleteLastEntry, clearAllEntries, getMoodValues, updateMoodValue, createMood, deleteMood } from '../lib/api';
    import { loadMoodValues, updateMoodValueInCache, removeMoodFromCache } from '../lib/utils';
    
    let showConfirmDeleteLast = false;
    let showConfirmDeleteAll = false;
    let isDeleting = false;
    let message = '';
    let messageType = ''; // 'success' or 'error'
    
    let moodValues = {};
    let isLoadingMoods = false;
    let moodUpdateMessage = '';
    
    let newMoodName = '';
    let newMoodValue = 5;
    let isAddingMood = false;
    
    let showConfirmDeleteMood = false;
    let moodToDelete = null;
    
    onMount(async () => {
        await loadMoodValuesFromAPI();
    });
    
    async function loadMoodValuesFromAPI() {
        try {
            isLoadingMoods = true;
            moodValues = await getMoodValues();
        } catch (error) {
            moodUpdateMessage = 'Failed to load mood values: ' + error.message;
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 5000);
        } finally {
            isLoadingMoods = false;
        }
    }
    
    async function handleMoodValueChange(mood, newValue) {
        try {
            await updateMoodValue(mood, parseInt(newValue));
            const newValueInt = parseInt(newValue);
            moodValues[mood] = newValueInt;
            // Update the cached mood values in utils.js so new entries use the updated value
            updateMoodValueInCache(mood, newValueInt);
            moodUpdateMessage = 'Mood value updated';
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 2000);
        } catch (error) {
            moodUpdateMessage = 'Failed to update mood value: ' + error.message;
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 5000);
        }
    }
    
    function countWords(text) {
        if (!text || text.trim() === '') return 0;
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
    
    $: newMoodWordCount = countWords(newMoodName);
    $: isNewMoodValid = newMoodName.trim().length > 0 && newMoodWordCount <= 3 && newMoodWordCount > 0;
    
    async function handleAddMood() {
        if (!isNewMoodValid) return;
        
        try {
            isAddingMood = true;
            const moodNameLower = newMoodName.toLowerCase().trim();
            await createMood(moodNameLower, newMoodValue);
            // Reload mood values to include the new mood
            await loadMoodValuesFromAPI();
            // Reload cached mood values
            await loadMoodValues();
            // Update cache with new mood
            updateMoodValueInCache(moodNameLower, newMoodValue);
            
            moodUpdateMessage = 'Mood added successfully';
            newMoodName = '';
            newMoodValue = 5;
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 2000);
        } catch (error) {
            moodUpdateMessage = 'Failed to add mood: ' + error.message;
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 5000);
        } finally {
            isAddingMood = false;
        }
    }
    
    function handleDeleteMood(mood) {
        moodToDelete = mood;
        showConfirmDeleteMood = true;
    }
    
    function cancelDeleteMood() {
        showConfirmDeleteMood = false;
        moodToDelete = null;
    }
    
    async function confirmDeleteMood() {
        if (!moodToDelete) return;
        
        try {
            await deleteMood(moodToDelete);
            // Remove from local state
            delete moodValues[moodToDelete];
            // Remove from cache
            removeMoodFromCache(moodToDelete);
            // Reload mood values to ensure sync
            await loadMoodValuesFromAPI();
            await loadMoodValues();
            
            moodUpdateMessage = 'Mood deleted successfully';
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 2000);
        } catch (error) {
            moodUpdateMessage = 'Failed to delete mood: ' + error.message;
            setTimeout(() => {
                moodUpdateMessage = '';
            }, 5000);
        } finally {
            showConfirmDeleteMood = false;
            moodToDelete = null;
        }
    }
    
    async function handleDeleteLast() {
        showConfirmDeleteLast = true;
    }
    
    async function confirmDeleteLast() {
        isDeleting = true;
        showConfirmDeleteLast = false;
        try {
            await deleteLastEntry();
            message = 'Last entry deleted successfully';
            messageType = 'success';
            setTimeout(() => {
                message = '';
            }, 3000);
        } catch (error) {
            message = 'Failed to delete last entry: ' + error.message;
            messageType = 'error';
            setTimeout(() => {
                message = '';
            }, 5000);
        } finally {
            isDeleting = false;
        }
    }
    
    function cancelDeleteLast() {
        showConfirmDeleteLast = false;
    }
    
    async function handleDeleteAll() {
        showConfirmDeleteAll = true;
    }
    
    async function confirmDeleteAll() {
        isDeleting = true;
        showConfirmDeleteAll = false;
        try {
            await clearAllEntries();
            message = 'All entries deleted successfully';
            messageType = 'success';
            setTimeout(() => {
                message = '';
            }, 3000);
        } catch (error) {
            message = 'Failed to delete all entries: ' + error.message;
            messageType = 'error';
            setTimeout(() => {
                message = '';
            }, 5000);
        } finally {
            isDeleting = false;
        }
    }
    
    function cancelDeleteAll() {
        showConfirmDeleteAll = false;
    }
</script>

<div class="screen">
    <div class="settings-section">
        <h2>Data Management</h2>
        
        <div class="setting-item">
            <span class="setting-text">Delete Last Entry</span>
            <button 
                class="delete-btn"
                on:click={handleDeleteLast}
                disabled={isDeleting}
            >
                Delete
            </button>
        </div>
        
        <div class="setting-item">
            <span class="setting-text">Delete All</span>
            <button 
                class="delete-btn"
                on:click={handleDeleteAll}
                disabled={isDeleting}
            >
                Delete
            </button>
        </div>
        
        {#if message}
            <div class="message" class:success={messageType === 'success'} class:error={messageType === 'error'}>
                {message}
            </div>
        {/if}
    </div>
    
    <div class="settings-section">
        <h2>Mood Management</h2>
        
        {#if isLoadingMoods}
            <p class="loading-text">Loading mood values...</p>
        {:else}
            {#each Object.entries(moodValues).sort(([a], [b]) => a.localeCompare(b)) as [mood, value]}
                <div class="setting-item">
                    <span class="setting-text">{mood.charAt(0).toUpperCase() + mood.slice(1)}</span>
                    <div class="mood-controls">
                        <select 
                            class="mood-select"
                            value={value}
                            on:change={(e) => handleMoodValueChange(mood, e.target.value)}
                        >
                            {#each Array(11) as _, i}
                                <option value={i}>{i}</option>
                            {/each}
                        </select>
                        <button
                            class="delete-mood-btn"
                            on:click={() => handleDeleteMood(mood)}
                            title="Delete mood"
                        >
                            ×
                        </button>
                    </div>
                </div>
            {/each}
            
            <!-- Add new mood section -->
            <div class="add-mood-section">
                <div class="setting-item">
                    <div class="add-mood-inputs">
                        <input
                            type="text"
                            class="mood-name-input"
                            placeholder="new mood name"
                            bind:value={newMoodName}
                            maxlength="50"
                        />
                        <select 
                            class="mood-select"
                            bind:value={newMoodValue}
                        >
                            {#each Array(11) as _, i}
                                <option value={i}>{i}</option>
                            {/each}
                        </select>
                        <button
                            class="add-mood-btn"
                            on:click={handleAddMood}
                            disabled={!isNewMoodValid || isAddingMood}
                        >
                            Add
                        </button>
                    </div>
                </div>
                {#if newMoodName.trim().length > 0}
                    <div class="word-count-hint">
                        {newMoodWordCount} / 3 words
                        {#if newMoodWordCount > 3}
                            <span class="error-text"> (max 3 words)</span>
                        {/if}
                    </div>
                {/if}
            </div>
            
            {#if moodUpdateMessage}
                <div class="message success">
                    {moodUpdateMessage}
                </div>
            {/if}
        {/if}
    </div>
</div>

<!-- Confirmation Modal for Delete Last -->
{#if showConfirmDeleteLast}
    <div class="modal-overlay" on:click={cancelDeleteLast}>
        <div class="modal" on:click|stopPropagation>
            <p>Are you sure you want to delete the last entry?</p>
            <div class="modal-buttons">
                <button class="modal-btn" on:click={cancelDeleteLast}>Cancel</button>
                <button class="modal-btn" on:click={confirmDeleteLast}>Delete</button>
            </div>
        </div>
    </div>
{/if}

<!-- Confirmation Modal for Delete All -->
{#if showConfirmDeleteAll}
    <div class="modal-overlay" on:click={cancelDeleteAll}>
        <div class="modal" on:click|stopPropagation>
            <p>Are you sure you want to delete all entries?</p>
            <div class="modal-buttons">
                <button class="modal-btn" on:click={cancelDeleteAll}>Cancel</button>
                <button class="modal-btn" on:click={confirmDeleteAll}>Delete</button>
            </div>
        </div>
    </div>
{/if}

<!-- Confirmation Modal for Delete Mood -->
{#if showConfirmDeleteMood && moodToDelete}
    <div class="modal-overlay" on:click={cancelDeleteMood}>
        <div class="modal" on:click|stopPropagation>
            <p>Are you sure you want to delete the mood "{moodToDelete.charAt(0).toUpperCase() + moodToDelete.slice(1)}"?</p>
            <div class="modal-buttons">
                <button class="modal-btn" on:click={cancelDeleteMood}>Cancel</button>
                <button class="modal-btn" on:click={confirmDeleteMood}>Delete</button>
            </div>
        </div>
    </div>
{/if}

<style>
    .screen {
        background: transparent;
        border-radius: 20px;
        padding: 30px;
        min-height: 500px;
    }
    
    .settings-section {
        max-width: 500px;
        margin: 0 auto 30px;
    }
    
    .settings-section:last-child {
        margin-bottom: 0;
    }
    
    .settings-section h2 {
        color: #cbd5e0;
        margin-bottom: 15px;
        font-size: 1.2em;
        font-weight: 600;
    }
    
    .setting-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid rgba(61, 155, 133, 0.2);
    }
    
    .setting-item:last-of-type {
        border-bottom: none;
    }
    
    .setting-text {
        color: #e2e8f0;
        font-size: 14px;
    }
    
    .delete-btn {
        padding: 6px 14px;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #cbd5e0;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s ease;
    }
    
    .delete-btn:hover:not(:disabled) {
        background-color: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }
    
    .delete-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    
    .message {
        padding: 8px 12px;
        border-radius: 4px;
        margin-top: 12px;
        font-size: 13px;
    }
    
    .message.success {
        background-color: rgba(61, 155, 133, 0.2);
        color: #3d9b85;
        border: 1px solid rgba(61, 155, 133, 0.3);
    }
    
    .message.error {
        background-color: rgba(252, 129, 129, 0.2);
        color: #fc8181;
        border: 1px solid rgba(252, 129, 129, 0.3);
    }
    
    .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    }
    
    .modal {
        background: rgba(42, 61, 82, 0.95);
        backdrop-filter: blur(10px);
        border-radius: 8px;
        padding: 24px;
        max-width: 350px;
        width: 90%;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(61, 155, 133, 0.3);
    }
    
    .modal p {
        color: #e2e8f0;
        margin-bottom: 20px;
        line-height: 1.5;
    }
    
    .modal-buttons {
        display: flex;
        gap: 10px;
        justify-content: flex-end;
    }
    
    .modal-btn {
        padding: 8px 16px;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #cbd5e0;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s ease;
    }
    
    .modal-btn:hover {
        background-color: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }
    
    .loading-text {
        color: #a0aec0;
        font-size: 14px;
        text-align: center;
        padding: 20px 0;
    }
    
    .mood-select {
        padding: 6px 12px;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #e2e8f0;
        font-size: 14px;
        cursor: pointer;
        min-width: 80px;
    }
    
    .mood-select:hover {
        background-color: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }
    
    .mood-select:focus {
        outline: none;
        border-color: #3d9b85;
        box-shadow: 0 0 0 2px rgba(61, 155, 133, 0.2);
    }
    
    .mood-controls {
        display: flex;
        gap: 8px;
        align-items: center;
    }
    
    .delete-mood-btn {
        padding: 0;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #a0aec0;
        font-size: 18px;
        font-weight: 300;
        line-height: 1;
        cursor: pointer;
        transition: all 0.2s ease;
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .delete-mood-btn:hover {
        background-color: rgba(252, 129, 129, 0.2);
        color: #fc8181;
        border-color: rgba(252, 129, 129, 0.3);
    }
    
    .add-mood-section {
        margin-top: 15px;
        padding-top: 15px;
        border-top: 1px solid rgba(61, 155, 133, 0.2);
    }
    
    .add-mood-inputs {
        display: flex;
        gap: 10px;
        align-items: center;
        width: 100%;
    }
    
    .mood-name-input {
        flex: 1;
        padding: 6px 12px;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #e2e8f0;
        font-size: 14px;
    }

    .mood-name-input::placeholder {
        color: #a0aec0;
    }
    
    .mood-name-input:focus {
        outline: none;
        border-color: #3d9b85;
        box-shadow: 0 0 0 2px rgba(61, 155, 133, 0.2);
    }
    
    .add-mood-btn {
        padding: 6px 16px;
        border: 1px solid rgba(61, 155, 133, 0.3);
        border-radius: 4px;
        background-color: rgba(42, 61, 82, 0.6);
        color: #cbd5e0;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s ease;
    }
    
    .add-mood-btn:hover:not(:disabled) {
        background-color: rgba(61, 155, 133, 0.2);
        border-color: rgba(61, 155, 133, 0.5);
    }
    
    .add-mood-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    
    .word-count-hint {
        font-size: 12px;
        color: #a0aec0;
        margin-top: 5px;
        margin-left: 0;
    }
    
    .word-count-hint .error-text {
        color: #fc8181;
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
        
        .settings-section {
            max-width: 100%;
            margin-bottom: 30px;
        }
        
        .settings-section h2 {
            font-size: 1.2em;
            margin-bottom: 12px;
            color: #cbd5e0;
        }
        
        .setting-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
            padding: 10px 0;
        }
        
        .mood-controls {
            width: 100%;
            justify-content: space-between;
        }
        
        .add-mood-inputs {
            flex-wrap: wrap;
        }
        
        .mood-name-input {
            width: 100%;
        }
        
        .modal {
            padding: 20px;
            max-width: 90%;
        }
    }
</style>
