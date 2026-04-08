const express = require('express');
const cors = require('cors');
const cron = require('node-cron');

const app = express();
app.use(cors());
app.use(express.json());

// System State
let ecoMode = true;
let systemLogs = [
    { time: new Date(), message: 'System initialized in Carbon-Aware mode.' },
    { time: new Date(Date.now() - 5000), message: 'Established connection to 18 global energy grids.' }
];

const addLog = (message) => {
    systemLogs.unshift({ time: new Date(), message });
    if (systemLogs.length > 50) systemLogs.pop();
};

const PORT = 5000;

// The Complete Global Carbon Database
let regions = {
    'IN-MH': { name: 'India (Maharashtra)', intensity: 650, threshold: 400, zone: 'India', trend: 'stable', renewables: 12 },
    'IN-KA': { name: 'India (Karnataka)', intensity: 410, threshold: 400, zone: 'India', trend: 'improving', renewables: 42 },
    'IN-DL': { name: 'India (Delhi)', intensity: 780, threshold: 400, zone: 'India', trend: 'worsening', renewables: 5 },
    'IN-TN': { name: 'India (Tamil Nadu)', intensity: 470, threshold: 400, zone: 'India', trend: 'stable', renewables: 31 },
    'IN-GJ': { name: 'India (Gujarat)', intensity: 510, threshold: 400, zone: 'India', trend: 'improving', renewables: 24 },
    'DE': { name: 'Germany', intensity: 385, threshold: 400, zone: 'International', trend: 'improving', renewables: 46 },
    'FR': { name: 'France', intensity: 68, threshold: 400, zone: 'International', trend: 'stable', renewables: 91 },
    'UK': { name: 'United Kingdom', intensity: 185, threshold: 400, zone: 'International', trend: 'improving', renewables: 52 },
    'NO': { name: 'Norway', intensity: 28, threshold: 400, zone: 'International', trend: 'stable', renewables: 98 },
    'DK': { name: 'Denmark', intensity: 115, threshold: 400, zone: 'International', trend: 'improving', renewables: 78 },
    'US-CA': { name: 'USA (California)', intensity: 215, threshold: 400, zone: 'International', trend: 'improving', renewables: 58 },
    'US-NY': { name: 'USA (New York)', intensity: 345, threshold: 400, zone: 'International', trend: 'stable', renewables: 33 },
    'US-TX': { name: 'USA (Texas)', intensity: 510, threshold: 400, zone: 'International', trend: 'worsening', renewables: 21 },
    'BR': { name: 'Brazil', intensity: 98, threshold: 400, zone: 'International', trend: 'stable', renewables: 84 },
    'CA-ON': { name: 'Canada (Ontario)', intensity: 72, threshold: 400, zone: 'International', trend: 'improving', renewables: 89 },
    'AU-NSW': { name: 'Australia (NSW)', intensity: 630, threshold: 400, zone: 'International', trend: 'worsening', renewables: 16 },
    'JP-TYO': { name: 'Japan (Tokyo)', intensity: 460, threshold: 400, zone: 'International', trend: 'stable', renewables: 23 },
    'SG': { name: 'Singapore', intensity: 425, threshold: 400, zone: 'International', trend: 'stable', renewables: 5 }
};

let tasks = [
    { id: 1, name: 'Core AI Training Batch 01', status: 'pending', createdAt: new Date(), region: 'IN-MH', priority: 'Medium', deadline: new Date(Date.now() + 3600000) },
    { id: 2, name: 'European Node Sync', status: 'pending', createdAt: new Date(), region: 'DE', priority: 'High', deadline: new Date(Date.now() + 600000) }
];

let executionHistory = [
    { id: 99, name: 'Log Aggregate Cluster X', status: 'executed', region: 'NO', executionReason: 'Optimal Carbon window', impactScore: '48.2', executedAt: new Date(Date.now() - 3600000) }
];

const generateForecast = (baseIntensity, trend) => {
    return Array.from({ length: 24 }, (_, i) => {
        const trendEffect = trend === 'improving' ? -12 * i : trend === 'worsening' ? 12 * i : 0;
        const cycleEffect = Math.sin(i / 4) * 130;
        return {
            hour: i,
            intensity: Math.max(20, Math.min(950, baseIntensity + trendEffect + cycleEffect + (Math.random() * 50)))
        };
    });
};

const updateIntensities = () => {
    Object.keys(regions).forEach(key => {
        const region = regions[key];
        const oldIntensity = region.intensity;
        const change = Math.floor(Math.random() * 40) - 20;
        region.intensity = Math.max(20, Math.min(900, region.intensity + change));
        region.trend = change < -5 ? 'improving' : change > 5 ? 'worsening' : 'stable';
        region.renewables = Math.max(0, Math.min(100, region.renewables + (change * -0.15)));

        if (Math.abs(change) > 15) {
            addLog(`Carbon intensity in ${region.name} shifted from ${oldIntensity} → ${region.intensity}`);
        }
    });
};

const processTasks = (manualOverride = false) => {
    const now = new Date();
    tasks.forEach(task => {
        const region = regions[task.region];
        const isDeadlineReached = new Date(task.deadline) <= now;
        const isCleanGrid = region && region.intensity < region.threshold;

        let shouldExecute = false;
        let reason = '';

        if (manualOverride) { shouldExecute = true; reason = 'Manual System Override'; }
        else if (!ecoMode) { shouldExecute = true; reason = 'Eco-Mode Disabled (Run Instant)'; }
        else if (isDeadlineReached) { shouldExecute = true; reason = 'SLA Deadline Override'; }
        else if (task.priority === 'High') { shouldExecute = true; reason = 'High Priority (Run Immediate)'; }
        else if (task.priority === 'Medium' && region && region.intensity <= region.threshold + 150) { shouldExecute = true; reason = 'Medium Priority (Tolerate Moderate Carbon)'; }
        else if (isCleanGrid) { shouldExecute = true; reason = 'Optimal Carbon window'; }

        if (shouldExecute && task.status === 'pending') {
            task.status = 'executed';
            task.executedAt = new Date();
            task.executionReason = reason;
            task.impactScore = ((800 - (region ? region.intensity : 400)) / 16).toFixed(1);
            executionHistory.push({ ...task });
            addLog(`Executing task: ${task.name} (${reason})`);
        } else if (!shouldExecute && task.status === 'pending' && !task.loggedDelay) {
            addLog(`Task ${task.name} delayed: Grid too dirty (${region.intensity} gCO2/kWh)`);
            task.loggedDelay = true;
        }
    });
    tasks = tasks.filter(t => t.status === 'pending');
};

updateIntensities();
cron.schedule('*/10 * * * * *', () => {
    updateIntensities();
    processTasks();
});

// API Routes
app.get('/api/regions', (req, res) => res.json(regions));
app.get('/api/tasks', (req, res) => res.json(tasks));
app.get('/api/history', (req, res) => res.json(executionHistory));
app.get('/api/system/logs', (req, res) => res.json(systemLogs));
app.get('/api/system/config', (req, res) => res.json({ ecoMode }));

app.get('/api/forecast/:regionId', (req, res) => {
    const region = regions[req.params.regionId];
    if (!region) return res.status(404).json({ error: 'Not found' });
    res.json(generateForecast(region.intensity, region.trend));
});

app.post('/api/tasks', (req, res) => {
    const { name, regionId, priority } = req.body;
    const newTask = {
        id: Date.now(),
        name,
        region: regionId,
        priority: priority || 'Medium',
        deadline: new Date(Date.now() + (priority === 'High' ? 10 : 120) * 60000),
        status: 'pending',
        createdAt: new Date()
    };
    tasks.push(newTask);
    addLog(`New workload provisioned: ${name} in ${regions[regionId]?.name}`);
    res.status(201).json(newTask);
});

app.post('/api/system/eco-mode', (req, res) => {
    ecoMode = req.body.enabled;
    addLog(`System Eco-Mode toggled to: ${ecoMode ? 'ACTIVE' : 'DISABLED'}`);
    res.json({ ecoMode });
});

app.post('/api/system/override', (req, res) => {
    addLog('MANUAL OVERRIDE TRIGGERED: Executing all pending tasks.');
    processTasks(true);
    res.json({ success: true });
});

app.get('/api/health', (req, res) => {
    const today = new Date().setHours(0, 0, 0, 0);
    const executedToday = executionHistory.filter(h => new Date(h.executedAt) > today).length;
    res.json({
        status: 'Operational',
        uptime: process.uptime(),
        queueLoad: tasks.length,
        executedToday: executedToday,
        throughput: (executionHistory.length / (process.uptime() / 3600 || 1)).toFixed(1),
        ecoMode
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Core-Orchestrator Engine ACTIVE on port ${PORT}`);
});
