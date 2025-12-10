<script>
    import { onMount } from 'svelte';
    import DataInput from './components/DataInput.svelte';
    import Snapshot from './components/Snapshot.svelte';
    import Analysis from './components/Analysis.svelte';
    import Settings from './components/Settings.svelte';
    import { loadMoodValues } from './lib/utils';
    
    let currentScreen = 'snapshot';
    
    function switchScreen(screen) {
        currentScreen = screen;
    }
    
    onMount(async () => {
        // Load mood values from API on app startup
        await loadMoodValues();
    });
</script>

<div class="container">
    <nav class="nav-bar">
        <button 
            class="nav-btn" 
            class:active={currentScreen === 'snapshot'}
            on:click={() => switchScreen('snapshot')}
        >
            Snapshot
        </button>
        <button 
            class="nav-btn" 
            class:active={currentScreen === 'input'}
            on:click={() => switchScreen('input')}
        >
            New Entry
        </button>
        <button 
            class="nav-btn" 
            class:active={currentScreen === 'analysis'}
            on:click={() => switchScreen('analysis')}
        >
            Analysis
        </button>
        <button 
            class="nav-btn" 
            class:active={currentScreen === 'settings'}
            on:click={() => switchScreen('settings')}
        >
            Settings
        </button>
    </nav>

    {#if currentScreen === 'snapshot'}
        <Snapshot />
    {:else if currentScreen === 'input'}
        <DataInput />
    {:else if currentScreen === 'analysis'}
        <Analysis />
    {:else if currentScreen === 'settings'}
        <Settings />
    {/if}
</div>

<style>
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
    }

    :global(body) {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        background: #1a2a3a;
        min-height: 100vh;
        color: #e2e8f0;
    }

    .container {
        max-width: 800px;
        margin: 0 auto;
        padding: 20px;
    }

    .nav-bar {
        display: flex;
        justify-content: center;
        margin-bottom: 30px;
        background: rgba(61, 155, 133, 0.15);
        border-radius: 15px;
        padding: 10px;
        backdrop-filter: blur(10px);
        flex-wrap: wrap;
        gap: 10px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .nav-btn {
        background: transparent;
        border: none;
        color: #cbd5e0;
        padding: 12px 24px;
        border-radius: 10px;
        cursor: pointer;
        font-size: 16px;
        font-weight: 500;
        transition: all 0.3s ease;
        white-space: nowrap;
    }

    .nav-btn.active {
        background: rgba(61, 155, 133, 0.3);
        color: #4a9bc4;
        box-shadow: 0 4px 15px rgba(61, 155, 133, 0.2);
    }

    .nav-btn:hover {
        background: rgba(61, 155, 133, 0.2);
    }

    @media (max-width: 768px) {
        .nav-bar {
            flex-wrap: nowrap;
            padding: 6px;
            gap: 4px;
            margin-bottom: 20px;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
        }
        
        .nav-btn {
            padding: 8px 10px;
            font-size: 12px;
            flex: 1 1 0;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
        }
    }

    @media (max-width: 375px) {
        .container {
            padding: 0;
            max-width: 100%;
        }
        
        :global(body) {
            background: #1a2a3a;
            color: #e2e8f0;
        }
        
        .nav-bar {
            padding: 6px 4px;
            gap: 3px;
            border-radius: 8px;
            margin-bottom: 0;
            position: sticky;
            top: 0;
            z-index: 100;
            background: rgba(61, 155, 133, 0.15);
            backdrop-filter: blur(10px);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        }
        
        .nav-btn {
            padding: 8px 6px;
            font-size: 11px;
            color: #cbd5e0;
            flex: 1 1 0;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        
        .nav-btn.active {
            background: rgba(61, 155, 133, 0.3);
            color: #4a9bc4;
        }
        
        .nav-btn:hover {
            background: rgba(61, 155, 133, 0.2);
        }
    }
</style>


