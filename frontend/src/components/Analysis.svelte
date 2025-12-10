<script>
    import { onMount, afterUpdate } from 'svelte';
    import { getFilteredEntries } from '../lib/api';

    import { getColorFromValue, sortEntries, timeOrder, getMoodValue, moodValues } from '../lib/utils';
    
    let selectedTimeRange = 'all';
    let filteredData = [];
    
    
    let moodChartStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
    let moodAverage = '0';
    let energyChartStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
    let energyAverage = '0';
    
    let groupedBarData = [];
    let groupedEnergyBarData = [];
    let hoveredBarIndex = null;
    let hoveredEnergyBarIndex = null;
    let clickedBarIndex = null;
    let clickedChartType = null; // 'mood' or 'energy'
    
    let allMoods = [];
    const allEnergyLevels = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    
    function toggleMoodForFrequency2(mood) {
        if (selectedMoodsForFrequency2.includes(mood)) {
            selectedMoodsForFrequency2 = selectedMoodsForFrequency2.filter(m => m !== mood);
        } else {
            selectedMoodsForFrequency2 = [...selectedMoodsForFrequency2, mood];
        }
    }
    
    function toggleEnergyForFrequency2(level) {
        if (selectedEnergyLevelsForFrequency2.includes(level)) {
            selectedEnergyLevelsForFrequency2 = selectedEnergyLevelsForFrequency2.filter(l => l !== level);
        } else {
            selectedEnergyLevelsForFrequency2 = [...selectedEnergyLevelsForFrequency2, level];
        }
    }
    let expandedNotesId = null; // Track which entry's notes are expanded
    let lineGraphDataType = 'mood'; // 'mood' or 'energy'
    let lineGraphData = { points: [], min: 0, max: 10 };
    let lineGraphGrouping = 'weekly'; // Will be set based on time range
    let hoveredPointIndex = null; // Track which point is hovered
    let hoverX = null; // X position of hover line
    let tooltipX = 0; // Tooltip X position
    let tooltipY = 0; // Tooltip Y position
    
    // Frequency Analysis state variables
    let selectedMoodsForFrequency2 = []; // Selected moods for frequency chart #2
    let selectedEnergyLevelsForFrequency2 = []; // Selected energy levels for frequency chart #2
    let showAverageEnergy2 = false; // Toggle for showing average energy level in chart #2
    let groupedMoodFrequencyData2 = [];
    let groupedEnergyFrequencyData2 = [];
    let moodFrequencyPanelOpen2 = false; // Track if mood selection panel is open for chart #2
    let energyFrequencyPanelOpen2 = false; // Track if energy selection panel is open for chart #2
    
    // Frequency Analysis hover state
    let frequency2HoveredIndex = null;
    let frequency2HoverX = null; // X position of hover line
    let frequency2TooltipX = 0;
    let frequency2TooltipY = 0;
    
    // References for Frequency Analysis
    let frequency2BarsContainer;
    
    onMount(async () => {
        await loadMoods();
        loadFilteredData();
    });
    
    async function loadMoods() {
        try {
            const { getMoodValues } = await import('../lib/api');
            const moodValuesData = await getMoodValues();
            allMoods = Object.keys(moodValuesData).sort();
        } catch (error) {
            console.error('Failed to load moods:', error);
            // Fallback to moodValues from utils if API fails
            allMoods = Object.keys(moodValues).sort();
        }
    }
    
    async function loadFilteredData() {
        try {
            filteredData = await getFilteredEntries(selectedTimeRange);

            updateCharts();
        } catch (error) {

            console.error('Failed to load filtered data:', error);
        }
    }
    
    function setTimeRange(range) {
        selectedTimeRange = range;
        loadFilteredData();
    }
    

    function updateCharts() {
        updateMoodChart();
        updateEnergyChart();
        updateBarChart();
    }
    
    function groupDataByTimeRange(data, timeRange) {
        if (!data || data.length === 0) return [];
        
        const sorted = sortEntries(data);
        
        if (timeRange === '30') {
            // Group by day
            return groupByDay(sorted);
        } else if (timeRange === '90' || timeRange === '365') {
            // Group by week
            return groupByWeek(sorted);
        } else {
            // Group by month
            return groupByMonth(sorted);
        }
    }
    
    function groupByDay(entries) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: [],
                    displayDate: entry.displayDate || new Date(date).toDateString()
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const avg = group.entries.reduce((sum, e) => sum + e.averageValue, 0) / group.entries.length;
            const dayLabel = formatDayLabel(group.date);
            return {
                label: dayLabel,
                tooltipLabel: dayLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                date: group.date,
                displayDate: group.displayDate,
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupByWeek(entries) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        const sorted = Object.values(weekGroups).map(group => {
            const avg = group.entries.reduce((sum, e) => sum + e.averageValue, 0) / group.entries.length;
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const fullLabel = formatWeekLabel(group.weekStart, weekEnd, 'full');
            return {
                label: formatWeekLabel(group.weekStart, weekEnd, selectedTimeRange),
                tooltipLabel: fullLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                startDate: group.weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                month: group.weekStart.getMonth(),
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        
        // For 90 days and past year, only show month label on first occurrence of each month
        if (selectedTimeRange === '90' || selectedTimeRange === '365') {
            let lastMonth = -1;
            return sorted.map(bar => {
                if (bar.month === lastMonth) {
                    return { ...bar, label: '' };
                }
                lastMonth = bar.month;
                return bar;
            });
        }
        
        return sorted;
    }
    
    function groupByMonth(entries) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const avg = group.entries.reduce((sum, e) => sum + e.averageValue, 0) / group.entries.length;
            const monthDate = new Date(group.year, group.month, 1);
            const monthLabel = formatMonthLabel(monthDate, selectedTimeRange);
            return {
                label: monthLabel,
                tooltipLabel: monthLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                year: group.year,
                month: group.month
            };
        }).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });
    }
    
    function getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
        return new Date(d.setDate(diff));
    }
    
    function formatDayLabel(dateStr) {
        const date = new Date(dateStr);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[date.getMonth()]} ${date.getDate()}`;
    }
    
    function formatWeekLabel(start, end, timeRange) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        // For full label (tooltip), always show the full week range
        if (timeRange === 'full') {
            if (start.getMonth() === end.getMonth()) {
                return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}`;
            } else {
                return `${monthNames[start.getMonth()]} ${start.getDate()} - ${monthNames[end.getMonth()]} ${end.getDate()}`;
            }
        }
        // For 90 days and past year, show just the month
        if (timeRange === '90' || timeRange === '365') {
            return monthNames[start.getMonth()];
        }
        // Otherwise show the full week range
        if (start.getMonth() === end.getMonth()) {
            return `${monthNames[start.getMonth()]} ${start.getDate()}-${end.getDate()}`;
        } else {
            return `${monthNames[start.getMonth()]} ${start.getDate()} - ${monthNames[end.getMonth()]} ${end.getDate()}`;
        }
    }
    
    function formatMonthLabel(date, timeRange) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        // For 'all time' and '365', show just the month
        if (timeRange === 'all' || timeRange === '365') {
            return monthNames[date.getMonth()];
        }
        // Otherwise show month with year if not current year
        const currentYear = new Date().getFullYear();
        if (date.getFullYear() === currentYear) {
            return monthNames[date.getMonth()];
        } else {
            return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
        }
    }
    
    function formatFullMonthLabel(label) {
        const monthMap = {
            'Jan': 'January',
            'Feb': 'February',
            'Mar': 'March',
            'Apr': 'April',
            'May': 'May',
            'Jun': 'June',
            'Jul': 'July',
            'Aug': 'August',
            'Sep': 'September',
            'Oct': 'October',
            'Nov': 'November',
            'Dec': 'December'
        };
        
        // Replace abbreviated months with full names
        let fullLabel = label;
        for (const [abbr, full] of Object.entries(monthMap)) {
            // Match month abbreviation at word boundaries
            const regex = new RegExp(`\\b${abbr}\\b`, 'g');
            fullLabel = fullLabel.replace(regex, full);
        }
        
        return fullLabel;
    }
    
    function groupDataByTimeRangeForEnergy(data, timeRange) {
        if (!data || data.length === 0) return [];
        
        const sorted = sortEntries(data);
        
        if (timeRange === '30') {
            return groupByDayForEnergy(sorted);
        } else if (timeRange === '90' || timeRange === '365') {
            return groupByWeekForEnergy(sorted);
        } else {
            return groupByMonthForEnergy(sorted);
        }
    }
    
    function groupByDayForEnergy(entries) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: [],
                    displayDate: entry.displayDate || new Date(date).toDateString()
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== undefined && e.energyLevel !== null);
            const avg = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const dayLabel = formatDayLabel(group.date);
            return {
                label: dayLabel,
                tooltipLabel: dayLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                date: group.date,
                displayDate: group.displayDate,
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupByWeekForEnergy(entries) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        const sorted = Object.values(weekGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== undefined && e.energyLevel !== null);
            const avg = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const fullLabel = formatWeekLabel(group.weekStart, weekEnd, 'full');
            return {
                label: formatWeekLabel(group.weekStart, weekEnd, selectedTimeRange),
                tooltipLabel: fullLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                startDate: group.weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                month: group.weekStart.getMonth(),
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        
        if (selectedTimeRange === '90' || selectedTimeRange === '365') {
            let lastMonth = -1;
            return sorted.map(bar => {
                if (bar.month === lastMonth) {
                    return { ...bar, label: '' };
                }
                lastMonth = bar.month;
                return bar;
            });
        }
        
        return sorted;
    }
    
    function groupByMonthForEnergy(entries) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== undefined && e.energyLevel !== null);
            const avg = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const monthDate = new Date(group.year, group.month, 1);
            const monthLabel = formatMonthLabel(monthDate, selectedTimeRange);
            return {
                label: monthLabel,
                tooltipLabel: monthLabel,
                averageValue: avg,
                entryCount: group.entries.length,
                year: group.year,
                month: group.month,
                entries: group.entries
            };
        }).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });
    }
    
    function hasAnySelectedEnergyLevel(entry, selectedLevels) {
        if (entry.energyLevel === null || entry.energyLevel === undefined) return false;
        return selectedLevels.includes(entry.energyLevel);
    }
    
    function groupEnergyFrequencyByTimeRange(data, timeRange, energyLevels) {
        if (!data || data.length === 0 || !energyLevels || energyLevels.length === 0) return [];
        
        const sorted = sortEntries(data);
        
        if (timeRange === '30') {
            return groupEnergyFrequencyByDay(sorted, energyLevels);
        } else if (timeRange === '90' || timeRange === '365') {
            return groupEnergyFrequencyByWeek(sorted, energyLevels);
        } else {
            return groupEnergyFrequencyByMonth(sorted, energyLevels);
        }
    }
    
    function groupEnergyFrequencyByDay(entries, energyLevels) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: [],
                    displayDate: entry.displayDate || new Date(date).toDateString()
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const energyCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedEnergyLevel(e, energyLevels) ? 1 : 0);
            }, 0);
            const dayLabel = formatDayLabel(group.date);
            return {
                label: dayLabel,
                tooltipLabel: dayLabel,
                count: energyCount,
                date: group.date,
                displayDate: group.displayDate
            };
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupEnergyFrequencyByWeek(entries, energyLevels) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        const sorted = Object.values(weekGroups).map(group => {
            const energyCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedEnergyLevel(e, energyLevels) ? 1 : 0);
            }, 0);
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const fullLabel = formatWeekLabel(group.weekStart, weekEnd, 'full');
            return {
                label: formatWeekLabel(group.weekStart, weekEnd, selectedTimeRange),
                tooltipLabel: fullLabel,
                count: energyCount,
                startDate: group.weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                month: group.weekStart.getMonth()
            };
        }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        
        // For 90 days and past year, only show month label on first occurrence of each month
        if (selectedTimeRange === '90' || selectedTimeRange === '365') {
            let lastMonth = -1;
            return sorted.map(bar => {
                if (bar.month === lastMonth) {
                    return { ...bar, label: '' };
                }
                lastMonth = bar.month;
                return bar;
            });
        }
        
        return sorted;
    }
    
    function groupEnergyFrequencyByMonth(entries, energyLevels) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const energyCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedEnergyLevel(e, energyLevels) ? 1 : 0);
            }, 0);
            const monthDate = new Date(group.year, group.month, 1);
            const monthLabel = formatMonthLabel(monthDate, selectedTimeRange);
            return {
                label: monthLabel,
                tooltipLabel: monthLabel,
                count: energyCount,
                year: group.year,
                month: group.month
            };
        }).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });
    }
    
    function groupAverageEnergyByTimeRange(data, timeRange) {
        if (!data || data.length === 0) return [];
        
        const sorted = sortEntries(data);
        
        if (timeRange === '30') {
            return groupAverageEnergyByDay(sorted);
        } else if (timeRange === '90' || timeRange === '365') {
            return groupAverageEnergyByWeek(sorted);
        } else {
            return groupAverageEnergyByMonth(sorted);
        }
    }
    
    function groupAverageEnergyByDay(entries) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: [],
                    displayDate: entry.displayDate || new Date(date).toDateString()
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            const count = energyEntries.length;
            const averageValue = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const dayLabel = formatDayLabel(group.date);
            return {
                label: dayLabel,
                tooltipLabel: dayLabel,
                count: count,
                averageValue: averageValue,
                date: group.date,
                displayDate: group.displayDate
            };
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupAverageEnergyByWeek(entries) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        const sorted = Object.values(weekGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            const count = energyEntries.length;
            const averageValue = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const fullLabel = formatWeekLabel(group.weekStart, weekEnd, 'full');
            return {
                label: formatWeekLabel(group.weekStart, weekEnd, selectedTimeRange),
                tooltipLabel: fullLabel,
                count: count,
                averageValue: averageValue,
                startDate: group.weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                month: group.weekStart.getMonth()
            };
        }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        
        // For 90 days and past year, only show month label on first occurrence of each month
        if (selectedTimeRange === '90' || selectedTimeRange === '365') {
            let lastMonth = -1;
            return sorted.map(bar => {
                if (bar.month === lastMonth) {
                    return { ...bar, label: '' };
                }
                lastMonth = bar.month;
                return bar;
            });
        }
        
        return sorted;
    }
    
    function groupAverageEnergyByMonth(entries) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const energyEntries = group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            const count = energyEntries.length;
            const averageValue = energyEntries.length > 0 
                ? energyEntries.reduce((sum, e) => sum + e.energyLevel, 0) / energyEntries.length 
                : 0;
            const monthDate = new Date(group.year, group.month, 1);
            const monthLabel = formatMonthLabel(monthDate, selectedTimeRange);
            return {
                label: monthLabel,
                tooltipLabel: monthLabel,
                count: count,
                averageValue: averageValue,
                year: group.year,
                month: group.month
            };
        }).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });
    }
    
    function updateBarChart() {
        groupedBarData = groupDataByTimeRange(filteredData, selectedTimeRange);
        groupedEnergyBarData = groupDataByTimeRangeForEnergy(filteredData, selectedTimeRange);
        // Reset clicked bar when time range changes
        clickedBarIndex = null;
        clickedChartType = null;
        expandedNotesId = null;
    }
    
    $: updateBarChart();
    
    // Frequency Analysis reactive statements
    $: {
        // Clear individual selections when average is enabled for chart #2
        if (showAverageEnergy2 && selectedEnergyLevelsForFrequency2.length > 0) {
            selectedEnergyLevelsForFrequency2 = [];
        }
    }
    
    $: {
        // Mood frequency data for chart #2
        if (filteredData && selectedTimeRange && selectedMoodsForFrequency2 && selectedMoodsForFrequency2.length > 0) {
            groupedMoodFrequencyData2 = groupMoodFrequencyByTimeRange(filteredData, selectedTimeRange, selectedMoodsForFrequency2);
        } else {
            groupedMoodFrequencyData2 = [];
        }
    }
    
    $: {
        // Energy frequency data for chart #2
        if (filteredData && selectedTimeRange && (showAverageEnergy2 || (selectedEnergyLevelsForFrequency2 && selectedEnergyLevelsForFrequency2.length > 0))) {
            if (showAverageEnergy2) {
                groupedEnergyFrequencyData2 = groupAverageEnergyByTimeRange(filteredData, selectedTimeRange);
            } else {
                groupedEnergyFrequencyData2 = groupEnergyFrequencyByTimeRange(filteredData, selectedTimeRange, selectedEnergyLevelsForFrequency2);
            }
        } else {
            groupedEnergyFrequencyData2 = [];
        }
    }
    
    $: maxMoodFrequencyCount2 = groupedMoodFrequencyData2.length > 0 
        ? Math.max(...groupedMoodFrequencyData2.map(bar => bar.count), 1) 
        : 1;
    
    $: maxEnergyFrequencyCount2 = groupedEnergyFrequencyData2.length > 0 
        ? (showAverageEnergy2 
            ? 10 // Average energy is on 0-10 scale
            : Math.max(...groupedEnergyFrequencyData2.map(bar => bar.count), 1))
        : 1;
    
    // For average energy, normalize to 0-10 scale, for frequency counts use the max count
    $: maxCombinedFrequencyCount2 = showAverageEnergy2 
        ? Math.max(maxMoodFrequencyCount2, 10, 1) // Average energy is on 0-10 scale
        : Math.max(maxMoodFrequencyCount2, maxEnergyFrequencyCount2, 1);
    
    // Align energy data with mood data for chart #2 (for same time periods)
    function alignEnergyDataWithMoodData2(moodData, energyData) {
        if (!moodData || moodData.length === 0) {
            // If no mood data, return energy data as-is
            return energyData || [];
        }
        if (!energyData || energyData.length === 0) {
            // Return mood data structure with zero counts to preserve labels
            return moodData.map(moodBar => ({
                ...moodBar,
                count: 0,
                averageValue: 0
            }));
        }
        
        const energyMap = new Map();
        energyData.forEach(item => {
            const key = item.date || item.startDate || `${item.year}-${item.month}`;
            energyMap.set(key, item);
        });
        
        return moodData.map(moodBar => {
            const key = moodBar.date || moodBar.startDate || `${moodBar.year}-${moodBar.month}`;
            const energyBar = energyMap.get(key);
            if (energyBar) {
                // Preserve mood bar's label info but use energy bar's count/averageValue
                return {
                    ...moodBar,
                    count: energyBar.count || 0,
                    averageValue: energyBar.averageValue !== undefined ? energyBar.averageValue : 0
                };
            } else {
                // No matching energy data, preserve mood bar structure with zero values
                return {
                    ...moodBar,
                    count: 0,
                    averageValue: 0
                };
            }
        });
    }
    
    // Align mood data with energy data for chart #2 (when only energy is selected)
    function alignMoodDataWithEnergyData2(moodData, energyData) {
        if (!energyData || energyData.length === 0) {
            return moodData || [];
        }
        if (!moodData || moodData.length === 0) {
            // Return energy data structure with zero counts to preserve labels
            return energyData.map(energyBar => ({
                ...energyBar,
                count: 0
            }));
        }
        
        const moodMap = new Map();
        moodData.forEach(item => {
            const key = item.date || item.startDate || `${item.year}-${item.month}`;
            moodMap.set(key, item);
        });
        
        return energyData.map(energyBar => {
            const key = energyBar.date || energyBar.startDate || `${energyBar.year}-${energyBar.month}`;
            const moodBar = moodMap.get(key);
            if (moodBar) {
                // Preserve energy bar's label info but use mood bar's count
                return {
                    ...energyBar,
                    count: moodBar.count || 0
                };
            } else {
                // No matching mood data, preserve energy bar structure with zero count
                return {
                    ...energyBar,
                    count: 0
                };
            }
        });
    }
    
    $: alignedEnergyFrequencyData2 = (() => {
        if (groupedMoodFrequencyData2.length > 0 && groupedEnergyFrequencyData2.length > 0) {
            return alignEnergyDataWithMoodData2(groupedMoodFrequencyData2, groupedEnergyFrequencyData2);
        } else if (groupedEnergyFrequencyData2.length > 0 && groupedMoodFrequencyData2.length === 0) {
            return groupedEnergyFrequencyData2;
        } else {
            return [];
        }
    })();
    
    $: alignedMoodFrequencyData2 = (() => {
        if (groupedMoodFrequencyData2.length > 0 && groupedEnergyFrequencyData2.length > 0) {
            return groupedMoodFrequencyData2;
        } else if (groupedMoodFrequencyData2.length > 0 && groupedEnergyFrequencyData2.length === 0) {
            return groupedMoodFrequencyData2;
        } else {
            return [];
        }
    })();
    
    // Get the maximum data length for chart #2 - use the actual aligned data lengths
    $: maxDataLength2 = Math.max(
        alignedMoodFrequencyData2.length,
        alignedEnergyFrequencyData2.length
    );
    
    function groupMoodFrequencyByTimeRange(data, timeRange, moods) {
        if (!data || data.length === 0 || !moods || moods.length === 0) return [];
        
        const sorted = sortEntries(data);
        
        if (timeRange === '30') {
            return groupMoodFrequencyByDay(sorted, moods);
        } else if (timeRange === '90' || timeRange === '365') {
            return groupMoodFrequencyByWeek(sorted, moods);
        } else {
            return groupMoodFrequencyByMonth(sorted, moods);
        }
    }
    
    function hasAnySelectedMood(entry, selectedMoods) {
        if (!entry.moods || !Array.isArray(entry.moods)) return false;
        return selectedMoods.some(mood => entry.moods.includes(mood));
    }
    
    function groupMoodFrequencyByDay(entries, moods) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: [],
                    displayDate: entry.displayDate || new Date(date).toDateString()
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const moodCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedMood(e, moods) ? 1 : 0);
            }, 0);
            const dayLabel = formatDayLabel(group.date);
            return {
                label: dayLabel,
                tooltipLabel: dayLabel,
                count: moodCount,
                date: group.date,
                displayDate: group.displayDate,
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupMoodFrequencyByWeek(entries, moods) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        const sorted = Object.values(weekGroups).map(group => {
            const moodCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedMood(e, moods) ? 1 : 0);
            }, 0);
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            const fullLabel = formatWeekLabel(group.weekStart, weekEnd, 'full');
            return {
                label: formatWeekLabel(group.weekStart, weekEnd, selectedTimeRange),
                tooltipLabel: fullLabel,
                count: moodCount,
                startDate: group.weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                month: group.weekStart.getMonth(),
                entries: group.entries
            };
        }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        
        // For 90 days and past year, only show month label on first occurrence of each month
        if (selectedTimeRange === '90' || selectedTimeRange === '365') {
            let lastMonth = -1;
            return sorted.map(bar => {
                if (bar.month === lastMonth) {
                    return { ...bar, label: '' };
                }
                lastMonth = bar.month;
                return bar;
            });
        }
        
        return sorted;
    }
    
    function groupMoodFrequencyByMonth(entries, moods) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const moodCount = group.entries.reduce((count, e) => {
                return count + (hasAnySelectedMood(e, moods) ? 1 : 0);
            }, 0);
            const monthDate = new Date(group.year, group.month, 1);
            const monthLabel = formatMonthLabel(monthDate, selectedTimeRange);
            return {
                label: monthLabel,
                tooltipLabel: monthLabel,
                count: moodCount,
                year: group.year,
                month: group.month,
                entries: group.entries
            };
        }).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });
    }
    
    function handleBarClick(index, chartType) {
        // Only allow clicking for daily/weekly grouped views (30, 90, 365)
        if (selectedTimeRange === '30' || selectedTimeRange === '90' || selectedTimeRange === '365') {
            if (clickedBarIndex === index && clickedChartType === chartType) {
                // Toggle off if clicking the same bar
                clickedBarIndex = null;
                clickedChartType = null;
            } else {
                clickedBarIndex = index;
                clickedChartType = chartType;
            }
        }
    }
    
    function formatTimeLabel(time) {
        return time.charAt(0).toUpperCase() + time.slice(1);
    }
    
    function formatMoods(moods) {
        if (!moods || moods.length === 0) return 'None';
        return moods.map(mood => mood.charAt(0).toUpperCase() + mood.slice(1)).join(', ');
    }
    
    function groupEntriesByDate(entries) {
        const grouped = {};
        entries.forEach(entry => {
            const dateKey = entry.date;
            if (!grouped[dateKey]) {
                grouped[dateKey] = [];
            }
            grouped[dateKey].push(entry);
        });
        return grouped;
    }
    
    // Make grouping options reactive - inline logic to ensure reactivity
    $: groupingOptions = (() => {
        if (selectedTimeRange === 'all') {
            return [
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' }
            ];
        } else if (selectedTimeRange === '30') {
            return [
                { value: 'individual', label: 'Individual' },
                { value: 'rolling3', label: '3-Entry Average' }
            ];
        } else if (selectedTimeRange === '90') {
            return [
                { value: 'daily', label: 'Daily' },
                { value: 'rolling3day', label: '3-Day Average' }
            ];
        } else if (selectedTimeRange === '365') {
            return [
                { value: 'weekly', label: 'Weekly' },
                { value: 'rolling7day', label: '7-Day Average' }
            ];
        }
        return [];
    })();
    
    // Track previous time range to force reset when it changes
    let previousTimeRange = selectedTimeRange;
    $: {
        if (selectedTimeRange !== previousTimeRange) {
            previousTimeRange = selectedTimeRange;
            const options = groupingOptions;
            if (options && options.length > 0) {
                lineGraphGrouping = options[0].value;
            }
        }
    }
    
    function calculateRollingAverage3Entries(entries) {
        const sorted = sortEntries(entries);
        const points = sorted.map((entry, index) => {
            const value = lineGraphDataType === 'mood' ? entry.averageValue : entry.energyLevel;
            if (value === null || value === undefined) return null;
            return {
                y: value,
                date: entry.date,
                time: entry.time,
                index: index
            };
        }).filter(point => point !== null);
        
        // Calculate 3-entry rolling average
        const rollingAvg = points.map((point, index) => {
            const start = Math.max(0, index - 1);
            const end = Math.min(points.length - 1, index + 1);
            const window = points.slice(start, end + 1);
            const avg = window.reduce((sum, p) => sum + p.y, 0) / window.length;
            
            return {
                x: index,
                y: avg,
                date: point.date,
                label: `${formatDayLabel(point.date)} ${formatTimeLabel(point.time)}`
            };
        });
        
        return rollingAvg;
    }
    
    function calculateRollingAverage3Days(dailyData) {
        return dailyData.map((day, index) => {
            const start = Math.max(0, index - 1);
            const end = Math.min(dailyData.length - 1, index + 1);
            const window = dailyData.slice(start, end + 1);
            const avg = window.reduce((sum, d) => sum + d.y, 0) / window.length;
            
            return {
                x: index,
                y: avg,
                date: day.date,
                label: day.label
            };
        });
    }
    
    function calculateRollingAverage7Days(dailyData) {
        return dailyData.map((day, index) => {
            const start = Math.max(0, index - 3);
            const end = Math.min(dailyData.length - 1, index + 3);
            const window = dailyData.slice(start, end + 1);
            const avg = window.reduce((sum, d) => sum + d.y, 0) / window.length;
            
            return {
                x: index,
                y: avg,
                date: day.date,
                label: day.label
            };
        });
    }
    
    function groupLineGraphByMonth(entries) {
        const monthGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthGroups[monthKey]) {
                monthGroups[monthKey] = {
                    year: date.getFullYear(),
                    month: date.getMonth(),
                    entries: []
                };
            }
            monthGroups[monthKey].entries.push(entry);
        });
        
        return Object.values(monthGroups).map(group => {
            const relevantEntries = lineGraphDataType === 'mood' 
                ? group.entries.filter(e => e.averageValue !== null && e.averageValue !== undefined)
                : group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            
            if (relevantEntries.length === 0) return null;
            
            const sum = relevantEntries.reduce((acc, e) => {
                return acc + (lineGraphDataType === 'mood' ? e.averageValue : e.energyLevel);
            }, 0);
            const avg = sum / relevantEntries.length;
            
            const monthDate = new Date(group.year, group.month, 1);
            
            return {
                y: avg,
                date: monthDate.toISOString().split('T')[0],
                label: formatMonthLabel(monthDate, selectedTimeRange)
            };
        }).filter(item => item !== null).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function prepareLineGraphData() {
        if (!filteredData || filteredData.length === 0) return { points: [], min: 0, max: 10 };
        
        let groupedData = [];
        
        // Group data based on time range and grouping option
        if (selectedTimeRange === 'all') {
            if (lineGraphGrouping === 'monthly') {
                groupedData = groupLineGraphByMonth(filteredData);
            } else {
                // Default to weekly
                groupedData = groupLineGraphByWeek(filteredData);
            }
        } else if (selectedTimeRange === '30') {
            if (lineGraphGrouping === 'rolling3') {
                groupedData = calculateRollingAverage3Entries(filteredData);
            } else if (lineGraphGrouping === 'individual') {
                // Individual entries
                const sorted = sortEntries(filteredData);
                groupedData = sorted.map((entry, index) => {
                    const value = lineGraphDataType === 'mood' ? entry.averageValue : entry.energyLevel;
                    if (value === null || value === undefined) return null;
                    return {
                        x: index,
                        y: value,
                        date: entry.date,
                        time: entry.time,
                        label: `${formatDayLabel(entry.date)} ${formatTimeLabel(entry.time)}`
                    };
                }).filter(point => point !== null);
            } else {
                // Fallback to individual if grouping is not set correctly
                const sorted = sortEntries(filteredData);
                groupedData = sorted.map((entry, index) => {
                    const value = lineGraphDataType === 'mood' ? entry.averageValue : entry.energyLevel;
                    if (value === null || value === undefined) return null;
                    return {
                        x: index,
                        y: value,
                        date: entry.date,
                        time: entry.time,
                        label: `${formatDayLabel(entry.date)} ${formatTimeLabel(entry.time)}`
                    };
                }).filter(point => point !== null);
            }
        } else if (selectedTimeRange === '90') {
            const dailyData = groupLineGraphByDay(filteredData);
            if (lineGraphGrouping === 'rolling3day') {
                groupedData = calculateRollingAverage3Days(dailyData);
            } else if (lineGraphGrouping === 'daily') {
                // Daily grouping
                groupedData = dailyData.map((day, index) => ({
                    x: index,
                    y: day.y,
                    date: day.date,
                    label: day.label
                }));
            } else {
                // Fallback to daily if grouping is not set correctly
                groupedData = dailyData.map((day, index) => ({
                    x: index,
                    y: day.y,
                    date: day.date,
                    label: day.label
                }));
            }
        } else if (selectedTimeRange === '365') {
            if (lineGraphGrouping === 'rolling7day') {
                // Daily with 7-day rolling average
                const dailyData = groupLineGraphByDay(filteredData);
                groupedData = calculateRollingAverage7Days(dailyData);
            } else {
                // Default to weekly
                groupedData = groupLineGraphByWeek(filteredData);
            }
        }
        
        if (groupedData.length === 0) return { points: [], min: 0, max: 10 };
        
        // Map to points with x index (if not already set)
        const points = groupedData.map((item, index) => ({
            x: item.x !== undefined ? item.x : index,
            y: item.y,
            date: item.date,
            label: item.label
        }));
        
        // Always use 0-10 range for Y-axis
        return {
            points,
            min: 0,
            max: 10
        };
    }
    
    function groupLineGraphByDay(entries) {
        const dayGroups = {};
        
        entries.forEach(entry => {
            const date = entry.date;
            if (!dayGroups[date]) {
                dayGroups[date] = {
                    date: date,
                    entries: []
                };
            }
            dayGroups[date].entries.push(entry);
        });
        
        return Object.values(dayGroups).map(group => {
            const relevantEntries = lineGraphDataType === 'mood' 
                ? group.entries.filter(e => e.averageValue !== null && e.averageValue !== undefined)
                : group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            
            if (relevantEntries.length === 0) return null;
            
            const sum = relevantEntries.reduce((acc, e) => {
                return acc + (lineGraphDataType === 'mood' ? e.averageValue : e.energyLevel);
            }, 0);
            const avg = sum / relevantEntries.length;
            
            return {
                y: avg,
                date: group.date,
                label: formatDayLabel(group.date)
            };
        }).filter(item => item !== null).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    function groupLineGraphByWeek(entries) {
        const weekGroups = {};
        
        entries.forEach(entry => {
            const date = new Date(entry.date);
            const weekStart = getWeekStart(date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weekGroups[weekKey]) {
                weekGroups[weekKey] = {
                    weekStart: weekStart,
                    entries: []
                };
            }
            weekGroups[weekKey].entries.push(entry);
        });
        
        return Object.values(weekGroups).map(group => {
            const relevantEntries = lineGraphDataType === 'mood' 
                ? group.entries.filter(e => e.averageValue !== null && e.averageValue !== undefined)
                : group.entries.filter(e => e.energyLevel !== null && e.energyLevel !== undefined);
            
            if (relevantEntries.length === 0) return null;
            
            const sum = relevantEntries.reduce((acc, e) => {
                return acc + (lineGraphDataType === 'mood' ? e.averageValue : e.energyLevel);
            }, 0);
            const avg = sum / relevantEntries.length;
            
            const weekEnd = new Date(group.weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            
            return {
                y: avg,
                date: group.weekStart.toISOString().split('T')[0],
                label: formatWeekLabel(group.weekStart, weekEnd, 'full')
            };
        }).filter(item => item !== null).sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    
    $: {
        if (filteredData && lineGraphDataType && selectedTimeRange && lineGraphGrouping) {
            lineGraphData = prepareLineGraphData();
        } else {
            lineGraphData = { points: [], min: 0, max: 10 };
        }
    }
    
    function updateMoodChart() {
        if (filteredData.length === 0) {
            moodChartStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
            moodAverage = '0';
            return;
        }
        
        const sum = filteredData.reduce((acc, entry) => acc + entry.averageValue, 0);
        const average = sum / filteredData.length;
        const percentage = (average / 10) * 100;
        const color = getColorFromValue(average);
        

        moodChartStyle = `conic-gradient(from 0deg, ${color} 0deg, ${color} ${percentage * 3.6}deg, #e2e8f0 ${percentage * 3.6}deg)`;
        moodAverage = average.toFixed(1);
    }
    
    function updateEnergyChart() {
        const energyData = filteredData.filter(entry => entry.energyLevel !== undefined && entry.energyLevel !== null);
        
        if (energyData.length === 0) {
            energyChartStyle = 'conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg)';
            energyAverage = '0';
            return;
        }
        
        const sum = energyData.reduce((acc, entry) => acc + entry.energyLevel, 0);
        const average = sum / energyData.length;
        const percentage = (average / 10) * 100;
        const color = getColorFromValue(average);
        

        energyChartStyle = `conic-gradient(from 0deg, ${color} 0deg, ${color} ${percentage * 3.6}deg, #e2e8f0 ${percentage * 3.6}deg)`;
        energyAverage = average.toFixed(1);
    }
    
    function handleLineGraphMouseMove(event) {
        if (!lineGraphData || !lineGraphData.points || lineGraphData.points.length === 0) return;
        
        const svg = event.currentTarget;
        const rect = svg.getBoundingClientRect();
        const pointCount = lineGraphData.points.length;
        const xStep = pointCount > 1 ? 800 / (pointCount - 1) : 0;
        
        // Get mouse position relative to SVG viewBox
        const svgPoint = svg.createSVGPoint();
        svgPoint.x = event.clientX;
        svgPoint.y = event.clientY;
        const ctm = svg.getScreenCTM();
        if (ctm) {
            svgPoint.x = (svgPoint.x - rect.left) / (rect.width / 800);
            svgPoint.y = (svgPoint.y - rect.top) / (rect.height / 300);
        } else {
            svgPoint.x = ((event.clientX - rect.left) / rect.width) * 800;
            svgPoint.y = ((event.clientY - rect.top) / rect.height) * 300;
        }
        
        // Find nearest point
        let nearestIndex = 0;
        let minDistance = Infinity;
        
        lineGraphData.points.forEach((point, index) => {
            const pointX = pointCount > 1 ? (index * xStep) : 400;
            const distance = Math.abs(svgPoint.x - pointX);
            if (distance < minDistance) {
                minDistance = distance;
                nearestIndex = index;
            }
        });
        
        hoveredPointIndex = nearestIndex;
        const nearestPoint = lineGraphData.points[nearestIndex];
        const pointX = pointCount > 1 ? (nearestIndex * xStep) : 400;
        hoverX = pointX;
        
        // Calculate tooltip position (relative to container, not SVG)
        tooltipX = event.clientX - rect.left;
        // On mobile, position above the graph; on desktop, above cursor
        const isMobile = window.innerWidth <= 768;
        tooltipY = isMobile ? 10 : (event.clientY - rect.top - 60); // Above graph on mobile, above cursor on desktop
    }
    
    function handleLineGraphMouseLeave() {
        hoveredPointIndex = null;
        hoverX = null;
    }
    
    function handleFrequencyChart2MouseMove(event) {
        const container = event.currentTarget;
        const rect = container.getBoundingClientRect();
        
        const barCount = maxDataLength2;
        if (barCount === 0) return;
        
        const mouseX = event.clientX - rect.left;
        const containerWidth = rect.width;
        const barWidth = containerWidth / barCount;
        const hoveredIndex = Math.min(Math.floor(mouseX / barWidth), barCount - 1);
        
        frequency2HoveredIndex = hoveredIndex;
        
        // Calculate hover line X position (center of the bar)
        const barCenterX = (hoveredIndex + 0.5) * barWidth;
        frequency2HoverX = barCenterX;
        
        // Calculate tooltip position (centered on the hover line, relative to container)
        const isMobile = window.innerWidth <= 768;
        const containerParent = container.closest('.bar-chart-container');
        if (containerParent) {
            const parentRect = containerParent.getBoundingClientRect();
            frequency2TooltipX = barCenterX;
            // On mobile, position above the graph; on desktop, above cursor
            frequency2TooltipY = isMobile ? 10 : (event.clientY - parentRect.top - 60);
        } else {
            frequency2TooltipX = barCenterX;
            frequency2TooltipY = isMobile ? 10 : (event.clientY - rect.top - 60);
        }
    }
    
    function handleFrequencyChart2MouseLeave() {
        frequency2HoveredIndex = null;
        frequency2HoverX = null;
    }
</script>

<div class="screen">

    <h1>Wellness Overview</h1>
    
    <div class="time-range-filters">
        <button 
            class="filter-btn"
            class:active={selectedTimeRange === 'all'}
            on:click={() => setTimeRange('all')}
        >
            All Time
        </button>
        <button 
            class="filter-btn"
            class:active={selectedTimeRange === '30'}
            on:click={() => setTimeRange('30')}
        >
            Past 30 Days
        </button>
        <button 
            class="filter-btn"
            class:active={selectedTimeRange === '90'}
            on:click={() => setTimeRange('90')}
        >
            Past 90 Days
        </button>
        <button 
            class="filter-btn"
            class:active={selectedTimeRange === '365'}
            on:click={() => setTimeRange('365')}
        >
            Past Year
        </button>
    </div>
    
    <div class="chart-container">

        <div id="mood-chart" class="mood-chart">
            <h2 class="chart-title">Mood Scores</h2>
            <div class="chart-circle">
                <div class="chart-fill" style="background: {moodChartStyle}"></div>
                <div class="chart-center">

                    <span>{moodAverage}</span>
                    <span class="chart-label">Average</span>
                </div>
            </div>
        </div>

        <div id="energy-chart" class="mood-chart">
            <h2 class="chart-title">Energy Scores</h2>
            <div class="chart-circle">
                <div class="chart-fill" style="background: {energyChartStyle}"></div>
                <div class="chart-center">

                    <span>{energyAverage}</span>
                    <span class="chart-label">Average</span>
                </div>
            </div>
        </div>
    </div>

    
    <div class="line-graph-section">
        <h2>Wellness Trends</h2>
        {#if !lineGraphData || !lineGraphData.points || lineGraphData.points.length === 0}
            <div class="line-graph-empty">No {lineGraphDataType} data to display</div>
        {:else}
            <div class="line-graph-container">
                <div class="line-graph-header">
                    <select bind:value={lineGraphDataType} class="line-graph-select">
                        <option value="mood">Mood</option>
                        <option value="energy">Energy</option>
                    </select>
                </div>
                {#key selectedTimeRange}
                    {#if groupingOptions && groupingOptions.length > 1}
                        <div class="line-graph-grouping">
                            <select bind:value={lineGraphGrouping} class="line-graph-select">
                                {#each groupingOptions as option}
                                    <option value={option.value}>{option.label}</option>
                                {/each}
                            </select>
                        </div>
                    {/if}
                {/key}
                <div class="line-graph-wrapper">
                    <svg 
                        class="line-graph-svg" 
                        viewBox="0 0 800 300" 
                        preserveAspectRatio="none"
                        role="img"
                        aria-label="Wellness trend line graph"
                        on:mousemove={handleLineGraphMouseMove}
                        on:mouseleave={handleLineGraphMouseLeave}
                    >
                        <!-- Line path -->
                        {#if lineGraphData && lineGraphData.points && lineGraphData.points.length > 0}
                            {@const pointCount = lineGraphData.points.length}
                            {@const xStep = pointCount > 1 ? 800 / (pointCount - 1) : 0}
                            {@const pathData = lineGraphData.points.map((point, index) => {
                                const x = pointCount > 1 ? (index * xStep) : 400;
                                // Y-axis: 0 at bottom (270), 10 at top (30), always 0-10 range
                                const normalizedY = point.y / 10;
                                const y = 270 - (normalizedY * 240);
                                return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                            }).join(' ')}
                            <path 
                                d={pathData} 
                                class="line-path"
                                fill="none"
                                stroke="#3d9b85"
                                stroke-width="2"
                            />
                            
                            <!-- Hover vertical line -->
                            {#if hoverX !== null}
                                <line
                                    x1={hoverX}
                                    y1="30"
                                    x2={hoverX}
                                    y2="270"
                                    class="hover-line"
                                    stroke="#a0aec0"
                                    stroke-width="1"
                                    stroke-dasharray="4,4"
                                />
                            {/if}
                            
                            <!-- Data points -->
                            {#each lineGraphData.points as point, index}
                                {@const pointCount = lineGraphData.points.length}
                                {@const xStep = pointCount > 1 ? 800 / (pointCount - 1) : 0}
                                {@const x = pointCount > 1 ? (index * xStep) : 400}
                                {@const normalizedY = point.y / 10}
                                {@const y = 270 - (normalizedY * 240)}
                                <circle 
                                    cx={x} 
                                    cy={y} 
                                    r={hoveredPointIndex === index ? 6 : 4} 
                                    class="data-point"
                                    class:highlighted={hoveredPointIndex === index}
                                    fill="#3d9b85"
                                />
                            {/each}
                        {/if}
                    </svg>
                    
                    <!-- X-axis labels -->
                    {#if lineGraphData && lineGraphData.points && lineGraphData.points.length > 0}
                        {@const pointCount = lineGraphData.points.length}
                        {@const xStep = pointCount > 1 ? 800 / (pointCount - 1) : 0}
                        {@const labelsToShow = (() => {
                            const labels = [];
                            let lastMonth = -1;
                            
                            lineGraphData.points.forEach((point, index) => {
                                const x = pointCount > 1 ? (index * xStep) : 400;
                                const xPercent = (x / 800) * 100;
                                let shouldShow = false;
                                let labelText = '';
                                
                                if (selectedTimeRange === '90' || selectedTimeRange === '365' || selectedTimeRange === 'all') {
                                    // Show month on first occurrence of each month
                                    if (point.date) {
                                        const pointDate = new Date(point.date);
                                        if (!isNaN(pointDate.getTime())) {
                                            const month = pointDate.getMonth();
                                            if (month !== lastMonth) {
                                                shouldShow = true;
                                                labelText = formatMonthLabel(pointDate, selectedTimeRange);
                                                lastMonth = month;
                                            }
                                        }
                                    }
                                }
                                // 30 day: no labels
                                
                                if (shouldShow && labelText) {
                                    labels.push({ xPercent, label: labelText });
                                }
                            });
                            
                            return labels;
                        })()}
                        <div class="line-graph-labels">
                            {#each labelsToShow as label}
                                <div 
                                    class="x-axis-label"
                                    style="left: {label.xPercent}%;"
                                >
                                    {label.label}
                                </div>
                            {/each}
                        </div>
                    {/if}
                </div>
                
                <!-- Tooltip -->
                {#if hoveredPointIndex !== null && lineGraphData && lineGraphData.points && lineGraphData.points[hoveredPointIndex]}
                    {@const hoveredPoint = lineGraphData.points[hoveredPointIndex]}
                    <div 
                        class="line-graph-tooltip"
                        style="left: {tooltipX}px; top: {tooltipY}px;"
                    >
                        <div class="tooltip-label">{hoveredPoint.label || hoveredPoint.date}</div>
                        <div class="tooltip-value">
                            {lineGraphDataType === 'mood' ? 'Mood' : 'Energy'}: {hoveredPoint.y.toFixed(1)}
                        </div>
                    </div>
                {/if}
            </div>
        {/if}
    </div>
    
    <div class="bar-chart-section">
        <h2>Mood Score History</h2>
        {#if groupedBarData.length === 0}
            <div class="bar-chart-empty">No mood data to display</div>
        {:else}
            <div class="bar-chart-wrapper" class:scrollable={groupedBarData.length > 60} class:day-labels={selectedTimeRange === '30'}>
                <div class="bar-chart-container">
                    <div class="bar-chart-area">
                        <div class="bars-container">
                            {#each groupedBarData as bar, index}
                                {@const barHeight = (bar.averageValue / 10) * 300}
                                {@const barColor = getColorFromValue(bar.averageValue)}
                                {@const isClickable = (selectedTimeRange === '30' || selectedTimeRange === '90' || selectedTimeRange === '365')}
                                <div 
                                    class="bar-wrapper"
                                    class:hovered={hoveredBarIndex === index}
                                    class:clicked={clickedBarIndex === index && clickedChartType === 'mood'}
                                    class:clickable={isClickable}
                                    role={isClickable ? "button" : "presentation"}
                                    {...(isClickable ? { tabindex: 0 } : {})}
                                    on:mouseenter={() => hoveredBarIndex = index}
                                    on:mouseleave={() => hoveredBarIndex = null}
                                    on:click={() => handleBarClick(index, 'mood')}
                                    on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleBarClick(index, 'mood'); } }}
                                >
                                    <div 
                                        class="bar"
                                        style="height: {barHeight}px; background-color: {barColor};"
                                        title="{(bar.tooltipLabel || bar.label)}: {bar.averageValue.toFixed(1)} ({bar.entryCount} {bar.entryCount === 1 ? 'entry' : 'entries'})"
                                    ></div>
                                    <div class="x-axis-label" class:lowered={selectedTimeRange === '30'}>{bar.label}</div>
                                    {#if hoveredBarIndex === index}
                                        <div class="bar-tooltip">
                                            <div class="tooltip-label">{bar.tooltipLabel || bar.label}</div>
                                            <div class="tooltip-value">Average: {bar.averageValue.toFixed(1)}</div>
                                            <div class="tooltip-count">{bar.entryCount} {bar.entryCount === 1 ? 'entry' : 'entries'}</div>
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    </div>
                </div>
            </div>
        {/if}
    </div>
    
    <div class="bar-chart-section">
        <h2>Energy Score History</h2>
        {#if groupedEnergyBarData.length === 0}
            <div class="bar-chart-empty">No energy data to display</div>
        {:else}
            <div class="bar-chart-wrapper" class:scrollable={groupedEnergyBarData.length > 60} class:day-labels={selectedTimeRange === '30'}>
                <div class="bar-chart-container">
                    <div class="bar-chart-area">
                        <div class="bars-container">
                            {#each groupedEnergyBarData as bar, index}
                                {@const barHeight = (bar.averageValue / 10) * 300}
                                {@const barColor = getColorFromValue(bar.averageValue)}
                                {@const isClickable = (selectedTimeRange === '30' || selectedTimeRange === '90' || selectedTimeRange === '365')}
                                <div 
                                    class="bar-wrapper"
                                    class:hovered={hoveredEnergyBarIndex === index}
                                    class:clicked={clickedBarIndex === index && clickedChartType === 'energy'}
                                    class:clickable={isClickable}
                                    role={isClickable ? "button" : "presentation"}
                                    {...(isClickable ? { tabindex: 0 } : {})}
                                    on:mouseenter={() => hoveredEnergyBarIndex = index}
                                    on:mouseleave={() => hoveredEnergyBarIndex = null}
                                    on:click={() => handleBarClick(index, 'energy')}
                                    on:keydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleBarClick(index, 'energy'); } }}
                                >
                                    <div 
                                        class="bar"
                                        style="height: {barHeight}px; background-color: {barColor};"
                                        title="{(bar.tooltipLabel || bar.label)}: {bar.averageValue.toFixed(1)} ({bar.entryCount} {bar.entryCount === 1 ? 'entry' : 'entries'})"
                                    ></div>
                                    <div class="x-axis-label" class:lowered={selectedTimeRange === '30'}>{bar.label}</div>
                                    {#if hoveredEnergyBarIndex === index}
                                        <div class="bar-tooltip">
                                            <div class="tooltip-label">{bar.tooltipLabel || bar.label}</div>
                                            <div class="tooltip-value">Average: {bar.averageValue.toFixed(1)}</div>
                                            <div class="tooltip-count">{bar.entryCount} {bar.entryCount === 1 ? 'entry' : 'entries'}</div>
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    </div>
                </div>
            </div>
        {/if}
    </div>
    
    {#if clickedBarIndex !== null && clickedChartType}
        {@const selectedBar = clickedChartType === 'mood' 
            ? (groupedBarData[clickedBarIndex] || null)
            : (groupedEnergyBarData[clickedBarIndex] || null)}
        {#if selectedBar && selectedBar.entries}
            {@const sortedEntries = sortEntries(selectedBar.entries)}
            {@const entriesByDate = groupEntriesByDate(sortedEntries)}
            <div class="bar-detail-container">
                <div class="detail-header">
                    <h3>{formatFullMonthLabel(selectedBar.tooltipLabel || selectedBar.label)}</h3>
                    <button class="close-detail" on:click={() => { clickedBarIndex = null; clickedChartType = null; expandedNotesId = null; }}>×</button>
                </div>
                <div class="detail-content">
                    {#each Object.entries(entriesByDate) as [dateKey, dayEntries]}
                        <div class="detail-day">
                            <div class="day-header">
                                <span class="day-date">{dayEntries[0].displayDate || new Date(dayEntries[0].date).toDateString()}</span>
                            </div>
                            <div class="day-entries">
                                {#each dayEntries as entry}
                                    <div class="day-entry-wrapper">
                                        <div class="day-entry">
                                            <span class="entry-time">{formatTimeLabel(entry.time)}</span>
                                            <span class="entry-mood">
                                                <span class="metric-label-small">Mood:</span> {entry.averageValue.toFixed(1)}
                                            </span>
                                            <span class="entry-energy">
                                                <span class="metric-label-small">Energy:</span> {entry.energyLevel}
                                            </span>
                                            <span class="entry-moods">{formatMoods(entry.moods)}</span>
                                            {#if entry.notes !== null && entry.notes !== undefined && entry.notes !== '' && String(entry.notes).trim() !== ''}
                                                <button 
                                                    class="notes-btn"
                                                    on:click={() => expandedNotesId = expandedNotesId === entry.id ? null : entry.id}
                                                >
                                                    Notes
                                                </button>
                                            {/if}
                                        </div>
                                        {#if expandedNotesId === entry.id && entry.notes !== null && entry.notes !== undefined && String(entry.notes).trim() !== ''}
                                            <div class="entry-note">
                                                {entry.notes}
                                            </div>
                                        {/if}
                                    </div>
                                {/each}
                            </div>
                        </div>
                    {/each}
                </div>
            </div>
        {/if}
    {/if}
    
    <div class="bar-chart-section">
        <div class="mood-frequency-section-header">
            <h2>Frequency Analysis</h2>
        </div>
        
        <div class="frequency-toggle-buttons">
            <button 
                class="mood-frequency-toggle-btn mood-toggle"
                on:click={() => moodFrequencyPanelOpen2 = !moodFrequencyPanelOpen2}
                class:active={moodFrequencyPanelOpen2}
            >
                <span>{moodFrequencyPanelOpen2 ? 'Hide' : 'Select'} Moods</span>
                <span class="toggle-icon" class:open={moodFrequencyPanelOpen2}>▼</span>
            </button>
            <button 
                class="mood-frequency-toggle-btn energy-toggle"
                on:click={() => energyFrequencyPanelOpen2 = !energyFrequencyPanelOpen2}
                class:active={energyFrequencyPanelOpen2}
            >
                <span>{energyFrequencyPanelOpen2 ? 'Hide' : 'Select'} Energy</span>
                <span class="toggle-icon" class:open={energyFrequencyPanelOpen2}>▼</span>
            </button>
        </div>
        
        {#if selectedMoodsForFrequency2.length === 0 && selectedEnergyLevelsForFrequency2.length === 0 && !showAverageEnergy2}
            <div class="bar-chart-empty">Please select moods and/or energy levels to display frequency data</div>
        {:else}
            <div class="bar-chart-wrapper" class:scrollable={maxDataLength2 > 60} class:day-labels={selectedTimeRange === '30'}>
                <div class="bar-chart-container">
                    <div class="bar-chart-area" role="region" aria-label="Frequency Analysis" on:mousemove={handleFrequencyChart2MouseMove} on:mouseleave={handleFrequencyChart2MouseLeave}>
                        <!-- Hover line overlay -->
                        {#if frequency2HoverX !== null}
                            <svg class="frequency-hover-line-overlay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10;">
                                <line
                                    x1={frequency2HoverX}
                                    y1="0%"
                                    x2={frequency2HoverX}
                                    y2="100%"
                                    class="hover-line"
                                    stroke="#a0aec0"
                                    stroke-width="1"
                                    stroke-dasharray="4,4"
                                />
                            </svg>
                        {/if}
                        <div bind:this={frequency2BarsContainer} class="bars-container">
                            {#each Array(maxDataLength2) as _, index}
                                {@const moodBar = alignedMoodFrequencyData2.length > index ? alignedMoodFrequencyData2[index] : null}
                                {@const energyBar = alignedEnergyFrequencyData2.length > index ? alignedEnergyFrequencyData2[index] : null}
                                {@const moodCount = moodBar ? moodBar.count : 0}
                                {@const energyCount = energyBar ? (showAverageEnergy2 ? (energyBar.averageValue !== undefined ? energyBar.averageValue : 0) : energyBar.count) : 0}
                                {@const maxCount = maxCombinedFrequencyCount2}
                                {@const moodBarHeight = maxCount > 0 ? (moodCount / maxCount) * 300 : 0}
                                {@const energyBarHeight = showAverageEnergy2 
                                    ? (maxCount > 0 ? (energyCount / 10) * 300 : 0) 
                                    : (maxCount > 0 ? (energyCount / maxCount) * 300 : 0)}
                                {@const label = (() => {
                                    if (moodBar && moodBar.label !== undefined) return moodBar.label;
                                    if (energyBar && energyBar.label !== undefined) return energyBar.label;
                                    return '';
                                })()}
                                {@const tooltipLabel = moodBar ? (moodBar.tooltipLabel || moodBar.label || '') : (energyBar ? (energyBar.tooltipLabel || energyBar.label || '') : '')}
                                {@const moodBarTaller = moodBarHeight > energyBarHeight}
                                
                                <div class="bar-wrapper" class:clickable={(selectedTimeRange === '30' || selectedTimeRange === '90' || selectedTimeRange === '365')}>
                                    <div class="bar-stack-container">
                                        {#if moodCount > 0 && selectedMoodsForFrequency2.length > 0}
                                            <div 
                                                class="bar mood-frequency-bar"
                                                class:behind={moodBarTaller}
                                                style="height: {moodBarHeight}px; background-color: #48bb78;"
                                            ></div>
                                        {/if}
                                        {#if energyCount > 0 && (showAverageEnergy2 || selectedEnergyLevelsForFrequency2.length > 0)}
                                            <div 
                                                class="bar energy-frequency-bar"
                                                class:behind={!moodBarTaller}
                                                style="height: {energyBarHeight}px; background-color: #2d7a9e;"
                                            ></div>
                                        {/if}
                                    </div>
                                    <div class="x-axis-label" class:lowered={selectedTimeRange === '30'}>{label}</div>
                                </div>
                            {/each}
                        </div>
                    </div>
                    
                    <!-- Frequency Analysis tooltip -->
                    {#if frequency2HoveredIndex !== null && frequency2HoveredIndex < maxDataLength2}
                        {@const hoveredMoodBar = alignedMoodFrequencyData2.length > frequency2HoveredIndex ? alignedMoodFrequencyData2[frequency2HoveredIndex] : null}
                        {@const hoveredEnergyBar = alignedEnergyFrequencyData2.length > frequency2HoveredIndex ? alignedEnergyFrequencyData2[frequency2HoveredIndex] : null}
                        {#if hoveredMoodBar || hoveredEnergyBar}
                            <div 
                                class="line-graph-tooltip"
                                style="left: {frequency2TooltipX}px; top: {frequency2TooltipY}px; transform: translateX(-50%);"
                            >
                                <div class="tooltip-label">{hoveredMoodBar ? (hoveredMoodBar.tooltipLabel || hoveredMoodBar.label) : (hoveredEnergyBar ? (hoveredEnergyBar.tooltipLabel || hoveredEnergyBar.label) : '')}</div>
                                {#if hoveredMoodBar && selectedMoodsForFrequency2.length > 0}
                                    {@const selectedMoodsLabel = selectedMoodsForFrequency2.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}
                                    <div class="tooltip-value">Mood ({selectedMoodsLabel}): {hoveredMoodBar.count} {hoveredMoodBar.count === 1 ? 'time' : 'times'}</div>
                                {/if}
                                {#if hoveredEnergyBar && (showAverageEnergy2 || selectedEnergyLevelsForFrequency2.length > 0)}
                                    {#if showAverageEnergy2}
                                        <div class="tooltip-value">Energy (Average): {hoveredEnergyBar.averageValue !== undefined ? hoveredEnergyBar.averageValue.toFixed(1) : 'N/A'}</div>
                                    {:else}
                                        {@const selectedEnergyLabel = selectedEnergyLevelsForFrequency2.map(l => l.toString()).join(', ')}
                                        <div class="tooltip-value">Energy ({selectedEnergyLabel}): {hoveredEnergyBar.count} {hoveredEnergyBar.count === 1 ? 'time' : 'times'}</div>
                                    {/if}
                                {/if}
                            </div>
                        {/if}
                    {/if}
                </div>
            </div>
        {/if}
        
        {#if moodFrequencyPanelOpen2}
            <div class="mood-frequency-panel">
                <div class="mood-frequency-checkboxes">
                    <span class="mood-frequency-label">Select Moods:</span>
                    {#each allMoods as mood}
                        {@const isSelected = selectedMoodsForFrequency2.includes(mood)}
                        <label class="mood-checkbox-label">
                            <input 
                                type="checkbox"
                                checked={isSelected}
                                on:change={() => toggleMoodForFrequency2(mood)}
                                class="mood-checkbox mood-checkbox-item"
                            />
                            <span class="mood-checkbox-text">{mood.charAt(0).toUpperCase() + mood.slice(1)}</span>
                        </label>
                    {/each}
                </div>
            </div>
        {/if}
        
        {#if energyFrequencyPanelOpen2}
            <div class="mood-frequency-panel">
                <div class="mood-frequency-checkboxes">
                    <span class="mood-frequency-label">Select Energy Levels:</span>
                    {#each allEnergyLevels as level}
                        {@const isSelected = selectedEnergyLevelsForFrequency2.includes(level)}
                        <label class="mood-checkbox-label">
                            <input 
                                type="checkbox"
                                checked={isSelected}
                                on:change={() => toggleEnergyForFrequency2(level)}
                                class="mood-checkbox energy-checkbox-item"
                                disabled={showAverageEnergy2}
                            />
                            <span class="mood-checkbox-text" class:disabled={showAverageEnergy2}>{level}</span>
                        </label>
                    {/each}
                    <label class="mood-checkbox-label average-energy-label">
                        <input 
                            type="checkbox"
                            checked={showAverageEnergy2}
                            on:change={() => showAverageEnergy2 = !showAverageEnergy2}
                            class="mood-checkbox energy-checkbox-item"
                        />
                        <span class="mood-checkbox-text">Average</span>
                    </label>
                </div>
            </div>
        {/if}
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

    .time-range-filters {
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-bottom: 30px;
        flex-wrap: wrap;
    }

    .filter-btn {
        background: #e2e8f0;
        border: none;
        padding: 10px 20px;
        border-radius: 25px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: transform 0.2s ease, box-shadow 0.2s ease, color 0.15s ease, background 0.2s ease;
        color: #4a5568;
        position: relative;
    }

    .filter-btn:hover:not(.active) {
        background: #cbd5e0;
        transform: translateY(-1px);
    }

    .filter-btn.active {
        background: linear-gradient(135deg, #3d9b85 0%, #2d7a6a 100%) !important;
        color: white !important;
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(61, 155, 133, 0.4);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .chart-container {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 40px;
        margin-bottom: 40px;
        flex-wrap: wrap;
    }

    .mood-chart {
        position: relative;

        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .chart-title {
        text-align: center;
        color: #4a5568;
        font-size: 1.8em;
        font-weight: 600;
        margin-bottom: 30px;
    }

    .chart-circle {
        width: 200px;
        height: 200px;
        border-radius: 50%;

        background: conic-gradient(from 0deg, #e2e8f0 0deg, #e2e8f0 360deg);
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);

    }

    .chart-fill {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: conic-gradient(from 0deg, #4299e1 0deg, #4299e1 0deg);
        transition: all 0.5s ease;
    }

    .chart-center {
        position: relative;
        z-index: 2;
        background: white;
        width: 120px;
        height: 120px;
        border-radius: 50%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
    }


    .chart-center > span:first-child {
        font-size: 2em;
        font-weight: bold;
        color: #2d3748;
    }

    .chart-label {
        font-size: 14px;
        color: #718096;
        margin-top: 5px;
    }


    .bar-chart-section {
        margin-top: 50px;
        padding: 0 20px;
    }

    .bar-chart-section h2 {
        text-align: center;
        color: #4a5568;
        margin-bottom: 30px;
        font-size: 1.8em;
    }

    .bar-chart-empty {
        text-align: center;
        color: #a0aec0;
        padding: 40px;
        font-size: 1.1em;
    }

    .bar-chart-wrapper {
        background: white;
        padding: 30px;
        border-radius: 20px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        overflow-x: visible;
        overflow-y: visible;
    }

    .bar-chart-wrapper.scrollable {
        overflow-x: auto;
        max-width: 100%;
    }

    .bar-chart-container {
        display: flex;
        width: 100%;
        position: relative;
    }

    .bar-chart-wrapper.scrollable .bar-chart-container {
        min-width: fit-content;
        /* Allow container to expand to fit content */
        width: auto;
    }

    .bar-chart-area {
        flex: 1;
        position: relative;
        min-width: 0;
    }

    /* When scrollable, bar-chart-area must expand to match bars-container width */
    /* Width will be set via JavaScript to match bars-container exactly */
    .bar-chart-wrapper.scrollable .bar-chart-area {
        /* Remove flex constraint to allow expansion */
        flex: 0 0 auto;
        min-width: 600px;
        /* Width will be set dynamically via JavaScript */
    }
    
    /* Bars-container expands to fit all bars when scrollable */
    .bar-chart-wrapper.scrollable .bars-container {
        width: auto;
        min-width: fit-content;
        /* Ensure it expands to fit content */
        flex-shrink: 0;
    }

    .energy-frequency-line-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 300px;
        pointer-events: none;
        z-index: 5;
        overflow: visible;
    }
    
    /* When scrollable, SVG width is set via JavaScript to match bars-container exactly */
    /* The SVG viewBox is "0 0 300 100" and positions are ((index + 0.5) / barCount) * 300 */
    /* So the SVG pixel width must equal bars-container width for alignment */
    .bar-chart-wrapper.scrollable .energy-frequency-line-overlay {
        /* Width will be set dynamically via JavaScript */
        width: auto;
    }
    
    /* Clean up: Remove duplicate rules - keep only the consolidated version above */


    .energy-frequency-point {
        fill: #f59e0b;
        cursor: pointer;
        shape-rendering: geometricPrecision;
    }

    .bars-container {
        display: flex;
        align-items: flex-end;
        gap: 3px;
        height: 300px;
        padding: 10px 0 50px 0;
        width: 100%;
        position: relative;
    }

    .bar-wrapper {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        min-width: 8px;
        position: relative;
    }

    .bar-wrapper.hovered .bar {
        opacity: 1;
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
        z-index: 10;
    }

    .bar-wrapper.clickable {
        cursor: pointer;
    }

    .bar-wrapper.clicked .bar {
        outline: 3px solid #2d7a9e;
        outline-offset: 2px;
        z-index: 15;
    }

    .bar {
        width: 100%;
        min-height: 2px;
        border-radius: 4px 4px 0 0;
        transition: all 0.2s ease;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
    
    .bar-stack-container {
        position: relative;
        width: 100%;
        height: 100%;
    }
    
    .bar-stack-container .bar {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        min-width: 3px;
    }
    
    .bar-stack-container .mood-frequency-bar {
        width: 60%;
        left: 20%;
    }
    
    .mood-frequency-bar {
        background-color: #48bb78;
        opacity: 1;
        z-index: 2; /* Default: mood in front */
    }
    
    .energy-frequency-bar {
        background-color: #2d7a9e;
        opacity: 1;
        z-index: 2; /* Default: energy can be in front */
    }
    
    /* When a bar is taller, put it behind so shorter bar is visible */
    .mood-frequency-bar.behind {
        z-index: 1;
    }
    
    .energy-frequency-bar.behind {
        z-index: 1;
    }

    .x-axis-label {
        position: absolute;
        bottom: -45px;
        font-size: 11px;
        color: #718096;
        white-space: nowrap;
        transform: rotate(-70deg);
        transform-origin: top left;
        text-align: left;
        padding-left: 5px;
        max-width: 100px;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .x-axis-label.lowered {
        bottom: -55px;
    }

    .bar-chart-wrapper.day-labels .bars-container {
        padding-bottom: 60px;
    }

    .mood-frequency-section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        flex-wrap: wrap;
        gap: 15px;
    }

    .mood-frequency-section-header h2 {
        margin-bottom: 0;
    }

    .frequency-toggle-buttons {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    .mood-frequency-toggle-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        background: white;
        border: 2px solid #e2e8f0;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        color: #4a5568;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    
    .mood-frequency-toggle-btn.mood-toggle {
        background: #48bb78;
        border-color: #48bb78;
        color: white;
    }
    
    .mood-frequency-toggle-btn.energy-toggle {
        background: #2d7a9e;
        border-color: #2d7a9e;
        color: white;
    }

    .mood-frequency-toggle-btn.mood-toggle:hover {
        background: #3fa869;
        border-color: #3fa869;
        color: white;
    }
    
    .mood-frequency-toggle-btn.energy-toggle:hover {
        background: #256a8a;
        border-color: #256a8a;
        color: white;
    }


    .toggle-icon {
        transition: transform 0.3s ease;
        font-size: 12px;
    }

    .toggle-icon.open {
        transform: rotate(180deg);
    }

    .mood-frequency-panel {
        background: rgba(42, 61, 82, 0.5);
        padding: 20px;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        margin-bottom: 20px;
        animation: slideDown 0.3s ease;
        overflow: hidden;
        backdrop-filter: blur(10px);
    }

    @keyframes slideDown {
        from {
            opacity: 0;
            max-height: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            max-height: 500px;
            transform: translateY(0);
        }
    }

    .mood-frequency-checkboxes {
        display: flex;
        flex-wrap: wrap;
        gap: 10px 16px;
        align-items: center;
    }

    .mood-frequency-label {
        font-weight: 600;
        color: #4a5568;
        font-size: 14px;
        margin-right: 4px;
        width: 100%;
        margin-bottom: 4px;
    }

    .mood-checkbox-label {
        display: flex;
        align-items: center;
        cursor: pointer;
        font-size: 13px;
        color: #4a5568;
        transition: color 0.2s ease;
        padding: 4px 8px;
        border-radius: 6px;
    }

    .mood-checkbox-label:hover {
        color: #4a9bc4;
        background: rgba(247, 250, 252, 0.1);
    }

    .mood-checkbox {
        margin-right: 6px;
        cursor: pointer;
        width: 18px;
        height: 18px;
        appearance: none;
        -webkit-appearance: none;
        border: 2px solid rgba(72, 187, 120, 0.5);
        border-radius: 4px;
        background: transparent;
        position: relative;
        transition: all 0.2s ease;
    }
    
    .mood-checkbox.mood-checkbox-item:checked {
        background: #48bb78;
        border-color: #48bb78;
    }
    
    .mood-checkbox.energy-checkbox-item {
        border-color: rgba(45, 122, 158, 0.5);
    }
    
    .mood-checkbox.energy-checkbox-item:checked {
        background: #2d7a9e;
        border-color: #2d7a9e;
    }
    
    .mood-checkbox:checked::after {
        display: none; /* Remove checkmark */
    }

    .mood-checkbox-text {
        user-select: none;
    }

    .mood-checkbox-text.disabled {
        color: #cbd5e0;
        cursor: not-allowed;
    }

    .mood-checkbox:disabled {
        cursor: not-allowed;
        opacity: 0.5;
    }

    .average-energy-label {
        font-weight: 600;
    }

    .bar-tooltip {
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%) translateY(-10px);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 8px 12px;
        border-radius: 8px;
        font-size: 14px;
        pointer-events: none;
        z-index: 100;
        white-space: normal;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        margin-bottom: 5px;
        min-width: fit-content;
        width: auto;
    }

    @media (max-width: 768px) {
        .bar-chart-container {
            position: relative;
        }
        
        .bar-tooltip {
            position: absolute;
            top: -70px !important;
            bottom: auto;
            left: 50% !important;
            transform: translateX(-50%);
            margin-bottom: 0;
            z-index: 10000;
            width: auto;
            max-width: 90%;
        }
    }

    .bar-tooltip::after {
        content: '';
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        border: 6px solid transparent;
        border-top-color: rgba(0, 0, 0, 0.8);
    }

    .tooltip-label {
        font-weight: 600;
        margin-bottom: 4px;
        white-space: nowrap;
    }

    .tooltip-value {
        margin-bottom: 2px;
        white-space: nowrap;
    }

    .tooltip-count {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.8);
        white-space: nowrap;
    }

    .bar-detail-container {
        margin-top: 20px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        overflow: hidden;
        animation: slideDown 0.3s ease;
        width: 100%;
        box-sizing: border-box;
    }

    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    .detail-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 16px;
        background: linear-gradient(135deg, #3d9b85 0%, #2d7a6a 100%);
        color: white;
    }

    .detail-header h3 {
        margin: 0;
        font-size: 1em;
        font-weight: 600;
    }

    .close-detail {
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        font-size: 24px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s ease;
        line-height: 1;
        padding: 0;
    }

    .close-detail:hover {
        background: rgba(255, 255, 255, 0.3);
    }

    .detail-content {
        padding: 12px 16px;
        max-height: 400px;
        overflow-y: auto;
    }

    .detail-day {
        margin-bottom: 8px;
        background: #f7fafc;
        border-radius: 8px;
    }

    .detail-day:last-child {
        margin-bottom: 0;
    }

    .day-header {
        padding: 8px 12px;
        background: #f7fafc;
        border-bottom: 1px solid #e2e8f0;
    }

    .day-date {
        font-weight: 600;
        font-size: 0.9em;
        color: #2d3748;
    }

    .day-entries {
        padding: 4px 12px 8px 12px;
    }

    .day-entry-wrapper {
        margin-bottom: 2px;
    }

    .day-entry-wrapper:not(:last-child) .day-entry {
        border-bottom: 1px solid rgba(226, 232, 240, 0.6);
        padding-bottom: 6px;
        margin-bottom: 6px;
    }

    .day-entry {
        display: grid;
        grid-template-columns: 60px 75px 75px 1fr auto;
        gap: 8px;
        align-items: center;
        padding: 4px 0;
        font-size: 0.85em;
        min-width: 0;
        width: 100%;
    }

    .entry-time {
        color: #2d3748;
        font-weight: 500;
        font-size: 0.8em;
    }

    .entry-mood {
        color: #2d3748;
        font-weight: 500;
    }

    .entry-energy {
        color: #2d3748;
        font-weight: 500;
    }

    .metric-label-small {
        color: #2d3748;
        font-weight: 400;
        font-size: 0.8em;
        margin-right: 4px;
    }

    .entry-moods {
        color: #2d3748;
        font-size: 0.85em;
        word-break: break-word;
        overflow-wrap: break-word;
        min-width: 0;
    }

    .notes-btn {
        background: #2d7a9e;
        color: white;
        border: none;
        padding: 4px 12px;
        border-radius: 6px;
        font-size: 0.75em;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        white-space: nowrap;
    }

    .notes-btn:hover {
        background: #5a67d8;
        transform: translateY(-1px);
    }

    .entry-note {
        margin-top: 4px;
        margin-left: 0;
        padding: 6px 10px;
        background: rgba(42, 61, 82, 0.6);
        border-radius: 4px;
        color: #e2e8f0;
        font-size: 0.8em;
        line-height: 1.4;
        animation: slideDown 0.2s ease;
        border: 1px solid rgba(61, 155, 133, 0.2);
    }

    .line-graph-section {
        margin-top: 50px;
        padding: 0 20px;
    }

    .line-graph-section h2 {
        text-align: center;
        color: #4a5568;
        margin-bottom: 30px;
        font-size: 1.8em;
    }

    .line-graph-header {
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 10;
    }

    .line-graph-select {
        padding: 8px 12px;
        border: 2px solid #e2e8f0;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        color: #4a5568;
        background: white;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .line-graph-select:focus {
        outline: none;
        border-color: #2d7a9e;
        box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
    }

    .line-graph-empty {
        text-align: center;
        color: #a0aec0;
        padding: 40px;
        font-size: 1.1em;
    }

    .line-graph-container {
        background: white;
        padding: 30px;
        border-radius: 20px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        overflow: visible;
        position: relative;
    }

    .line-graph-wrapper {
        position: relative;
        width: 100%;
        padding-bottom: 60px;
    }

    .line-graph-svg {
        width: 100%;
        height: 300px;
        display: block;
    }

    .line-graph-labels {
        position: relative;
        width: 100%;
        height: 0;
    }

    .line-graph-labels .x-axis-label {
        transform: translateX(-50%) rotate(-70deg);
        transform-origin: top center;
    }


    .line-path {
        stroke: #3d9b85;
        stroke-width: 2;
        fill: none;
    }

    .data-point {
        fill: #3d9b85;
        cursor: pointer;
        transition: r 0.2s ease;
    }

    .data-point:hover {
        r: 6;
    }

    .data-point.highlighted {
        r: 6;
        fill: #3d9b85;
        filter: drop-shadow(0 0 4px rgba(61, 155, 133, 0.6));
    }

    .hover-line {
        pointer-events: none;
    }

    .line-graph-tooltip {
        position: absolute;
        background: rgba(26, 32, 44, 0.95);
        color: white;
        padding: 8px 12px;
        border-radius: 8px;
        font-size: 12px;
        pointer-events: none;
        z-index: 1000;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        transform: translateX(-50%);
        margin-top: -10px;
    }

    @media (max-width: 768px) {
        .line-graph-tooltip {
            top: 10px !important;
            margin-top: 0;
        }
    }

    .line-graph-tooltip .tooltip-label {
        font-weight: 600;
        margin-bottom: 4px;
        color: #e2e8f0;
    }

    .line-graph-tooltip .tooltip-value {
        font-size: 14px;
        font-weight: 500;
        color: white;
    }

    .line-graph-grouping {
        position: absolute;
        top: 10px;
        left: 10px;
        z-index: 10;
    }

    .line-graph-grouping .line-graph-select {
        padding: 8px 12px;
        border: 2px solid #e2e8f0;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        color: #4a5568;
        background: white;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .line-graph-grouping .line-graph-select:focus {
        outline: none;
        border-color: #2d7a9e;
        box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
    }

    @media (max-width: 768px) {
        .chart-container {
            flex-direction: column;
            gap: 20px;
        }

        .bar-chart-area {
            min-width: 400px;
        }

        .bars-container {
            gap: 2px;
        }

        .detail-header {
            padding: 10px 16px;
        }

        .detail-header h3 {
            font-size: 0.95em;
        }

        .detail-content {
            padding: 10px 12px;
            max-height: 60vh;
        }

        .bar-detail-container {
            margin-left: -5px;
            margin-right: -5px;
            border-radius: 12px;
        }

        .day-entry {
            grid-template-columns: 50px 65px 65px 1fr auto;
            gap: 6px;
            font-size: 0.8em;
        }

        .entry-moods {
            font-size: 0.75em;
            word-break: break-word;
            overflow-wrap: break-word;
        }

        .notes-btn {
            padding: 3px 8px;
            font-size: 0.7em;
        }

        .day-header {
            padding: 6px 10px;
        }

        .day-entries {
            padding: 4px 10px 6px 10px;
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
        
        h2 {
            color: #cbd5e0;
        }
        
        h3 {
            color: #cbd5e0;
        }
        
        .time-range-filters {
            gap: 6px;
            margin-bottom: 15px;
        }
        
        .filter-btn {
            padding: 6px 12px;
            font-size: 11px;
            background: #243447;
            color: #cbd5e0;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .filter-btn:hover {
            background: #2a3d52;
        }
        
        .chart-container {
            gap: 10px;
            margin-bottom: 20px;
        }
        
        .chart-title {
            font-size: 1.2em;
            margin-bottom: 10px;
            color: #cbd5e0;
        }
        
        .mood-chart {
            margin-bottom: 15px;
        }
        
        .chart-circle {
            width: 180px;
            height: 180px;
            background: conic-gradient(from 0deg, #2a3d52 0deg, #2a3d52 360deg);
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
        }
        
        .chart-center {
            width: 100px;
            height: 100px;
            background: #1a2a3a;
            color: #e2e8f0;
        }
        
        .chart-center > span:first-child {
            font-size: 2em;
            color: #e2e8f0;
        }
        
        .chart-label {
            color: #a0aec0;
        }
        
        .bar-chart-section {
            margin-top: 20px;
            padding: 0 5px;
        }
        
        .bar-chart-section h2 {
            font-size: 1.2em;
            margin-bottom: 10px;
            color: #cbd5e0;
        }
        
        .bar-chart-container {
            background: #243447;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }
        
        .bar-chart-empty {
            color: #a0aec0;
        }

        .bar-detail-container {
            margin-left: -10px;
            margin-right: -10px;
            border-radius: 12px;
            border: 1px solid rgba(61, 155, 133, 0.2);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            backdrop-filter: blur(10px);
        }

        .detail-header {
            padding: 10px 12px;
            border-bottom: 1px solid rgba(61, 155, 133, 0.3);
            background: rgba(61, 155, 133, 0.1);
        }

        .detail-header h3 {
            font-size: 0.9em;
        }

        .close-detail {
            width: 24px;
            height: 24px;
            font-size: 20px;
            background: transparent;
        }

        .close-detail:hover {
            background: rgba(61, 155, 133, 0.2);
        }

        .detail-content {
            padding: 10px 12px;
            max-height: 50vh;
        }

        .detail-day {
            background: transparent;
            margin-bottom: 8px;
        }

        .detail-day:last-child {
            margin-bottom: 0;
        }

        .day-header {
            padding: 6px 0;
            background: transparent;
            border-bottom: none;
        }

        .day-entries {
            padding: 4px 0 8px 0;
        }

        .day-entry-wrapper {
            margin-bottom: 8px;
        }

        .day-entry-wrapper:not(:last-child) .day-entry {
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            padding-bottom: 8px;
            margin-bottom: 8px;
        }

        .day-entry {
            grid-template-columns: 45px 60px 60px 1fr auto;
            gap: 4px;
            font-size: 0.75em;
            padding: 4px 0;
        }

        .entry-time {
            font-size: 0.75em;
            font-weight: 600;
            color: #e2e8f0;
        }

        .entry-mood, .entry-energy {
            font-size: 0.75em;
        }

        .entry-moods {
            font-size: 0.7em;
        }

        .notes-btn {
            padding: 2px 6px;
            font-size: 0.65em;
        }
        
        .bar-chart-wrapper {
            padding: 10px 5px;
            overflow-y: visible;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            background: transparent;
            box-shadow: none;
        }
        
        .bar-chart-area {
            min-width: 280px;
            overflow: visible;
        }
        
        .bars-container {
            padding: 5px 0 45px 0;
            gap: 2px;
            overflow: visible;
        }
        
        .x-axis-label {
            font-size: 9px;
            bottom: -50px;
            overflow: visible;
        }
        
        .bar-chart-wrapper.day-labels .bars-container {
            padding-bottom: 60px;
        }
        
        .line-graph-wrapper {
            padding-bottom: 60px;
        }

        .line-graph-labels .x-axis-label {
            font-size: 9px;
            bottom: -50px;
        }

        .line-graph-section {
            margin-top: 20px;
            padding: 0 5px;
        }
        
        .line-graph-section h2 {
            font-size: 1.2em;
            margin-bottom: 10px;
            color: #cbd5e0;
        }
        
        .line-graph-container {
            padding: 15px 5px;
            background: #243447;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }
        
        .line-graph-empty {
            color: #a0aec0;
        }
        
        .line-graph-svg {
            height: 200px;
        }
        
        .line-graph-header {
            top: 5px;
            right: 5px;
        }
        
        .line-graph-grouping {
            top: 5px;
            left: 5px;
        }
        
        .line-graph-select {
            padding: 6px 10px;
            font-size: 12px;
            background: #2a3d52;
            color: #cbd5e0;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .line-graph-select:focus {
            border-color: #2d7a9e;
            box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
        }
        
        .line-graph-grouping .line-graph-select {
            padding: 6px 10px;
            font-size: 12px;
            background: #2a3d52;
            color: #cbd5e0;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .line-graph-grouping .line-graph-select:focus {
            border-color: #2d7a9e;
            box-shadow: 0 0 0 3px rgba(61, 155, 133, 0.2);
        }
        
        .bar-detail-container {
            background: #243447;
        }
        
        .detail-header {
            color: #e2e8f0;
        }
        
        .detail-content {
            background: #243447;
        }
        
        .day-header {
            color: #cbd5e0;
        }
        
        .day-date {
            color: #e2e8f0;
        }
        
        .day-entry {
            color: #e2e8f0;
        }
        
        .entry-time {
            color: #e2e8f0;
            font-weight: 600;
        }
        
        .entry-mood, .entry-energy {
            color: #cbd5e0;
        }
        
        .metric-label-small {
            color: #cbd5e0;
        }
        
        .entry-moods {
            color: #a0aec0;
        }
        
        .notes-btn {
            background: rgba(61, 155, 133, 0.2);
            color: #4a9bc4;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .notes-btn:hover {
            background: rgba(61, 155, 133, 0.3);
        }
        
        .bar-tooltip {
            background: rgba(26, 42, 58, 0.95);
            color: #e2e8f0;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .line-graph-tooltip {
            background: rgba(26, 42, 58, 0.95);
            color: #e2e8f0;
            border: 1px solid rgba(61, 155, 133, 0.3);
        }
        
        .x-axis-label {
            color: #a0aec0;
        }
        
        .mood-frequency-section-header h2 {
            color: #cbd5e0;
        }
        
        .mood-frequency-panel {
            background: rgba(42, 61, 82, 0.6);
        }
        
        .mood-frequency-label {
            color: #cbd5e0;
        }
        
        .mood-checkbox-label {
            color: #cbd5e0;
        }
        
        .mood-checkbox-label:hover {
            color: #4a9bc4;
            background: rgba(61, 155, 133, 0.1);
        }
        
        .mood-frequency-toggle-btn.mood-toggle {
            background: #48bb78;
            color: white;
            border: 1px solid #48bb78;
        }
        
        .mood-frequency-toggle-btn.energy-toggle {
            background: #2d7a9e;
            color: white;
            border: 1px solid #2d7a9e;
        }
        
        .mood-frequency-toggle-btn.mood-toggle:hover {
            background: #3fa869;
            border-color: #3fa869;
        }
        
        .mood-frequency-toggle-btn.energy-toggle:hover {
            background: #256a8a;
            border-color: #256a8a;
        }
        
        .mood-frequency-toggle-btn.mood-toggle {
            background: #48bb78;
            color: white;
            border: 1px solid #48bb78;
        }
        
        .mood-frequency-toggle-btn.energy-toggle {
            background: #2d7a9e;
            color: white;
            border: 1px solid #2d7a9e;
        }
        
        .mood-frequency-toggle-btn.mood-toggle:hover {
            background: #3fa869;
            border-color: #3fa869;
        }
        
        .mood-frequency-toggle-btn.energy-toggle:hover {
            background: #256a8a;
            border-color: #256a8a;
        }
        
    }
</style>


