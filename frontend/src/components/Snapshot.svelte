<script>
    import { onMount, afterUpdate } from 'svelte';
    import { getEntries } from '../lib/api';
    import { sortEntries, getColorFromValue, getMoodText, timeOrder } from '../lib/utils';
    
    let moodData = [];
    let snapshotEntries = [];
    let energySnapshotEntries = [];
    let snapshotHoverInitialized = false;
    let energySnapshotHoverInitialized = false;
    
    let snapshotFillStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
    let snapshotCount = '0';
    let energySnapshotFillStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
    let energySnapshotCount = '0';
    
    // Mobile rotation state
    let snapshotRotation = 0; // Current rotation angle for mood snapshot
    let energySnapshotRotation = 0; // Current rotation angle for energy snapshot
    let isRotating = false; // Track if user is actively rotating
    let displayedEntry = null; // Currently displayed entry at 12 o'clock
    let displayedEnergyEntry = null; // Currently displayed energy entry at 12 o'clock
    let isMobile = false; // Detect if on mobile device
    
    onMount(() => {
        loadData();
    });
    
    afterUpdate(() => {
        if (moodData.length > 0) {
            initializeSnapshotHover();
            initializeEnergySnapshotHover();
        }
    });
    
    async function loadData() {
        try {
            moodData = await getEntries();
            updateSnapshot();
            updateEnergySnapshot();
            // Initialize displayed entries on mobile
            if (detectMobile()) {
                isMobile = true;
                updateDisplayedEntry(snapshotRotation, snapshotEntries, moodData, false);
                updateDisplayedEntry(energySnapshotRotation, energySnapshotEntries, moodData, true);
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        }
    }
    
    function updateSnapshot() {
        const totalEntries = moodData.length;
        const uniqueDays = new Set(moodData.map(entry => entry.date)).size;
        snapshotCount = uniqueDays.toString();
        
        if (totalEntries === 0) {
            snapshotFillStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
            return;
        }
        
        const degreesPerEntry = 360 / totalEntries;
        snapshotEntries = [];
        const gradientStops = [];
        let currentDegree = 0;
        
        const sortedData = sortEntries(moodData);
        const reversedData = sortedData.reverse();
        
        reversedData.forEach((entry) => {
            const color = getColorFromValue(entry.averageValue);
            const startDeg = currentDegree;
            const endDeg = currentDegree + degreesPerEntry;
            
            snapshotEntries.push({
                startDeg,
                endDeg,
                date: entry.displayDate || new Date(entry.date).toDateString(),
                rawDate: entry.date,
                moods: getMoodText(entry),
                time: entry.time
            });
            
            gradientStops.push(`${color} ${startDeg}deg`);
            gradientStops.push(`${color} ${endDeg}deg`);
            
            currentDegree = endDeg;
        });
        
        snapshotFillStyle = `conic-gradient(from -0deg, ${gradientStops.join(', ')})`;
    }
    
    function updateEnergySnapshot() {
        const energyEntries = moodData.filter(entry => entry.energyLevel !== undefined && entry.energyLevel !== null);
        const totalEntries = energyEntries.length;
        const uniqueDays = new Set(energyEntries.map(entry => entry.date)).size;
        energySnapshotCount = uniqueDays.toString();
        
        if (totalEntries === 0) {
            energySnapshotFillStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
            return;
        }
        
        const degreesPerEntry = 360 / totalEntries;
        energySnapshotEntries = [];
        const gradientStops = [];
        let currentDegree = 0;
        
        const sortedData = sortEntries(energyEntries);
        const reversedData = sortedData.reverse();
        
        reversedData.forEach((entry) => {
            const color = getColorFromValue(entry.energyLevel);
            const startDeg = currentDegree;
            const endDeg = currentDegree + degreesPerEntry;
            
            energySnapshotEntries.push({
                startDeg,
                endDeg,
                date: entry.displayDate || new Date(entry.date).toDateString(),
                rawDate: entry.date,
                energyLevel: entry.energyLevel,
                time: entry.time
            });
            
            gradientStops.push(`${color} ${startDeg}deg`);
            gradientStops.push(`${color} ${endDeg}deg`);
            
            currentDegree = endDeg;
        });
        
        energySnapshotFillStyle = `conic-gradient(from -0deg, ${gradientStops.join(', ')})`;
    }
    
    function detectMobile() {
        return window.innerWidth <= 768 || 'ontouchstart' in window;
    }
    
    function getEntryAt12OClock(rotation, entries) {
        if (!entries || entries.length === 0) return null;
        
        // 12 o'clock is at 0 degrees, but we need to account for rotation
        // The rotation is applied to the circle, so we need to find what's at 0 degrees
        // after rotation. Since entries start at -0deg, we need to find the entry
        // that would be at 0 degrees when rotated.
        const angleAt12 = (360 - rotation) % 360;
        
        return entries.find(e => {
            // Normalize angles
            const start = e.startDeg % 360;
            const end = e.endDeg % 360;
            
            if (start < end) {
                return angleAt12 >= start && angleAt12 < end;
            } else {
                // Handle wrap-around case
                return angleAt12 >= start || angleAt12 < end;
            }
        });
    }
    
    function updateDisplayedEntry(rotation, entries, moodData, isEnergy = false) {
        const entry = getEntryAt12OClock(rotation, entries);
        
        if (!entry) {
            if (isEnergy) {
                displayedEnergyEntry = null;
            } else {
                displayedEntry = null;
            }
            return;
        }
        
        const dayEntries = isEnergy 
            ? moodData.filter(e => e.date === entry.rawDate && e.energyLevel !== undefined && e.energyLevel !== null)
            : moodData.filter(e => e.date === entry.rawDate);
        
        dayEntries.sort((a, b) => {
            const timeA = timeOrder[a.time] ?? 999;
            const timeB = timeOrder[b.time] ?? 999;
            return timeA - timeB;
        });
        
        const entryData = {
            date: entry.date,
            entries: dayEntries,
            isEnergy: isEnergy
        };
        
        if (isEnergy) {
            displayedEnergyEntry = entryData;
        } else {
            displayedEntry = entryData;
        }
    }
    
    function getEntryAtPosition(mouseX, mouseY, rect, entries) {
        if (!entries || entries.length === 0) return null;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const relativeX = mouseX - rect.left;
        const relativeY = mouseY - rect.top;
        
        const dx = relativeX - centerX;
        const dy = relativeY - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const outerRadius = centerX;
        // Calculate inner radius based on circle size
        // Desktop: 300px circle, 180px center = 90px inner radius
        // Mobile 768px: 320px circle, 140px center = 70px inner radius
        // Mobile 375px: 280px circle, 120px center = 60px inner radius
        // Use proportional calculation: inner radius is approximately 30% of outer radius
        const innerRadius = outerRadius * 0.3;
        
        if (distance > innerRadius && distance < outerRadius) {
            let angle = Math.atan2(dx, -dy) * (180 / Math.PI);
            if (angle < 0) angle += 360;
            
            return entries.find(e => angle >= e.startDeg && angle < e.endDeg);
        }
        
        return null;
    }
    
    function initializeSnapshotHover() {
        if (snapshotHoverInitialized) return;
        snapshotHoverInitialized = true;
        
        const circle = document.getElementById('snapshot-circle');
        const tooltip = document.getElementById('snapshot-tooltip');
        const fill = circle?.querySelector('.snapshot-fill');
        
        if (!circle || !tooltip || !fill) return;
        
        isMobile = detectMobile();
        
        // Desktop hover behavior
        if (!isMobile) {
            circle.addEventListener('mousemove', (e) => {
                const rect = circle.getBoundingClientRect();
                const entry = getEntryAtPosition(e.clientX, e.clientY, rect, snapshotEntries);
                
                if (entry) {
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    
                    tooltip.innerHTML = entry.date;
                    tooltip.classList.remove('expanded');
                    tooltip.style.display = 'block';
                    tooltip.style.left = mouseX + 'px';
                    tooltip.style.top = mouseY + 'px';
                } else {
                    tooltip.style.display = 'none';
                }
            });
            
            circle.addEventListener('click', (e) => {
                const rect = circle.getBoundingClientRect();
                const entry = getEntryAtPosition(e.clientX, e.clientY, rect, snapshotEntries);
                
                if (entry) {
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    
                    const dayEntries = moodData.filter(e => e.date === entry.rawDate);
                    dayEntries.sort((a, b) => {
                        const timeA = timeOrder[a.time] ?? 999;
                        const timeB = timeOrder[b.time] ?? 999;
                        return timeA - timeB;
                    });
                    
                    let tooltipContent = `<strong>${entry.date}</strong>`;
                    dayEntries.forEach(e => {
                        const timeLabel = e.time.charAt(0).toUpperCase() + e.time.slice(1);
                        tooltipContent += `<strong>${timeLabel}:</strong> ${e.averageValue.toFixed(1)}<br>`;
                    });
                    
                    tooltip.innerHTML = tooltipContent;
                    tooltip.classList.add('expanded');
                    tooltip.style.display = 'block';
                    tooltip.style.left = mouseX + 'px';
                    tooltip.style.top = mouseY + 'px';
                    
                    e.stopPropagation();
                }
            });
            
            document.addEventListener('click', (e) => {
                if (!circle.contains(e.target)) {
                    tooltip.classList.remove('expanded');
                }
            });
            
            circle.addEventListener('mouseleave', () => {
                if (!tooltip.classList.contains('expanded')) {
                    tooltip.style.display = 'none';
                }
            });
        } else {
            // Mobile touch rotation
            let initialAngle = 0;
            let initialRotation = snapshotRotation;
            
            circle.addEventListener('touchstart', (e) => {
                e.preventDefault();
                isRotating = true;
                const rect = circle.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const touch = e.touches[0];
                
                const dx = touch.clientX - centerX;
                const dy = touch.clientY - centerY;
                initialAngle = Math.atan2(dy, dx) * (180 / Math.PI);
                initialRotation = snapshotRotation;
            });
            
            circle.addEventListener('touchmove', (e) => {
                if (!isRotating) return;
                e.preventDefault();
                
                const rect = circle.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const touch = e.touches[0];
                
                const dx = touch.clientX - centerX;
                const dy = touch.clientY - centerY;
                const currentAngle = Math.atan2(dy, dx) * (180 / Math.PI);
                
                const deltaAngle = currentAngle - initialAngle;
                snapshotRotation = initialRotation + deltaAngle;
                
                // Apply rotation
                fill.style.transform = `rotate(${snapshotRotation}deg)`;
                
                // Update displayed entry
                updateDisplayedEntry(snapshotRotation, snapshotEntries, moodData, false);
            });
            
            circle.addEventListener('touchend', (e) => {
                isRotating = false;
            });
            
            // Initialize displayed entry
            updateDisplayedEntry(snapshotRotation, snapshotEntries, moodData, false);
        }
    }
    
    function initializeEnergySnapshotHover() {
        if (energySnapshotHoverInitialized) return;
        energySnapshotHoverInitialized = true;
        
        const circle = document.getElementById('energy-snapshot-circle');
        const tooltip = document.getElementById('energy-snapshot-tooltip');
        const fill = circle?.querySelector('.snapshot-fill');
        
        if (!circle || !tooltip || !fill) return;
        
        isMobile = detectMobile();
        
        // Desktop hover behavior
        if (!isMobile) {
            circle.addEventListener('mousemove', (e) => {
                const rect = circle.getBoundingClientRect();
                const entry = getEntryAtPosition(e.clientX, e.clientY, rect, energySnapshotEntries);
                
                if (entry) {
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    
                    tooltip.innerHTML = entry.date;
                    tooltip.classList.remove('expanded');
                    tooltip.style.display = 'block';
                    tooltip.style.left = mouseX + 'px';
                    tooltip.style.top = mouseY + 'px';
                } else {
                    tooltip.style.display = 'none';
                }
            });
            
            circle.addEventListener('click', (e) => {
                const rect = circle.getBoundingClientRect();
                const entry = getEntryAtPosition(e.clientX, e.clientY, rect, energySnapshotEntries);
                
                if (entry) {
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;
                    
                    const dayEntries = moodData.filter(e => e.date === entry.rawDate && e.energyLevel !== undefined && e.energyLevel !== null);
                    dayEntries.sort((a, b) => {
                        const timeA = timeOrder[a.time] ?? 999;
                        const timeB = timeOrder[b.time] ?? 999;
                        return timeA - timeB;
                    });
                    
                    let tooltipContent = `<strong>${entry.date}</strong>`;
                    dayEntries.forEach(e => {
                        const timeLabel = e.time.charAt(0).toUpperCase() + e.time.slice(1);
                        tooltipContent += `<strong>${timeLabel}:</strong> ${e.energyLevel.toFixed(1)}<br>`;
                    });
                    
                    tooltip.innerHTML = tooltipContent;
                    tooltip.classList.add('expanded');
                    tooltip.style.display = 'block';
                    tooltip.style.left = mouseX + 'px';
                    tooltip.style.top = mouseY + 'px';
                    
                    e.stopPropagation();
                }
            });
            
            document.addEventListener('click', (e) => {
                if (!circle.contains(e.target)) {
                    tooltip.classList.remove('expanded');
                }
            });
            
            circle.addEventListener('mouseleave', () => {
                if (!tooltip.classList.contains('expanded')) {
                    tooltip.style.display = 'none';
                }
            });
        } else {
            // Mobile touch rotation
            let initialAngle = 0;
            let initialRotation = energySnapshotRotation;
            
            circle.addEventListener('touchstart', (e) => {
                e.preventDefault();
                isRotating = true;
                const rect = circle.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const touch = e.touches[0];
                
                const dx = touch.clientX - centerX;
                const dy = touch.clientY - centerY;
                initialAngle = Math.atan2(dy, dx) * (180 / Math.PI);
                initialRotation = energySnapshotRotation;
            });
            
            circle.addEventListener('touchmove', (e) => {
                if (!isRotating) return;
                e.preventDefault();
                
                const rect = circle.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const touch = e.touches[0];
                
                const dx = touch.clientX - centerX;
                const dy = touch.clientY - centerY;
                const currentAngle = Math.atan2(dy, dx) * (180 / Math.PI);
                
                const deltaAngle = currentAngle - initialAngle;
                energySnapshotRotation = initialRotation + deltaAngle;
                
                // Apply rotation
                fill.style.transform = `rotate(${energySnapshotRotation}deg)`;
                
                // Update displayed entry
                updateDisplayedEntry(energySnapshotRotation, energySnapshotEntries, moodData, true);
            });
            
            circle.addEventListener('touchend', (e) => {
                isRotating = false;
            });
            
            // Initialize displayed entry
            updateDisplayedEntry(energySnapshotRotation, energySnapshotEntries, moodData, true);
        }
    }
</script>

<div class="screen">
    <div class="snapshot-container">
        <h2 class="ring-title">Your Mood Ring</h2>
        <div class="snapshot-chart">
            <div class="snapshot-circle" id="snapshot-circle">
                <div class="snapshot-fill" style="background: {snapshotFillStyle}"></div>
                <div class="snapshot-center">
                    <span>{snapshotCount}</span>
                    <span class="snapshot-label">Days</span>
                </div>
                {#if isMobile}
                    <div class="twelve-oclock-tick"></div>
                {/if}
                <div id="snapshot-tooltip" class="snapshot-tooltip"></div>
            </div>
            {#if isMobile && displayedEntry}
                <div class="mobile-entry-display">
                    <div class="mobile-entry-header">
                        <h4>{displayedEntry.date}</h4>
                    </div>
                    <div class="mobile-entry-content">
                        {#each displayedEntry.entries as entry}
                            <div class="mobile-entry-item">
                                <span class="mobile-entry-time">{entry.time.charAt(0).toUpperCase() + entry.time.slice(1)}:</span>
                                <span class="mobile-entry-value">{entry.averageValue.toFixed(1)}</span>
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}
        </div>
    </div>
    
    <div class="snapshot-container">
        <h2 class="ring-title">Your Energy Ring</h2>
        <div class="snapshot-chart">
            <div class="snapshot-circle" id="energy-snapshot-circle">
                <div class="snapshot-fill" style="background: {energySnapshotFillStyle}"></div>
                <div class="snapshot-center">
                    <span>{energySnapshotCount}</span>
                    <span class="snapshot-label">Days</span>
                </div>
                {#if isMobile}
                    <div class="twelve-oclock-tick"></div>
                {/if}
                <div id="energy-snapshot-tooltip" class="snapshot-tooltip"></div>
            </div>
            {#if isMobile && displayedEnergyEntry}
                <div class="mobile-entry-display">
                    <div class="mobile-entry-header">
                        <h4>{displayedEnergyEntry.date}</h4>
                    </div>
                    <div class="mobile-entry-content">
                        {#each displayedEnergyEntry.entries as entry}
                            <div class="mobile-entry-item">
                                <span class="mobile-entry-time">{entry.time.charAt(0).toUpperCase() + entry.time.slice(1)}:</span>
                                <span class="mobile-entry-value">{entry.energyLevel.toFixed(1)}</span>
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}
        </div>
    </div>
    
    <div class="wellness-rings-info">
        <h3>Your Wellness Rings</h3>
        <p>Each slice represents one entry, with the most recent at the top. Scrub to see your history.</p>
        <div class="mood-spectrum-legend">
            <h4>Wellness Spectrum</h4>
            <div class="spectrum-bar"></div>
            <div class="spectrum-labels">
                <span>Low</span>
                <span>High</span>
            </div>
        </div>
    </div>
</div>

<style>
    .screen {
        background: white;
        border-radius: 20px;
        padding: 40px;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
        min-height: 500px;
    }

    h1 {
        text-align: center;
        color: #4a5568;
        margin-bottom: 30px;
        font-size: 2.5em;
    }

    .snapshot-container {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 20px;
        margin-bottom: 40px;
        flex-wrap: wrap;
    }

    .ring-title {
        text-align: center;
        color: #4a5568;
        font-size: 2.2em;
        font-weight: 600;
        margin: 0;
        padding-top: 30px;
    }

    .snapshot-chart {
        position: relative;
    }

    .snapshot-circle {
        width: 300px;
        height: 300px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        box-shadow: 0 15px 40px rgba(0, 0, 0, 0.15), 0 8px 20px rgba(0, 0, 0, 0.2), inset 0 2px 8px rgba(0, 0, 0, 0.1);
        cursor: pointer;
    }

    .twelve-oclock-tick {
        display: none; /* Hidden by default on desktop */
        position: absolute;
        top: -8px;
        left: 50%;
        transform: translateX(-50%);
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 6px solid #e2e8f0;
        z-index: 5;
        pointer-events: none;
    }

    .snapshot-tooltip {
        position: absolute;
        background: rgba(0, 0, 0, 0.6);
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 14px;
        pointer-events: none;
        display: none;
        z-index: 10;
        white-space: nowrap;
        transform: translate(-50%, -120%);
        transition: all 0.2s ease;
        line-height: 1.5;
    }

    .snapshot-tooltip.expanded {
        padding: 12px 16px;
        white-space: normal;
        min-width: 150px;
    }

    .snapshot-tooltip :global(strong) {
        font-weight: 600;
        display: block;
        margin-bottom: 4px;
    }

    .snapshot-fill {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg);
        transition: transform 0.1s ease-out; /* Smooth rotation */
        transform-origin: center;
    }

    .snapshot-center {
        position: relative;
        z-index: 2;
        background: white;
        width: 180px;
        height: 180px;
        border-radius: 50%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
    }

    .snapshot-center > span:first-child {
        font-size: 3em;
        font-weight: bold;
        color: #2d3748;
    }

    .snapshot-label {
        font-size: 16px;
        color: #718096;
        margin-top: 5px;
    }

    .wellness-rings-info {
        max-width: 500px;
        margin: 40px auto 0;
        text-align: center;
    }

    .wellness-rings-info h3 {
        color: #2d3748;
        font-size: 1.5em;
        margin-bottom: 15px;
    }

    .wellness-rings-info p {
        color: #4a5568;
        line-height: 1.6;
        margin-bottom: 25px;
    }

    .mood-spectrum-legend {
        margin-top: 20px;
    }

    .mood-spectrum-legend h4 {
        color: #2d3748;
        font-size: 1em;
        margin-bottom: 10px;
        text-align: center;
    }

    .spectrum-bar {
        width: 100%;
        height: 40px;
        border-radius: 8px;
        background: linear-gradient(to right, #4292b9, #8fd79f, #fff54e);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        margin-bottom: 8px;
    }

    .spectrum-labels {
        display: flex;
        justify-content: space-between;
        font-size: 14px;
        color: #718096;
        font-weight: 500;
    }

    .mobile-entry-display {
        margin-top: 20px;
        padding: 15px;
        background: #f7fafc;
        border-radius: 12px;
        border: 2px solid #e2e8f0;
        max-width: 100%;
    }

    .mobile-entry-header h4 {
        margin: 0 0 10px 0;
        color: #2d3748;
        font-size: 1.2em;
        text-align: center;
    }

    .mobile-entry-content {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .mobile-entry-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px;
        background: white;
        border-radius: 6px;
    }

    .mobile-entry-time {
        font-weight: 600;
        color: #4a5568;
    }

    .mobile-entry-value {
        color: #2d3748;
    }

    @media (max-width: 768px) {
        .snapshot-circle {
            touch-action: none; /* Prevent default touch behaviors */
        }
        
        .twelve-oclock-tick {
            display: block; /* Show on mobile */
        }
        
        .snapshot-container {
            flex-direction: column;
            gap: 20px;
        }

        .ring-title {
            font-size: 1.8em;
            color: #cbd5e0;
            margin-bottom: 10px;
            padding-top: 20px;
        }

        .snapshot-circle {
            width: 320px;
            height: 320px;
        }

        .snapshot-center {
            width: 140px;
            height: 140px;
        }

        .snapshot-center > span:first-child {
            font-size: 2.5em;
        }

        .wellness-rings-info {
            margin-top: 30px;
        }

        .wellness-rings-info h3 {
            color: #cbd5e0;
        }

        .wellness-rings-info p {
            color: #a0aec0;
        }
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
        
        .snapshot-container {
            gap: 15px;
            margin-bottom: 20px;
        }

        .ring-title {
            font-size: 1.6em;
            padding-top: 15px;
        }
        
        .snapshot-circle {
            width: 280px;
            height: 280px;
            touch-action: none; /* Prevent default touch behaviors */
            background: conic-gradient(from 0deg, #2a3d52 0deg, #2a3d52 360deg);
        }
        
        .snapshot-center {
            width: 120px;
            height: 120px;
            background: #1a2a3a;
            color: #e2e8f0;
        }
        
        .snapshot-center > span:first-child {
            font-size: 2em;
            color: #e2e8f0;
        }
        
        .snapshot-label {
            color: #a0aec0;
        }
        
        .wellness-rings-info {
            margin-top: 30px;
            padding: 10px;
            max-width: 100%;
        }
        
        .wellness-rings-info h3 {
            font-size: 1.1em;
            margin-bottom: 8px;
            color: #cbd5e0;
        }
        
        .wellness-rings-info p {
            font-size: 0.9em;
            margin-bottom: 10px;
            color: #a0aec0;
        }
        
        .mood-spectrum-legend h4 {
            color: #cbd5e0;
        }
        
        .spectrum-labels {
            color: #a0aec0;
        }
        
        .mobile-entry-display {
            background: #243447;
            border: 1px solid rgba(61, 155, 133, 0.2);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            backdrop-filter: blur(10px);
            padding: 10px 12px;
            margin-top: 15px;
        }
        
        .mobile-entry-header {
            padding: 0 0 8px 0;
            border-bottom: 1px solid rgba(61, 155, 133, 0.3);
            margin-bottom: 8px;
        }
        
        .mobile-entry-header h4 {
            color: #e2e8f0;
            font-size: 1em;
            margin: 0;
        }
        
        .mobile-entry-content {
            gap: 6px;
        }
        
        .mobile-entry-item {
            background: transparent;
            padding: 6px 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 0;
        }
        
        .mobile-entry-item:last-child {
            border-bottom: none;
        }
        
        .mobile-entry-time {
            color: #e2e8f0;
            font-weight: 600;
        }
        
        .mobile-entry-value {
            color: #e2e8f0;
        }
    }
</style>
