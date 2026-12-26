(function () {
    'use strict';

    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    const backendAPI = '/api';

    const CATEGORIES = {
        general: { label: 'General', color: '#6ea8ff' },
        crater: { label: 'Crater', color: '#f59e0b' },
        water: { label: 'Water / Ice', color: '#22d3ee' },
        mountain: { label: 'Mountain', color: '#a78bfa' },
        region: { label: 'Region', color: '#34d399' },
        anomaly: { label: 'Anomaly', color: '#fb7185' }
    };

    const DATASETS = {
        worldview: {
            name: 'Earth',
            icon: 'earth',
            title: 'Earth Explorer',
            sub: 'NASA GIBS · Real-time satellite imagery',
            center: [20, 0],
            zoom: 3
        },
        moon: {
            name: 'Moon',
            icon: 'moon',
            title: 'Lunar Explorer',
            sub: 'LRO WAC mosaic · Global lunar surface',
            center: [0, 0],
            zoom: 2
        },
        mars: {
            name: 'Mars',
            icon: 'mars',
            title: 'Mars Explorer',
            sub: 'Mars Trek · Viking imagery',
            center: [0, 0],
            zoom: 2
        }
    };

    const TILE_SOURCES = {
        moon: {
            url: 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/{z}/{y}/{x}.jpg',
            attribution: 'NASA LRO WAC',
            maxZoom: 8
        },
        mars: {
            url: 'https://trek.nasa.gov/tiles/Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m/1.0.0/default/default028mm/{z}/{y}/{x}.jpg',
            attribution: 'NASA Mars Trek',
            maxZoom: 7
        }
    };

    const TOAST_ICONS = { success: '✓', error: '✕', warning: '!', info: 'i', mission: '★' };

    /* ---------- Game constants ---------- */
    const GAME_STORAGE_KEY = 'spectralvision_game_v1';
    const LEVELS = [0, 80, 200, 380, 600, 850, 1150, 1450];
    const RANKS = ['Cadet', 'Scout', 'Navigator', 'Cartographer', 'Commander', 'Trailblazer', 'Legend', 'Cosmic Legend'];
    const LAYER_MISSION_MAP = {
        'VIIRS_NOAA20_CorrectedReflectance_BandsM11-I2-I1': 'layer-false',
        'VIIRS_NOAA20_Land_Surface_Temp_Day': 'layer-temp',
        'VIIRS_NOAA20_NDSI_Snow_Cover': 'layer-snow',
        'VIIRS_Black_Marble': 'layer-night',
        'GHRSST_L4_MUR_Sea_Surface_Temperature': 'layer-ocean',
        'BlueMarble_ShadedRelief_Bathymetry': 'layer-floor'
    };

    const MISSIONS = [
        { id: 'first-steps', world: 'any', icon: 'pin', title: 'First Contact', desc: 'Place your first annotation on any world.', xp: 50, target: 1, progress: s => s.stats.annotations },
        { id: 'shape-shifter', world: 'any', icon: 'circle', title: 'Shape Shifter', desc: 'Draw a circle or a rectangle.', xp: 70, target: 1, progress: s => s.stats.shapes.filter(v => v === 'circle' || v === 'rectangle').length },
        { id: 'pathfinder', world: 'any', icon: 'compass', title: 'Pathfinder', desc: 'Search with coordinates (lat, lng) and jump there.', xp: 50, target: 1, progress: s => s.stats.searches },
        { id: 'signal-caller', world: 'any', icon: 'satellite', title: 'Signal Caller', desc: 'Copy a share link to your current view.', xp: 40, target: 1, progress: s => s.stats.shares },
        { id: 'deep-diver', world: 'any', icon: 'search', title: 'Deep Diver', desc: 'Zoom in to level 6 on any map.', xp: 60, target: 6, progress: s => s.stats.maxZoom },
        { id: 'editor', world: 'any', icon: 'edit', title: 'Fact Checker', desc: 'Edit an annotation you already saved.', xp: 50, target: 1, progress: s => s.stats.edits },
        { id: 'tour-guide', world: 'any', icon: 'rocket', title: 'Grand Tour', desc: 'Visit Earth, the Moon and Mars.', xp: 120, target: 3, progress: s => s.stats.worlds.length },

        { id: 'earth-visit', world: 'worldview', icon: 'earth', title: 'Blue Planet', desc: 'Open the Earth map.', xp: 30, target: 1, progress: s => s.stats.worlds.includes('worldview') ? 1 : 0 },
        { id: 'layer-false', world: 'worldview', icon: 'eye', title: 'Infrared Eye', desc: 'Open the False Color (Infrared) layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('VIIRS_NOAA20_CorrectedReflectance_BandsM11-I2-I1') ? 1 : 0 },
        { id: 'layer-temp', world: 'worldview', icon: 'thermometer', title: 'Heat Seeker', desc: 'Open the Land Surface Temperature layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('VIIRS_NOAA20_Land_Surface_Temp_Day') ? 1 : 0 },
        { id: 'layer-snow', world: 'worldview', icon: 'snowflake', title: 'Ice Watch', desc: 'Open the Snow & Ice Cover layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('VIIRS_NOAA20_NDSI_Snow_Cover') ? 1 : 0 },
        { id: 'layer-night', world: 'worldview', icon: 'city', title: 'City Lights', desc: 'Open the Night Lights layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('VIIRS_Black_Marble') ? 1 : 0 },
        { id: 'layer-ocean', world: 'worldview', icon: 'waves', title: 'Ocean Explorer', desc: 'Open the Sea Surface Temperature layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('GHRSST_L4_MUR_Sea_Surface_Temperature') ? 1 : 0 },
        { id: 'layer-floor', world: 'worldview', icon: 'map', title: 'Ocean Floor', desc: 'Open the Shaded Relief & Bathymetry layer.', xp: 60, target: 1, progress: s => s.stats.layers.includes('BlueMarble_ShadedRelief_Bathymetry') ? 1 : 0 },
        { id: 'water-watch', world: 'worldview', icon: 'drop', title: 'Water Watch', desc: 'Add a Water / Ice annotation on Earth.', xp: 90, target: 1, progress: s => s.stats.byWorldCategory.worldview.water || 0 },
        { id: 'time-traveler', world: 'worldview', icon: 'clock', title: 'Time Traveler', desc: 'View Earth imagery from two different dates.', xp: 60, target: 2, progress: s => s.stats.dates.length },

        { id: 'moon-visit', world: 'moon', icon: 'moon', title: 'Lunar Scout', desc: 'Open the Moon map.', xp: 30, target: 1, progress: s => s.stats.worlds.includes('moon') ? 1 : 0 },
        { id: 'crater-hunter', world: 'moon', icon: 'crater', title: 'Crater Hunter', desc: 'Add a Crater annotation on the Moon.', xp: 100, target: 1, progress: s => s.stats.byWorldCategory.moon.crater || 0 },
        { id: 'moon-mapper', world: 'moon', icon: 'moon', title: 'Moon Mapper', desc: 'Place 3 annotations on the Moon.', xp: 110, target: 3, progress: s => s.stats.byWorld.moon || 0 },

        { id: 'mars-visit', world: 'mars', icon: 'mars', title: 'Red Planet', desc: 'Open the Mars map.', xp: 30, target: 1, progress: s => s.stats.worlds.includes('mars') ? 1 : 0 },
        { id: 'mars-region', world: 'mars', icon: 'basin', title: 'Basin Broker', desc: 'Add a Region annotation on Mars.', xp: 100, target: 1, progress: s => s.stats.byWorldCategory.mars.region || 0 },
        { id: 'mars-mountain', world: 'mars', icon: 'mountain', title: 'Peak Finder', desc: 'Add a Mountain annotation on Mars.', xp: 100, target: 1, progress: s => s.stats.byWorldCategory.mars.mountain || 0 }
    ];

    /* Rover landing sites: quick facts for the learning tab. */
    const ROVER_SITES = {
        moon: [
            { icon: 'rover', name: 'Lunokhod 1', agency: 'Soviet Union · Luna 17', year: 1970, site: 'Mare Imbrium', lat: 38.24, lng: -35.0, fact: 'First wheeled rover on another world. It drove more than 10 km.' },
            { icon: 'rover', name: 'Apollo 15 Lunar Roving Vehicle', agency: 'NASA · Apollo 15', year: 1971, site: 'Hadley–Apennine', lat: 26.13, lng: 3.64, fact: 'First rover driven by astronauts. It carried two crew members and their tools.' },
            { icon: 'rover', name: 'Apollo 16 Lunar Roving Vehicle', agency: 'NASA · Apollo 16', year: 1972, site: 'Descartes Highlands', lat: -8.97, lng: 15.50, fact: 'Second rover with astronauts. It drove about 27 km in three days.' },
            { icon: 'rover', name: 'Apollo 17 Lunar Roving Vehicle', agency: 'NASA · Apollo 17', year: 1972, site: 'Taurus–Littrow', lat: 20.19, lng: 30.77, fact: 'Last rover with astronauts. It drove about 36 km, the longest Apollo rover trip.' },
            { icon: 'rover', name: 'Lunokhod 2', agency: 'Soviet Union · Luna 21', year: 1973, site: 'Le Monnier crater', lat: 25.85, lng: 30.45, fact: 'Drove about 39 km. That record stood for 41 years.' },
            { icon: 'rover', name: 'Yutu', agency: "China · Chang'e 3", year: 2013, site: 'Mare Imbrium', lat: 44.12, lng: -19.51, fact: 'First Moon rover from China. It worked for about 31 months.' },
            { icon: 'rover', name: 'Yutu-2', agency: "China · Chang'e 4", year: 2019, site: 'Von Kármán crater (far side)', lat: -45.44, lng: 177.60, fact: 'First rover on the far side of the Moon. It has worked longer than any other lunar rover.' },
            { icon: 'rover', name: 'Pragyan', agency: 'India · Chandrayaan-3', year: 2023, site: 'Near the south pole', lat: -69.37, lng: 32.32, fact: 'First rover near the south pole of the Moon. It found sulfur in the soil.' }
        ],
        mars: [
            { icon: 'rover', name: 'Sojourner', agency: 'NASA · Mars Pathfinder', year: 1997, site: 'Ares Vallis', lat: 19.13, lng: -33.21, fact: 'First rover on Mars. It was about the size of a microwave oven.' },
            { icon: 'rover', name: 'Spirit', agency: 'NASA · Mars Exploration Rover A', year: 2004, site: 'Gusev Crater', lat: -14.57, lng: 175.48, fact: 'Drove about 7.7 km. It found signs that ancient hot water once flowed there.' },
            { icon: 'rover', name: 'Opportunity', agency: 'NASA · Mars Exploration Rover B', year: 2004, site: 'Meridiani Planum', lat: -1.95, lng: -5.53, fact: 'Drove about 45 km over 14 years. That is farther than a marathon race.' },
            { icon: 'rover', name: 'Curiosity', agency: 'NASA · Mars Science Laboratory', year: 2012, site: 'Gale Crater', lat: -4.59, lng: 137.44, fact: 'A car-sized lab. It found that Gale Crater held a lake long ago.' },
            { icon: 'rover', name: 'Perseverance', agency: 'NASA · Mars 2020', year: 2021, site: 'Jezero Crater', lat: 18.44, lng: 77.45, fact: 'Collects rock samples for a future trip to Earth. It carried Ingenuity, the first helicopter to fly on another world.' },
            { icon: 'rover', name: 'Zhurong', agency: 'China · Tianwen-1', year: 2021, site: 'Utopia Planitia', lat: 25.10, lng: 109.91, fact: 'First Mars rover from China. It drove about 1.9 km and studied the plains for signs of water.' }
        ]
    };

    const PIN_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';

    /* SVG icons for the UI (no emoji). */
    const ICONS = {
        earth: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
        moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
        mars: '<circle cx="10" cy="14" r="6"/><path d="M14.5 9.5 21 3"/><path d="M16 3h5v5"/>',
        sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
        pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/>',
        circle: '<circle cx="12" cy="12" r="8"/>',
        rectangle: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
        compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5"/>',
        satellite: '<path d="M7 11a6 6 0 0 0 6 6"/><path d="M4 11a9 9 0 0 0 9 9"/><circle cx="7" cy="17" r="1.6"/><path d="m10 14 10-10"/><path d="M16 4h4v4"/>',
        search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.7" y2="16.7"/>',
        edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        rocket: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2 0-2.8a2 2 0 0 0-3 0z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9C13.6 4.2 16.7 3 20 3c0 3.3-1.2 6.4-5 8.9A22 22 0 0 1 12 15z"/><path d="M9 12H5s.5-3 2-4h4"/><path d="M12 15v4s3-.5 4-2v-4"/>',
        eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        thermometer: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
        snowflake: '<line x1="12" y1="2" x2="12" y2="22"/><line x1="4" y1="6" x2="20" y2="18"/><line x1="20" y1="6" x2="4" y2="18"/>',
        city: '<path d="M3 21h18"/><path d="M5 21V8l5-3v16"/><path d="M14 21V11l5 2v8"/><path d="M8 9v.01M8 13v.01M8 17v.01"/>',
        waves: '<path d="M2 8c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 5-2"/><path d="M2 14c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 5-2"/>',
        map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
        drop: '<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>',
        clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
        crater: '<circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="10" r="2.3"/><circle cx="15" cy="14.5" r="1.6"/><path d="M6 18l1.6-1.6"/>',
        mountain: '<path d="m3 20 6-11 4 7 2-3 6 7z"/><path d="m7.5 13 1.5 2 1.5-2"/>',
        basin: '<path d="M3 18h18"/><path d="m5 18 4.5-7 3 4.5 2-2.5 4.5 5"/>',
        rover: '<rect x="4" y="10" width="16" height="7" rx="2"/><circle cx="7.5" cy="18" r="2"/><circle cx="16.5" cy="18" r="2"/><path d="M8 10V7h8v3"/><path d="M12 7V4"/><circle cx="12" cy="3" r="1"/>',
        layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
        flame: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-5 .3 1.5 1 2.5 2 3 0-4 0-6 1-9z"/>',
        award: '<circle cx="12" cy="8" r="5"/><path d="M8.5 12.5 7 22l5-3 5 3-1.5-9.5"/>',
        target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
        flag: '<path d="M4 22V4"/><path d="M4 4h13l-2.5 4L17 12H4"/>'
    };
    function iconSvg(name, size = 16, className = '') {
        const body = ICONS[name] || ICONS.pin;
        return `<svg class="sv-icon${className ? ' ' + className : ''}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    }

    /* ---------- DOM refs ---------- */
    const landing = $('#landing');
    const mapDiv = $('#map');
    const leftStack = $('#leftStack');
    const controlsCard = $('#controlsCard');
    const layerControls = $('#layerControls');
    const sidebar = $('#sidebar');
    const annList = $('#annList');
    const coordText = $('#coordText');
    const zoomText = $('#zoomText');
    const modal = $('#modal');
    const shortcutsModal = $('#shortcutsModal');
    const fab = $('#btn-sidebar-fab');
    const dateInput = $('#imageryDate');
    const shapeSelect = $('#shapeType');
    const datasetSelect = $('#dataset');
    const categorySelect = $('#category');
    const usernameInput = $('#username');
    const noteInput = $('#note');
    const modalTitle = $('#modalTitle');
    const modalCoords = $('#modalCoords');
    const modalSave = $('#modalSave');
    const annSearch = $('#annSearch');
    const searchBox = $('#searchBox');
    const missionsModal = $('#missionsModal');
    const leaderboardModal = $('#leaderboardModal');
    const roversModal = $('#roversModal');

    /* ---------- State ---------- */
    let map = null;
    let activeTileLayer = null;
    let currentNasaLayer = null;
    let nasaLayers = [];
    let currentNasaLayerId = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';
    const FALLBACK_NASA_LAYER = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';
    let currentDataset = 'worldview';
    let markersLayerGroup = null;
    let annotationsCache = [];
    let socket = null;
    let placingMarker = false;
    let drawingShape = false;
    let currentShape = null;
    let currentShapeType = 'marker';
    let activeDrawCleanup = null;
    let lastClickLatLng = null;
    let editingId = null;
    let annFilter = '';
    let annCategory = 'all';
    let keyboardBound = false;
    let roverTab = 'moon';
    let boundariesActive = false;
    let boundaryLayerGroup = null;
    let searchPinLayer = null;
    let lastBoundaryData = null;
    let layersPanelOpen = true;
    let searchBusy = false;
    let lastTileErrorToast = 0;
    let statsTimer = null;
    const totals = { worldview: 0, moon: 0, mars: 0 };

    /* =========================================================
       Small helpers
       ========================================================= */
    function formatDate(date) {
        return date.toISOString().slice(0, 10);
    }

    function formatDateTime(value) {
        const d = new Date(value);
        return isNaN(d.getTime()) ? '—' : d.toLocaleString();
    }

    function setText(selector, value) {
        const el = $(selector);
        if (el) el.textContent = String(value);
    }

    function setIconHtml(selector, html) {
        const el = $(selector);
        if (el) el.innerHTML = html;
    }

    function escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const div = document.createElement('div');
        div.textContent = String(text);
        return div.innerHTML;
    }

    function getCategoryMeta(key) {
        return CATEGORIES[key] || CATEGORIES.general;
    }

    function avatarGradient(name) {
        const str = String(name || '?');
        let hash = 0;
        for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) % 360;
        return `linear-gradient(135deg, hsl(${hash} 72% 58%), hsl(${(hash + 48) % 360} 74% 48%))`;
    }

    function initials(name) {
        const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return '?';
        return parts.slice(0, 2).map(p => p[0]).join('').toUpperCase();
    }

    async function readError(res, fallback) {
        try {
            const data = await res.json();
            return data && data.error ? data.error : fallback;
        } catch (e) {
            return fallback;
        }
    }

    /* =========================================================
       Game state: XP, levels, missions, streak, leaderboard
       ========================================================= */
    function defaultGameState() {
        return {
            name: '',
            xp: 0,
            streak: 0,
            lastActiveDate: '',
            completed: {},
            stats: {
                worlds: [],
                layers: [],
                dates: [],
                annotations: 0,
                byWorld: { worldview: 0, moon: 0, mars: 0 },
                byCategory: {},
                byWorldCategory: { worldview: {}, moon: {}, mars: {} },
                shapes: [],
                edits: 0,
                searches: 0,
                shares: 0,
                maxZoom: 0
            }
        };
    }

    function loadGameState() {
        const base = defaultGameState();
        try {
            const raw = localStorage.getItem(GAME_STORAGE_KEY);
            if (!raw) return base;
            const saved = JSON.parse(raw);
            if (!saved || typeof saved !== 'object') return base;

            const state = { ...base, ...saved };
            const savedStats = saved.stats || {};
            const savedWorldCats = savedStats.byWorldCategory || {};

            state.stats = { ...base.stats, ...savedStats };
            state.stats.byWorld = { ...base.stats.byWorld, ...(savedStats.byWorld || {}) };
            state.stats.byCategory = { ...(savedStats.byCategory || {}) };
            state.stats.byWorldCategory = {
                worldview: { ...(savedWorldCats.worldview || {}) },
                moon: { ...(savedWorldCats.moon || {}) },
                mars: { ...(savedWorldCats.mars || {}) }
            };
            state.stats.worlds = Array.isArray(state.stats.worlds) ? state.stats.worlds : [];
            state.stats.layers = Array.isArray(state.stats.layers) ? state.stats.layers : [];
            state.stats.dates = Array.isArray(state.stats.dates) ? state.stats.dates : [];
            state.stats.shapes = Array.isArray(state.stats.shapes) ? state.stats.shapes : [];
            state.xp = Number(state.xp) || 0;
            state.streak = Number(state.streak) || 0;
            state.completed = state.completed && typeof state.completed === 'object' ? state.completed : {};
            return state;
        } catch (e) {
            return base;
        }
    }

    let game = loadGameState();
    let syncTimer = null;

    function saveGame() {
        try {
            localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
        } catch (e) {
            /* localStorage can be blocked or full; the game still works in memory */
        }
    }

    function playerName() {
        return (game.name || '').trim() || 'Explorer';
    }

    function levelInfo(xp) {
        let level = 1;
        for (let i = LEVELS.length - 1; i >= 0; i--) {
            if (xp >= LEVELS[i]) {
                level = i + 1;
                break;
            }
        }
        const base = LEVELS[level - 1] || 0;
        const next = LEVELS[level] !== undefined ? LEVELS[level] : null;
        const rank = RANKS[Math.min(level, RANKS.length) - 1];
        const pct = next === null ? 100 : Math.max(0, Math.min(100, Math.round(((xp - base) / (next - base)) * 100)));
        return { level, rank, base, next, pct };
    }

    function completedCount() {
        return MISSIONS.filter(m => game.completed[m.id]).length;
    }

    function renderGameHud() {
        const info = levelInfo(game.xp);
        setText('#gameName', playerName());
        setText('#gameRank', info.rank);
        setText('#gameLevel', info.level);
        setText('#xpText', info.next === null ? `${game.xp} XP · Max level` : `${game.xp} / ${info.next} XP`);
        const fill = $('#xpFill');
        if (fill) fill.style.width = `${info.pct}%`;
        setText('#streakCount', game.streak || 0);
        setText('#missionBadge', `${completedCount()}/${MISSIONS.length}`);
        setText('#missionsSummary', `${completedCount()} of ${MISSIONS.length} missions complete · ${game.xp} XP earned`);

        const nameInput = $('#playerName');
        if (nameInput && document.activeElement !== nameInput) nameInput.value = game.name || '';
        const hudName = $('#hudNameInput');
        if (hudName && document.activeElement !== hudName) hudName.value = game.name || '';
    }

    function celebrate() {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const colors = ['#6ea8ff', '#a78bfa', '#2dd4e8', '#34d399', '#fbbf24', '#fb7185'];
        for (let i = 0; i < 44; i++) {
            const piece = document.createElement('span');
            piece.className = 'confetti';
            piece.style.left = `${Math.random() * 100}vw`;
            piece.style.background = colors[i % colors.length];
            piece.style.animationDuration = `${(1.1 + Math.random() * 1.1).toFixed(2)}s`;
            piece.style.animationDelay = `${(Math.random() * 0.25).toFixed(2)}s`;
            piece.style.transform = `rotate(${Math.round(Math.random() * 360)}deg)`;
            document.body.appendChild(piece);
            setTimeout(() => piece.remove(), 2600);
        }
    }

    function evaluateMissions() {
        const beforeLevel = levelInfo(game.xp).level;
        const newly = [];
        MISSIONS.forEach(mission => {
            if (game.completed[mission.id]) return;
            const value = Math.min(Number(mission.progress(game)) || 0, mission.target);
            if (value >= mission.target) {
                game.completed[mission.id] = new Date().toISOString();
                game.xp += mission.xp;
                newly.push(mission);
            }
        });

        const after = levelInfo(game.xp);
        if (newly.length) {
            newly.forEach((mission, index) => {
                setTimeout(() => showToast(`Mission complete: ${mission.title} · +${mission.xp} XP`, 'mission', 3400), index * 480);
            });
            if (after.level > beforeLevel) {
                setTimeout(() => {
                    showToast(`Level up! Level ${after.level} — ${after.rank}`, 'success', 3800);
                    celebrate();
                }, newly.length * 480 + 260);
            }
        }
        return newly;
    }

    function commitGameChange() {
        evaluateMissions();
        saveGame();
        renderGameHud();
        renderMissions();
        if (nasaLayers.length) renderNasaLayers();
        scheduleSync();
    }

    function renderMissions() {
        const wrap = $('#missionList');
        if (!wrap) return;

        const groups = [
            { key: 'worldview', title: 'Earth missions', icon: 'earth' },
            { key: 'moon', title: 'Moon missions', icon: 'moon' },
            { key: 'mars', title: 'Mars missions', icon: 'mars' },
            { key: 'any', title: 'Missions for every world', icon: 'sparkles' }
        ];
        wrap.innerHTML = '';

        groups.forEach(group => {
            const missions = MISSIONS.filter(m => m.world === group.key);
            if (!missions.length) return;

            const doneInGroup = missions.filter(m => game.completed[m.id]).length;
            const section = document.createElement('section');
            section.className = 'mission-group';

            const head = document.createElement('div');
            head.className = 'mission-group-head';
            head.innerHTML = `<span>${iconSvg(group.icon, 15)} ${group.title}</span><small>${doneInGroup}/${missions.length} complete</small>`;

            const grid = document.createElement('div');
            grid.className = 'mission-grid';

            missions.forEach(mission => {
                const done = !!game.completed[mission.id];
                const progress = Math.min(Number(mission.progress(game)) || 0, mission.target);
                const pct = Math.round((progress / mission.target) * 100);

                const card = document.createElement('article');
                card.className = 'mission-card' + (done ? ' done' : '');
                card.innerHTML = `
                    <div class="mission-top">
                        <span class="mission-icon" aria-hidden="true">${iconSvg(mission.icon, 17)}</span>
                        <div class="mission-info">
                            <strong>${escapeHtml(mission.title)}</strong>
                            <span>${escapeHtml(mission.desc)}</span>
                        </div>
                        <span class="mission-reward">+${mission.xp} XP</span>
                    </div>
                    <div class="mission-bottom">
                        <div class="mission-progress">
                            <div class="progress-track"><div class="progress-fill" style="width:${done ? 100 : pct}%"></div></div>
                            <small>${done ? 'Completed' : `${progress} / ${mission.target}`}</small>
                        </div>
                        ${done
                            ? '<span class="mission-done">✓ Done</span>'
                            : (mission.world !== 'any' ? `<button type="button" class="mission-go" data-world="${mission.world}">Go</button>` : '')}
                    </div>
                `;
                grid.appendChild(card);
            });

            section.append(head, grid);
            wrap.appendChild(section);
        });
    }

    function openMissions() {
        closeRovers();
        renderMissions();
        renderGameHud();
        if (missionsModal) missionsModal.classList.add('show');
        scheduleSync();
    }

    function closeMissions() {
        if (missionsModal) missionsModal.classList.remove('show');
    }

    function openLeaderboard() {
        closeRovers();
        if (leaderboardModal) leaderboardModal.classList.add('show');
        renderGameHud();
        loadLeaderboard();
    }

    function closeLeaderboard() {
        if (leaderboardModal) leaderboardModal.classList.remove('show');
    }

    /* ---------- Rover landing sites learning tab ---------- */
    function renderRovers() {
        const wrap = $('#roverList');
        if (!wrap) return;
        const list = ROVER_SITES[roverTab] || [];
        $$('.rover-tab').forEach(tab => {
            const active = tab.dataset.roverTab === roverTab;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        wrap.innerHTML = list.map((site, index) => `
            <article class="rover-card">
                <div class="rover-top">
                    <div class="rover-name">
                        <span class="rover-icon" aria-hidden="true">${iconSvg(site.icon, 18)}</span>
                        <div>
                            <strong>${escapeHtml(site.name)}</strong>
                            <span>${escapeHtml(site.agency)}</span>
                        </div>
                    </div>
                    <span class="rover-year">${site.year}</span>
                </div>
                <div class="rover-site">
                    <small>Landing site</small>
                    <strong>${escapeHtml(site.site)}</strong>
                </div>
                <p class="rover-fact">${escapeHtml(site.fact)}</p>
                <div class="rover-bottom">
                    <span class="rover-coords">${site.lat.toFixed(2)}°, ${site.lng.toFixed(2)}°</span>
                    <button type="button" class="rover-view" data-rover-index="${index}">View site</button>
                </div>
            </article>`).join('');
    }

    function openRovers(tab) {
        if (tab && ROVER_SITES[tab]) roverTab = tab;
        closeMissions();
        closeLeaderboard();
        closeShortcuts();
        renderRovers();
        if (roversModal) roversModal.classList.add('show');
    }

    function closeRovers() {
        if (roversModal) roversModal.classList.remove('show');
    }

    async function viewRoverSite(world, index) {
        const site = (ROVER_SITES[world] || [])[index];
        if (!site || !map) return;
        closeRovers();
        if (currentDataset !== world) {
            await setDataset(world);
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        if (!map) return;
        const target = [site.lat, site.lng];
        map.flyTo(target, 6, { duration: 1.1 });
        showToast(`Flying to ${site.name} landing site`, 'info', 2400);
        setTimeout(() => {
            if (!map) return;
            L.popup({ maxWidth: 280, autoPan: false })
                .setLatLng(target)
                .setContent(`<div class="popup"><div class="popup-top"><strong class="popup-user">${escapeHtml(site.name)}</strong><span class="popup-tag">${site.year}</span></div><p class="popup-note">${escapeHtml(site.site)}. ${escapeHtml(site.fact)}</p><div class="popup-meta">${site.lat.toFixed(2)}°, ${site.lng.toFixed(2)}°</div></div>`)
                .openOn(map);
        }, 1400);
    }

    function scheduleSync() {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(syncLeaderboard, 600);
    }

    async function syncLeaderboard() {
        if (!game.name && !game.xp && !completedCount()) return;
        const info = levelInfo(game.xp);
        try {
            const res = await fetch(`${backendAPI}/players`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: playerName(),
                    xp: game.xp,
                    level: info.level,
                    missions: completedCount()
                })
            });
            if (res.ok && leaderboardModal && leaderboardModal.classList.contains('show')) {
                loadLeaderboard();
            }
        } catch (e) {
            /* offline play still works; the board syncs when the server is back */
        }
    }

    async function loadLeaderboard() {
        const list = $('#leaderboardList');
        if (!list) return;
        try {
            const res = await fetch(`${backendAPI}/leaderboard`);
            if (!res.ok) throw new Error('Leaderboard failed');
            const rows = await res.json();
            renderLeaderboard(rows);
        } catch (e) {
            list.innerHTML = '<div class="ann-empty"><strong>Leaderboard unavailable</strong><span>Check your connection and try again.</span></div>';
        }
    }

    function renderLeaderboard(rows) {
        const list = $('#leaderboardList');
        if (!list) return;
        if (!Array.isArray(rows) || !rows.length) {
            list.innerHTML = '<div class="ann-empty"><strong>No explorers yet</strong><span>Finish a mission to put your name on the board.</span></div>';
            return;
        }

        const me = playerName().toLowerCase();
        list.innerHTML = '';
        rows.forEach(row => {
            const info = levelInfo(Number(row.xp) || 0);
            const isMe = String(row.name).toLowerCase() === me;
            const item = document.createElement('div');
            item.className = 'lb-row' + (isMe ? ' me' : '');
            item.innerHTML = `
                <span class="lb-rank">${Number(row.rank) || '–'}</span>
                <span class="lb-info">
                    <strong>${escapeHtml(row.name)}${isMe ? ' (you)' : ''}</strong>
                    <small>Level ${info.level} · ${escapeHtml(info.rank)} · ${Number(row.missions) || 0} missions</small>
                </span>
                <span class="lb-xp">${Number(row.xp) || 0} XP</span>
            `;
            list.appendChild(item);
        });
    }

    function setPlayerName(raw, options = {}) {
        const clean = String(raw || '').trim().slice(0, 24);
        if (!clean && !options.allowEmpty) return;
        game.name = clean;
        saveGame();
        renderGameHud();
        if (options.toast) showToast(`Good luck, ${playerName()}!`, 'success', 2400);
        scheduleSync();
    }

    function markActiveToday() {
        const today = formatDate(new Date());
        if (game.lastActiveDate === today) return;
        const yesterday = new Date();
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        const wasYesterday = game.lastActiveDate === formatDate(yesterday);
        game.streak = wasYesterday ? (game.streak || 0) + 1 : 1;
        game.lastActiveDate = today;
        if (game.streak >= 2) {
            game.xp += 20;
            setTimeout(() => showToast(`Day streak ${game.streak}! Bonus +20 XP`, 'mission', 3200), 700);
        }
        commitGameChange();
    }

    function recordWorldVisit(dataset) {
        if (!DATASETS[dataset]) return;
        if (!game.stats.worlds.includes(dataset)) {
            game.stats.worlds.push(dataset);
            commitGameChange();
        }
    }

    function recordLayerUsed(layerId) {
        if (!layerId) return;
        if (!game.stats.layers.includes(layerId)) {
            game.stats.layers.push(layerId);
            commitGameChange();
        }
    }

    function recordDateUsed(date) {
        if (!date || currentDataset !== 'worldview') return;
        if (!game.stats.dates.includes(date)) {
            game.stats.dates.push(date);
            commitGameChange();
        }
    }

    function recordAnnotation(annotation) {
        if (!annotation) return;
        const world = annotation.dataset || currentDataset;
        const category = annotation.category || 'general';
        game.stats.annotations += 1;
        game.stats.byWorld[world] = (game.stats.byWorld[world] || 0) + 1;
        game.stats.byCategory[category] = (game.stats.byCategory[category] || 0) + 1;
        game.stats.byWorldCategory[world] = game.stats.byWorldCategory[world] || {};
        game.stats.byWorldCategory[world][category] = (game.stats.byWorldCategory[world][category] || 0) + 1;
        if (annotation.shape_type && !game.stats.shapes.includes(annotation.shape_type)) {
            game.stats.shapes.push(annotation.shape_type);
        }
        commitGameChange();
    }

    function recordEdit() {
        game.stats.edits += 1;
        commitGameChange();
    }

    function recordCoordinateSearch() {
        game.stats.searches += 1;
        commitGameChange();
    }

    function recordShare() {
        game.stats.shares += 1;
        commitGameChange();
    }

    function recordZoom(zoom) {
        if (!Number.isFinite(zoom)) return;
        if (zoom > game.stats.maxZoom) {
            game.stats.maxZoom = zoom;
            commitGameChange();
        }
    }

    /* =========================================================
       Visual effects
       ========================================================= */
    function createParticles() {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const wrap = document.createElement('div');
        wrap.className = 'particles';
        wrap.setAttribute('aria-hidden', 'true');
        document.body.appendChild(wrap);

        const count = window.innerWidth < 700 ? 36 : 80;
        for (let i = 0; i < count; i++) {
            const star = document.createElement('span');
            star.className = 'particle';
            const size = (Math.random() * 1.6 + 0.8).toFixed(2);
            star.style.width = `${size}px`;
            star.style.height = `${size}px`;
            star.style.left = `${(Math.random() * 100).toFixed(2)}%`;
            star.style.top = `${(Math.random() * 100).toFixed(2)}%`;
            star.style.animationDuration = `${(3 + Math.random() * 6).toFixed(2)}s`;
            star.style.animationDelay = `${(-Math.random() * 8).toFixed(2)}s`;
            wrap.appendChild(star);
        }
    }

    function showToast(message, type = 'info', duration = 3200) {
        const stack = $('#toastStack');
        if (!stack) return;
        while (stack.children.length >= 3) stack.firstElementChild.remove();

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'status');

        const icon = document.createElement('span');
        icon.className = 'toast-icon';
        icon.textContent = TOAST_ICONS[type] || TOAST_ICONS.info;

        const msg = document.createElement('span');
        msg.className = 'toast-msg';
        msg.textContent = message;

        toast.append(icon, msg);
        stack.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('out');
            setTimeout(() => toast.remove(), 260);
        }, duration);
    }

    /* =========================================================
       Imagery date
       ========================================================= */
    function initDateInput() {
        if (!dateInput) return;
        const today = new Date();
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        dateInput.max = formatDate(today);
        dateInput.min = '2015-01-01';
        dateInput.value = formatDate(yesterday);
    }

    /* =========================================================
       Map + layers
       ========================================================= */
    function onTileError() {
        const now = Date.now();
        if (now - lastTileErrorToast > 15000) {
            lastTileErrorToast = now;
            showToast('Some tiles could not load. Try another date or layer.', 'warning', 3600);
        }
    }

    function nativeZoomFromUrl(url) {
        const match = url.match(/Level(\d+)/);
        return match ? parseInt(match[1], 10) : 8;
    }

    function createNasaTileLayer(layerId, date) {
        const cfg = nasaLayers.find(l => l.id === layerId);
        if (!cfg) return null;
        const url = cfg.wmtsUrl.replace('{time}', date);
        const nativeZoom = nativeZoomFromUrl(url);
        const layer = L.tileLayer(url, {
            attribution: 'NASA GIBS',
            maxNativeZoom: nativeZoom,
            maxZoom: Math.min(nativeZoom + 2, 11),
            crossOrigin: true,
            detectRetina: false
        });

        // Some GIBS layers do not cover every date. If a layer fails to load
        // any tile, quietly switch to a current layer that has imagery.
        let loads = 0;
        let errors = 0;
        let switched = false;
        layer.on('tileload', () => { loads++; });
        layer.on('tileerror', () => {
            errors++;
            onTileError();
            if (!switched && loads === 0 && errors >= 3 && layer === activeTileLayer && currentDataset === 'worldview') {
                switched = true;
                const fallback = nasaLayers.find(l => l.id === FALLBACK_NASA_LAYER && l.id !== layerId)
                    || nasaLayers.find(l => l.id !== layerId);
                if (fallback) {
                    showToast(`${cfg.name} has no imagery for ${date}. Switched to ${fallback.name}.`, 'warning', 4500);
                    switchNasaLayer(fallback.id);
                }
            }
        });
        return layer;
    }

    function createBodyTileLayer(dataset) {
        const src = TILE_SOURCES[dataset];
        if (!src) return null;
        const layer = L.tileLayer(src.url, {
            attribution: src.attribution,
            maxZoom: src.maxZoom + 1,
            maxNativeZoom: src.maxZoom
        });
        layer.on('tileerror', onTileError);
        return layer;
    }

    function setBaseLayer(layer) {
        if (!map) return;
        if (activeTileLayer) {
            try { map.removeLayer(activeTileLayer); } catch (e) { /* already removed */ }
        }
        activeTileLayer = layer;
        if (layer) layer.addTo(map);
    }

    function createMap() {
        map = L.map('map', {
            center: DATASETS.worldview.center,
            zoom: DATASETS.worldview.zoom,
            minZoom: 1,
            worldCopyJump: true,
            zoomControl: false,
            preferCanvas: true
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

        markersLayerGroup = L.layerGroup().addTo(map);
        boundaryLayerGroup = L.layerGroup().addTo(map);
        searchPinLayer = L.layerGroup().addTo(map);

        map.on('mousemove', (e) => {
            if (coordText) {
                coordText.textContent = `Lat: ${e.latlng.lat.toFixed(5)} · Lng: ${e.latlng.lng.toFixed(5)}`;
            }
        });

        map.on('zoomend', () => {
            updateZoomText();
            recordZoom(map.getZoom());
        });
        updateZoomText();

        map.on('contextmenu', (e) => {
            if (e.originalEvent) e.originalEvent.preventDefault();
            if (!map) return;
            cancelDrawing(true);
            lastClickLatLng = e.latlng;
            currentShapeType = 'marker';
            editingId = null;
            updateModalMode();
            openModal(e.latlng);
        });
    }

    function updateZoomText() {
        if (zoomText && map) zoomText.textContent = `Zoom ${map.getZoom()}`;
    }

    async function loadNasaLayers() {
        try {
            const res = await fetch(`${backendAPI}/nasa-layers`);
            if (!res.ok) throw new Error('Bad response');
            nasaLayers = await res.json();
            renderNasaLayers();
        } catch (e) {
            console.error('Failed to load NASA layers:', e);
            const list = $('.layer-list');
            if (list) list.innerHTML = '<div class="empty-note">Unable to load NASA layers</div>';
            showToast('Failed to load NASA layers', 'error');
        }
    }

    function renderNasaLayers() {
        const list = $('#layerControls .layer-list');
        if (!list) return;
        if (!nasaLayers.length) return;

        list.innerHTML = '';
        nasaLayers.forEach(layer => {
            const item = document.createElement('div');
            const isBoundary = layer.id === BOUNDARY_LAYER_ID;
            const isActive = isBoundary ? boundariesActive : (!boundariesActive && layer.id === currentNasaLayerId);
            item.className = 'layer-item' + (isBoundary ? ' boundary-layer' : '') + (isActive ? ' active' : '');
            item.setAttribute('role', 'button');
            item.setAttribute('tabindex', '0');
            item.setAttribute('aria-pressed', isActive ? 'true' : 'false');

            const radio = document.createElement('span');
            radio.className = 'layer-radio';

            const meta = document.createElement('span');
            meta.className = 'layer-meta';

            const name = document.createElement('span');
            name.className = 'layer-name';
            name.textContent = layer.name;

            const desc = document.createElement('span');
            desc.className = 'layer-desc';
            desc.textContent = layer.description;

            meta.append(name, desc);

            const missionId = LAYER_MISSION_MAP[layer.id];
            if (missionId && layer.mission) {
                const missionDone = !!game.completed[missionId];
                const missionTag = document.createElement('span');
                missionTag.className = 'layer-mission' + (missionDone ? ' done' : '');
                missionTag.textContent = missionDone ? `Mission complete: ${layer.mission}` : `Mission: ${layer.mission}`;
                meta.appendChild(missionTag);
            }

            if (isBoundary) {
                const tag = document.createElement('span');
                tag.className = 'layer-mission boundary-tag' + (boundariesActive ? ' done' : '');
                tag.textContent = boundariesActive ? 'Active — search a place to draw borders' : 'Auto on search';
                meta.appendChild(tag);
            }

            item.append(radio, meta);

            const activate = () => switchNasaLayer(layer.id);
            item.addEventListener('click', activate);
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate();
                }
            });

            list.appendChild(item);
        });
    }

    function switchNasaLayer(layerId) {
        if (currentDataset !== 'worldview' || !map) return;
        if (layerId === BOUNDARY_LAYER_ID) {
            toggleBoundaryLayer();
            return;
        }
        const cfg = nasaLayers.find(l => l.id === layerId);
        if (!cfg) return;

        boundariesActive = false;
        clearBoundaryOverlay();
        currentNasaLayerId = layerId;
        currentNasaLayer = createNasaTileLayer(layerId, dateInput.value);
        setBaseLayer(currentNasaLayer);
        renderNasaLayers();
        recordLayerUsed(layerId);
        showToast(`Layer: ${cfg.name}`, 'success', 2000);
    }

    function updateDatasetUI(dataset) {
        const meta = DATASETS[dataset];
        if (datasetSelect) datasetSelect.value = dataset;
        setIconHtml('#brandIcon', iconSvg(meta.icon, 18));
        setText('#brandTitle', meta.title);
        setText('#brandSub', meta.sub);
        setIconHtml('#currentDatasetIcon', iconSvg(meta.icon, 15));
        setText('#currentDatasetName', meta.name);

        const dateControl = $('#dateControl');
        if (dateControl) dateControl.style.display = dataset === 'worldview' ? 'flex' : 'none';
        updateLayersPanelVisibility();
    }

    async function applyDataset(dataset, opts = {}) {
        currentDataset = dataset;
        updateDatasetUI(dataset);
        recordWorldVisit(dataset);

        if (dataset === 'worldview') {
            if (!nasaLayers.length) await loadNasaLayers();
            currentNasaLayer = createNasaTileLayer(currentNasaLayerId, dateInput.value);
            setBaseLayer(currentNasaLayer);
            renderNasaLayers();
            recordLayerUsed(currentNasaLayerId);
            recordDateUsed(dateInput.value);
        } else {
            boundariesActive = false;
            clearBoundaryOverlay();
            setBaseLayer(createBodyTileLayer(dataset));
        }

        if (map) {
            const meta = DATASETS[dataset];
            const deep = opts.deep;
            if (deep && deep.lat !== null && deep.lng !== null) {
                map.setView([deep.lat, deep.lng], deep.zoom || meta.zoom, { animate: false });
            } else if (opts.immediate) {
                map.setView(meta.center, meta.zoom, { animate: false });
            } else {
                map.flyTo(meta.center, meta.zoom, { duration: 0.8 });
            }
            updateZoomText();
            recordZoom(map.getZoom());
        }
    }

    async function setDataset(dataset) {
        if (!DATASETS[dataset]) return;
        if (!map) {
            initMap(dataset);
            return;
        }
        if (dataset === currentDataset) return;
        await applyDataset(dataset);
        loadAnnotations(dataset);
        showToast(`Switched to ${DATASETS[dataset].name} view`, 'info', 2200);
    }

    async function initMap(dataset, opts = {}) {
        if (!DATASETS[dataset]) dataset = 'worldview';

        if (landing) {
            landing.classList.add('is-leaving');
            landing.style.display = 'none';
        }
        mapDiv.classList.add('show');
        leftStack.style.display = 'flex';
        sidebar.style.display = 'flex';
        const hud = $('#coordHud');
        if (hud) hud.style.display = 'inline-flex';
        toggleSidebar(true);

        markActiveToday();
        if (!map) createMap();

        await applyDataset(dataset, opts);
        loadAnnotations(dataset);
        initSocket();
        initKeyboard();
    }

    function animateLandingExit() {
        if (!landing) return;
        landing.classList.add('is-leaving');
        setTimeout(() => { landing.style.display = 'none'; }, 420);
    }

    /* =========================================================
       Annotations
       ========================================================= */
    function pinIcon(color) {
        return L.divIcon({
            className: 'sv-marker',
            html: `<span class="sv-pin" style="--pin:${color}">${PIN_SVG}</span>`,
            iconSize: [30, 42],
            iconAnchor: [15, 40],
            popupAnchor: [0, -36]
        });
    }

    function shapeStyle(color) {
        return { color, fillColor: color, fillOpacity: 0.16, weight: 2, opacity: 0.95 };
    }

    function buildPopupHtml(annotation) {
        const cat = getCategoryMeta(annotation.category);
        const noteHtml = annotation.note
            ? `<p class="popup-note">${escapeHtml(annotation.note)}</p>`
            : '<p class="popup-note is-empty">No note</p>';

        return `
            <div class="popup">
                <div class="popup-top">
                    <span class="popup-user">${escapeHtml(annotation.user)}</span>
                    <span class="popup-tag" style="--tag:${cat.color}">${escapeHtml(cat.label)}</span>
                </div>
                ${noteHtml}
                <div class="popup-meta">${escapeHtml(formatDateTime(annotation.created_at))} · ${Number(annotation.lat).toFixed(3)}, ${Number(annotation.lng).toFixed(3)}</div>
                <div class="popup-actions">
                    <button type="button" class="popup-btn" onclick="window.editAnnotation(${Number(annotation.id)})">Edit</button>
                    <button type="button" class="popup-btn danger" onclick="window.deleteAnnotation(${Number(annotation.id)})">Delete</button>
                </div>
            </div>
        `;
    }

    function addAnnotationMarker(annotation, panTo = false) {
        if (!markersLayerGroup || !map) return null;

        const cat = getCategoryMeta(annotation.category);
        const shapeData = annotation.shape_data || {};
        let layer = null;

        if (annotation.shape_type === 'circle') {
            const center = Array.isArray(shapeData.center) ? shapeData.center : [annotation.lat, annotation.lng];
            const radius = typeof shapeData.radius === 'number' && shapeData.radius > 0 ? shapeData.radius : 100000;
            layer = L.circle(center, { radius, ...shapeStyle(cat.color) });
        } else if (annotation.shape_type === 'rectangle' && typeof shapeData.bounds === 'string') {
            const parts = shapeData.bounds.split(',').map(Number);
            if (parts.length === 4 && parts.every(Number.isFinite)) {
                const [west, south, east, north] = parts;
                layer = L.rectangle([[south, west], [north, east]], shapeStyle(cat.color));
            }
        }

        if (!layer) {
            layer = L.marker([annotation.lat, annotation.lng], {
                icon: pinIcon(cat.color),
                riseOnHover: true
            });
        }

        layer._annId = annotation.id;
        layer.bindPopup(buildPopupHtml(annotation));
        layer.on('click', () => setActiveAnnItem(annotation.id));
        layer.addTo(markersLayerGroup);

        if (panTo && map) {
            map.flyTo([annotation.lat, annotation.lng], Math.max(map.getZoom(), 7), { duration: 0.7 });
            setTimeout(() => {
                if (layer && layer.openPopup) layer.openPopup();
            }, 500);
        }
        return layer;
    }

    function renderAllMarkers() {
        if (!markersLayerGroup) return;
        markersLayerGroup.clearLayers();
        annotationsCache
            .filter(a => a.dataset === currentDataset)
            .forEach(a => addAnnotationMarker(a));
    }

    function setActiveAnnItem(id) {
        $$('.ann-item', annList).forEach(item => {
            item.classList.toggle('active', Number(item.dataset.id) === Number(id));
        });
    }

    function focusAnnotation(id) {
        const annotation = annotationsCache.find(a => a.id === id);
        if (!annotation || !map) return;
        map.flyTo([annotation.lat, annotation.lng], Math.max(map.getZoom(), 7), { duration: 0.7 });
        setActiveAnnItem(id);
        setTimeout(() => {
            if (!markersLayerGroup) return;
            markersLayerGroup.eachLayer(layer => {
                if (layer._annId === id && layer.openPopup) layer.openPopup();
            });
        }, 500);
    }

    async function loadAnnotations(dataset) {
        if (!annList) return;
        if (markersLayerGroup) markersLayerGroup.clearLayers();
        annList.innerHTML = '<div class="ann-empty"><strong>Loading notes…</strong><span>Fetching annotations for this world.</span></div>';

        try {
            const res = await fetch(`${backendAPI}/annotations?dataset=${encodeURIComponent(dataset)}`);
            if (!res.ok) throw new Error('Failed to fetch annotations');
            const data = await res.json();
            if (dataset !== currentDataset) return;

            annotationsCache = Array.isArray(data) ? data.filter(a => a.dataset === dataset) : [];
            renderAllMarkers();
            renderAnnList();
            updateSidebarCount();
            refreshStats();
        } catch (e) {
            console.warn('Could not load annotations:', e);
            annotationsCache = [];
            renderAnnList();
            updateSidebarCount();
            showToast('Unable to load annotations', 'warning', 3000);
        }
    }

    function renderAnnList() {
        if (!annList) return;

        const query = annFilter.trim().toLowerCase();
        const sorted = annotationsCache
            .filter(a => a.dataset === currentDataset)
            .filter(a => annCategory === 'all' || (a.category || 'general') === annCategory)
            .filter(a => {
                if (!query) return true;
                const haystack = [a.user, a.note, getCategoryMeta(a.category).label].join(' ').toLowerCase();
                return haystack.includes(query);
            })
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        annList.innerHTML = '';

        if (!sorted.length) {
            const total = annotationsCache.filter(a => a.dataset === currentDataset).length;
            annList.innerHTML = total === 0
                ? '<div class="ann-empty"><strong>No notes yet</strong><span>Right-click anywhere on the map to add the first annotation.</span></div>'
                : '<div class="ann-empty"><strong>No matching notes</strong><span>Try another search or category filter.</span></div>';
            return;
        }

        sorted.forEach(annotation => {
            const cat = getCategoryMeta(annotation.category);
            const item = document.createElement('div');
            item.className = 'ann-item';
            item.dataset.id = annotation.id;
            item.innerHTML = `
                <div class="ann-head">
                    <span class="ann-avatar" style="--avatar:${avatarGradient(annotation.user)}">${escapeHtml(initials(annotation.user))}</span>
                    <span class="ann-user">
                        <b>${escapeHtml(annotation.user)}</b>
                        <small>${escapeHtml(formatDateTime(annotation.created_at))}</small>
                    </span>
                    <span class="ann-tag" style="--tag:${cat.color}"><span class="dot"></span>${escapeHtml(cat.label)}</span>
                </div>
                <div class="ann-note ${annotation.note ? '' : 'is-empty'}">${annotation.note ? escapeHtml(annotation.note) : 'No note'}</div>
                <div class="ann-foot">
                    <span class="ann-coords">${Number(annotation.lat).toFixed(3)}, ${Number(annotation.lng).toFixed(3)}</span>
                    <span class="ann-actions">
                        <button type="button" class="ann-btn" data-action="edit">Edit</button>
                        <button type="button" class="ann-btn danger" data-action="delete">Delete</button>
                    </span>
                </div>
            `;
            annList.appendChild(item);
        });
    }

    function renderCategoryChips() {
        const wrap = $('#categoryChips');
        if (!wrap) return;
        wrap.innerHTML = '';

        const entries = [['all', { label: 'All', color: '#e9edf9' }], ...Object.entries(CATEGORIES)];
        entries.forEach(([key, meta]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'chip' + (annCategory === key ? ' active' : '');
            btn.setAttribute('aria-pressed', annCategory === key ? 'true' : 'false');

            const dot = document.createElement('span');
            dot.className = 'dot';
            dot.style.setProperty('--chip', meta.color);

            btn.append(dot, document.createTextNode(meta.label));
            btn.addEventListener('click', () => {
                annCategory = key;
                renderCategoryChips();
                renderAnnList();
            });
            wrap.appendChild(btn);
        });
    }

    function upsertLocal(annotation) {
        const idx = annotationsCache.findIndex(a => a.id === annotation.id);
        if (idx === -1) annotationsCache.push(annotation);
        else annotationsCache[idx] = annotation;
        renderAllMarkers();
        renderAnnList();
        updateSidebarCount();
        refreshStats();
    }

    function removeLocal(id) {
        annotationsCache = annotationsCache.filter(a => a.id !== id);
        renderAllMarkers();
        renderAnnList();
        updateSidebarCount();
        refreshStats();
    }

    async function refreshStats() {
        let total = 0;
        let players = 0;
        try {
            const res = await fetch(`${backendAPI}/stats`);
            if (!res.ok) throw new Error('Stats failed');
            const data = await res.json();
            const by = data.byDataset || {};
            totals.worldview = Number(by.worldview) || 0;
            totals.moon = Number(by.moon) || 0;
            totals.mars = Number(by.mars) || 0;
            total = Number(data.total) || 0;
            players = Number(data.players) || 0;
        } catch (e) {
            totals.worldview = 0;
            totals.moon = 0;
            totals.mars = 0;
        }
        setText('#statEarth', totals.worldview);
        setText('#statMoon', totals.moon);
        setText('#statMars', totals.mars);
        setText('#landingTotal', total);
        setText('#landingPlayers', players);
        updateSidebarCount();
    }

    function refreshStatsDebounced() {
        clearTimeout(statsTimer);
        statsTimer = setTimeout(refreshStats, 450);
    }

    function updateSidebarCount() {
        const count = annotationsCache.filter(a => a.dataset === currentDataset).length;
        setText('#annCount', count);
        setText('#fabCount', count);
    }

    /* =========================================================
       Realtime
       ========================================================= */
    function initSocket() {
        if (socket || typeof window.io !== 'function') return;
        try {
            socket = window.io();

            socket.on('new_annotation', (annotation) => {
                handleRemoteUpsert(annotation, true);
            });

            socket.on('annotation_updated', (annotation) => {
                handleRemoteUpsert(annotation, false);
            });

            socket.on('annotation_deleted', (id) => {
                if (annotationsCache.some(a => a.id === id)) {
                    removeLocal(id);
                } else {
                    refreshStatsDebounced();
                }
            });

            socket.on('leaderboard_updated', () => {
                if (leaderboardModal && leaderboardModal.classList.contains('show')) loadLeaderboard();
            });
        } catch (e) {
            console.warn('Socket.IO not available:', e);
        }
    }

    function handleRemoteUpsert(annotation, isNew) {
        if (!annotation || typeof annotation !== 'object') return;
        if (annotation.dataset !== currentDataset || !markersLayerGroup) {
            refreshStatsDebounced();
            return;
        }

        const idx = annotationsCache.findIndex(a => a.id === annotation.id);
        if (idx === -1) {
            annotationsCache.push(annotation);
            if (isNew) showToast(`${annotation.user} added a note`, 'info', 2400);
        } else {
            annotationsCache[idx] = { ...annotationsCache[idx], ...annotation };
        }
        renderAllMarkers();
        renderAnnList();
        updateSidebarCount();
        refreshStatsDebounced();
    }

    /* =========================================================
       Drawing + modal
       ========================================================= */
    function startMarkerPlacement() {
        if (!map) {
            showToast('Please wait for the map to load', 'warning');
            return;
        }
        cancelDrawing(true);
        currentShapeType = (shapeSelect && shapeSelect.value) || 'marker';

        if (currentShapeType === 'circle') startCircleDrawing();
        else if (currentShapeType === 'rectangle') startRectangleDrawing();
        else startSimpleMarker();
    }

    function startSimpleMarker() {
        placingMarker = true;
        map.getContainer().style.cursor = 'crosshair';
        showToast('Click the map to place a marker', 'info', 2200);

        const clickHandler = (e) => {
            cleanup();
            placingMarker = false;
            map.getContainer().style.cursor = '';
            lastClickLatLng = e.latlng;
            currentShapeType = 'marker';
            editingId = null;
            updateModalMode();
            openModal(e.latlng);
        };
        const cleanup = () => {
            if (map) map.off('click', clickHandler);
            activeDrawCleanup = null;
        };
        activeDrawCleanup = cleanup;
        map.on('click', clickHandler);
    }

    function startCircleDrawing() {
        drawingShape = true;
        map.getContainer().style.cursor = 'crosshair';
        showToast('Click to set the center, then click again to set the radius', 'info', 3000);

        let center = null;
        let circle = null;

        const clickHandler = (e) => {
            if (!center) {
                center = e.latlng;
                circle = L.circle(center, { radius: 0, ...shapeStyle('#6ea8ff') }).addTo(map);
                currentShape = circle;
                return;
            }
            circle.setRadius(Math.max(map.distance(center, e.latlng), 1));
            finish();
        };

        const moveHandler = (e) => {
            if (center && circle) circle.setRadius(Math.max(map.distance(center, e.latlng), 1));
        };

        const cleanup = () => {
            if (map) {
                map.off('click', clickHandler);
                map.off('mousemove', moveHandler);
            }
            activeDrawCleanup = null;
        };

        const finish = () => {
            cleanup();
            drawingShape = false;
            map.getContainer().style.cursor = '';
            lastClickLatLng = center;
            currentShapeType = 'circle';
            editingId = null;
            updateModalMode();
            openModal(center);
        };

        activeDrawCleanup = cleanup;
        map.on('click', clickHandler);
        map.on('mousemove', moveHandler);
    }

    function startRectangleDrawing() {
        drawingShape = true;
        map.getContainer().style.cursor = 'crosshair';
        showToast('Click two opposite corners to draw a rectangle', 'info', 3000);

        let startPoint = null;
        let rectangle = null;

        const clickHandler = (e) => {
            if (!startPoint) {
                startPoint = e.latlng;
                rectangle = L.rectangle([startPoint, startPoint], shapeStyle('#34d399')).addTo(map);
                currentShape = rectangle;
                return;
            }
            rectangle.setBounds(L.latLngBounds([startPoint, e.latlng]));
            finish();
        };

        const moveHandler = (e) => {
            if (startPoint && rectangle) {
                rectangle.setBounds(L.latLngBounds([startPoint, e.latlng]));
            }
        };

        const cleanup = () => {
            if (map) {
                map.off('click', clickHandler);
                map.off('mousemove', moveHandler);
            }
            activeDrawCleanup = null;
        };

        const finish = () => {
            cleanup();
            drawingShape = false;
            map.getContainer().style.cursor = '';
            const bounds = rectangle.getBounds();
            lastClickLatLng = bounds.getCenter();
            currentShapeType = 'rectangle';
            editingId = null;
            updateModalMode();
            openModal(lastClickLatLng);
        };

        activeDrawCleanup = cleanup;
        map.on('click', clickHandler);
        map.on('mousemove', moveHandler);
    }

    function cancelDrawing(silent) {
        placingMarker = false;
        drawingShape = false;
        if (activeDrawCleanup) {
            const cleanup = activeDrawCleanup;
            activeDrawCleanup = null;
            cleanup();
        }
        if (map) map.getContainer().style.cursor = '';
        if (currentShape && map) {
            map.removeLayer(currentShape);
        }
        currentShape = null;
        if (!silent) showToast('Drawing cancelled', 'info', 1800);
    }

    function updateModalMode() {
        const isEdit = editingId !== null;
        if (modalTitle) modalTitle.textContent = isEdit ? 'Edit annotation' : 'New annotation';
        if (modalSave) modalSave.textContent = isEdit ? 'Update annotation' : 'Save annotation';
    }

    function setModalCoords(latlng) {
        if (!modalCoords) return;
        if (!latlng) {
            modalCoords.textContent = 'Select a location on the map';
            return;
        }
        modalCoords.textContent = `Lat ${latlng.lat.toFixed(5)} · Lng ${latlng.lng.toFixed(5)}`;
    }

    function openModal(latlng) {
        setModalCoords(latlng);
        if (!modal) return;
        if (usernameInput && !usernameInput.value.trim() && game.name) usernameInput.value = game.name;
        modal.classList.add('show');
        setTimeout(() => {
            if (usernameInput) usernameInput.focus();
        }, 130);
    }

    function closeModal() {
        if (modal) modal.classList.remove('show');
        if (currentShape && map) {
            map.removeLayer(currentShape);
        }
        currentShape = null;
        lastClickLatLng = null;
        editingId = null;
        currentShapeType = (shapeSelect && shapeSelect.value) || 'marker';
        updateModalMode();
        if (drawingShape || placingMarker) cancelDrawing(true);
    }

    function openEditModal(id) {
        const annotation = annotationsCache.find(a => a.id === Number(id));
        if (!annotation) return;

        editingId = annotation.id;
        lastClickLatLng = L.latLng(annotation.lat, annotation.lng);
        if (usernameInput) usernameInput.value = annotation.user || '';
        if (noteInput) noteInput.value = annotation.note || '';
        if (categorySelect) categorySelect.value = CATEGORIES[annotation.category] ? annotation.category : 'general';

        updateModalMode();
        setModalCoords(lastClickLatLng);
        if (modal) modal.classList.add('show');
        if (map && map.closePopup) map.closePopup();
        setTimeout(() => { if (noteInput) noteInput.focus(); }, 130);
    }

    function getShapeData() {
        if (currentShapeType === 'circle' && currentShape && currentShape.getRadius) {
            return {
                radius: currentShape.getRadius(),
                center: [lastClickLatLng.lat, lastClickLatLng.lng]
            };
        }
        if (currentShapeType === 'rectangle' && currentShape && currentShape.getBounds) {
            return { bounds: currentShape.getBounds().toBBoxString() };
        }
        if (lastClickLatLng) {
            return { lat: lastClickLatLng.lat, lng: lastClickLatLng.lng };
        }
        return {};
    }

    async function saveAnnotation() {
        const user = ((usernameInput && usernameInput.value) || '').trim() || 'Anonymous';
        const note = ((noteInput && noteInput.value) || '').trim();
        const category = (categorySelect && categorySelect.value) || 'general';
        const isEdit = editingId !== null;

        if (!isEdit && !lastClickLatLng) {
            showToast('Choose a location on the map first.', 'error');
            return;
        }

        if (modalSave) {
            modalSave.disabled = true;
            modalSave.textContent = isEdit ? 'Updating…' : 'Saving…';
        }

        try {
            let saved;
            if (isEdit) {
                const res = await fetch(`${backendAPI}/annotations/${editingId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user, note, category })
                });
                if (!res.ok) throw new Error(await readError(res, 'Update failed'));
                saved = await res.json();
                closeModal();
                upsertLocal(saved);
                recordEdit();
                showToast('Annotation updated', 'success', 2400);
            } else {
                const payload = {
                    user,
                    note,
                    lat: lastClickLatLng.lat,
                    lng: lastClickLatLng.lng,
                    shape_type: currentShapeType,
                    shape_data: getShapeData(),
                    dataset: currentDataset,
                    category
                };
                const res = await fetch(`${backendAPI}/annotations`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(await readError(res, 'Save failed'));
                saved = await res.json();

                if (currentShape && map) map.removeLayer(currentShape);
                currentShape = null;
                closeModal();
                upsertLocal(saved);
                recordAnnotation(saved);
                showToast('Annotation saved', 'success', 2400);
            }
        } catch (err) {
            console.error('Error saving annotation:', err);
            showToast(isEdit ? 'Could not update annotation. Please try again.' : 'Could not save annotation. Please try again.', 'error', 3600);
        } finally {
            if (modalSave) {
                modalSave.disabled = false;
                modalSave.textContent = editingId !== null ? 'Update annotation' : 'Save annotation';
            }
        }
    }

    window.deleteAnnotation = async function (id) {
        id = Number(id);
        if (!id || !confirm('Delete this annotation? This cannot be undone.')) return;
        try {
            const res = await fetch(`${backendAPI}/annotations/${id}`, { method: 'DELETE' });
            if (!res.ok && res.status !== 404) throw new Error('Delete failed');
            removeLocal(id);
            if (map && map.closePopup) map.closePopup();
            showToast('Annotation deleted', 'success', 2200);
        } catch (err) {
            console.error('Error deleting annotation:', err);
            showToast('Could not delete annotation', 'error');
        }
    };

    window.editAnnotation = function (id) {
        openEditModal(Number(id));
    };

    /* =========================================================
       Import / export
       ========================================================= */
    async function exportAnnotations() {
        try {
            const res = await fetch(`${backendAPI}/annotations/export?dataset=${encodeURIComponent(currentDataset)}`);
            if (!res.ok) throw new Error('Export failed');

            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `spectralvision_${currentDataset}_${formatDate(new Date())}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            showToast('Annotations exported', 'success', 2400);
        } catch (e) {
            console.error('Export failed', e);
            showToast('Export failed. Please try again.', 'error');
        }
    }

    function importAnnotations() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.onchange = async (ev) => {
            const file = ev.target.files && ev.target.files[0];
            if (!file) return;

            try {
                const annotations = JSON.parse(await file.text());
                if (!Array.isArray(annotations)) throw new Error('Expected an array of annotations');

                let imported = 0;
                for (const annotation of annotations.slice(0, 200)) {
                    if (!annotation || typeof annotation.lat !== 'number' || typeof annotation.lng !== 'number') continue;
                    const payload = {
                        user: annotation.user || 'Imported User',
                        note: annotation.note || '',
                        lat: annotation.lat,
                        lng: annotation.lng,
                        shape_type: ['marker', 'circle', 'rectangle'].includes(annotation.shape_type) ? annotation.shape_type : 'marker',
                        shape_data: annotation.shape_data || {},
                        dataset: currentDataset,
                        category: CATEGORIES[annotation.category] ? annotation.category : 'general'
                    };
                    const res = await fetch(`${backendAPI}/annotations`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    if (res.ok) imported++;
                }

                showToast(`Imported ${imported} annotation${imported === 1 ? '' : 's'}`, imported ? 'success' : 'warning');
                loadAnnotations(currentDataset);
            } catch (e) {
                console.error('Import failed:', e);
                showToast('Invalid file. Select a JSON export from SpectralVision.', 'error', 3600);
            }
        };
        input.click();
    }

    /* =========================================================
       Search
       ========================================================= */
    /* =========================================================
       Search + automatic boundaries layer
       ========================================================= */
    const BOUNDARY_LAYER_ID = 'boundaries';
    const BOUNDARY_STYLES = {
        country: { color: '#ffd166', weight: 2.8, fillColor: '#ffd166', fillOpacity: 0.04 },
        state: { color: '#22d3ee', weight: 2.6, fillColor: '#22d3ee', fillOpacity: 0.05 },
        county: { color: '#fb923c', weight: 2.2, fillColor: '#fb923c', fillOpacity: 0.04 },
        city: { color: '#a3e635', weight: 2.2, fillColor: '#a3e635', fillOpacity: 0.05 },
        town: { color: '#a3e635', weight: 2.2, fillColor: '#a3e635', fillOpacity: 0.05 },
        village: { color: '#f472b6', weight: 2.4, fillColor: '#f472b6', fillOpacity: 0.06 },
        local: { color: '#6ea8ff', weight: 2.2, fillColor: '#6ea8ff', fillOpacity: 0.05 }
    };
    const BOUNDARY_LABELS = {
        country: 'country',
        state: 'state',
        county: 'district',
        city: 'city',
        town: 'town',
        village: 'village',
        local: 'site'
    };
    const BOUNDARY_ORDER = ['country', 'state', 'county', 'city', 'town', 'village', 'local'];

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function geocodePlace(query, opts = {}) {
        const params = new URLSearchParams({
            format: 'jsonv2',
            addressdetails: '1',
            polygon_geojson: '1',
            polygon_threshold: opts.threshold || '0.0008',
            limit: String(opts.limit || 3),
            q: query
        });
        return fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
            headers: { Accept: 'application/json' }
        }).then(res => {
            if (!res.ok) throw new Error('Search response was not ok');
            return res.json();
        });
    }

    function adminLevelOf(place) {
        const raw = String((place && (place.addresstype || place.type)) || '').toLowerCase();
        if (['country', 'sovereign_state', 'nation'].includes(raw)) return 'country';
        if (raw === 'state_district') return 'county';
        if (['state', 'province', 'region'].includes(raw)) return 'state';
        if (['county', 'district', 'department', 'prefecture', 'subdistrict'].includes(raw)) return 'county';
        if (raw === 'city') return 'city';
        if (['town', 'municipality', 'borough'].includes(raw)) return 'town';
        if (['village', 'hamlet', 'isolated_dwelling', 'locality', 'neighbourhood', 'quarter', 'suburb'].includes(raw)) return 'village';
        return null;
    }

    function hasPolygon(place) {
        return !!(place && place.geojson && ['Polygon', 'MultiPolygon'].includes(place.geojson.type));
    }

    function isAdminBoundary(place) {
        if (!hasPolygon(place)) return false;
        const cls = String(place.class || '').toLowerCase();
        const type = String(place.type || '').toLowerCase();
        return !!adminLevelOf(place) || (cls === 'boundary' && type === 'administrative');
    }

    function bboxToPolygon(place) {
        const bb = (place.boundingbox || []).map(Number);
        if (bb.length !== 4 || bb.some(n => !Number.isFinite(n))) return null;
        const [south, north, west, east] = bb;
        if (!(north > south && east > west)) return null;
        return {
            type: 'Polygon',
            coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]]
        };
    }

    function adminQuery(level, name, addr) {
        const parts = [name];
        const add = (value) => {
            if (!value) return;
            if (!parts.some(p => p.toLowerCase() === String(value).toLowerCase())) parts.push(value);
        };
        if (level === 'city' || level === 'town' || level === 'village') add(addr.county || addr.state_district);
        if (level !== 'country') add(addr.state || addr.region);
        if (level !== 'country') add(addr.country);
        return parts.join(', ');
    }

    function adminTargetsFor(place, ownLevel) {
        const addr = place.address || {};
        const targets = [];
        const push = (level, name) => {
            if (!name) return;
            const query = adminQuery(level, name, addr);
            if (!targets.some(t => t.query.toLowerCase() === query.toLowerCase())) {
                targets.push({ level, name, query });
            }
        };

        const country = addr.country;
        const state = addr.state || addr.region;
        const county = addr.county || addr.state_district || addr.district;
        const city = addr.city || addr.municipality || addr.town;
        const village = addr.village || addr.hamlet;

        if (ownLevel === 'village') {
            if (city && city.toLowerCase() !== String(place.name || '').toLowerCase()) push('city', city);
            if (county && (!city || county.toLowerCase() !== city.toLowerCase())) push('county', county);
            if (!targets.length && state) push('state', state);
            if (!targets.length && country) push('country', country);
            return targets.slice(0, 1);
        }

        if (village || city) {
            if (village) push('village', village);
            if (city && (!village || city.toLowerCase() !== village.toLowerCase())) push('city', city);
        }

        if (targets.length) {
            const firstIsLocal = targets[0].level === 'village' || targets[0].level === 'town';
            if (firstIsLocal && county && !targets.some(t => t.name.toLowerCase() === county.toLowerCase())) {
                push('county', county);
            } else if (state) {
                push('state', state);
            } else if (county) {
                push('county', county);
            } else if (country) {
                push('country', country);
            }
            return targets.slice(0, 2);
        }

        if (county) {
            push('county', county);
            if (state) push('state', state);
            else if (country) push('country', country);
            return targets.slice(0, 2);
        }
        if (state) {
            push('state', state);
            if (country) push('country', country);
            return targets.slice(0, 2);
        }
        if (country) {
            push('country', country);
            return targets.slice(0, 1);
        }
        return [];
    }

    async function lookupAdminBoundary(target) {
        try {
            const results = await geocodePlace(target.query, {
                limit: 3,
                threshold: target.level === 'country' ? '0.004' : '0.0006'
            });
            const adminMatches = (results || []).filter(r => isAdminBoundary(r));
            return adminMatches[0] || null;
        } catch (e) {
            console.warn('Boundary lookup failed:', target.query, e);
            return null;
        }
    }

    function searchPinIcon() {
        return L.divIcon({
            className: 'sv-search-marker',
            html: `<span class="sv-search-hit"><span class="sv-search-ring"></span><span class="sv-search-pin">${PIN_SVG}</span></span>`,
            iconSize: [44, 48],
            iconAnchor: [22, 20],
            popupAnchor: [0, -24]
        });
    }

    function clearBoundaryOverlay() {
        if (boundaryLayerGroup) boundaryLayerGroup.clearLayers();
        if (searchPinLayer) searchPinLayer.clearLayers();
    }

    function boundaryStyle(level) {
        return Object.assign({ opacity: 0.95, lineJoin: 'round' }, BOUNDARY_STYLES[level] || BOUNDARY_STYLES.local);
    }

    function drawBoundaryData(data, opts = {}) {
        if (!data || !map || !boundaryLayerGroup || !searchPinLayer) return;
        clearBoundaryOverlay();

        const sorted = [...data.boundaries].sort((a, b) => BOUNDARY_ORDER.indexOf(a.level) - BOUNDARY_ORDER.indexOf(b.level));
        const bounds = L.latLngBounds();
        sorted.forEach(item => {
            if (!item.geojson) return;
            const layer = L.geoJSON(item.geojson, {
                style: boundaryStyle(item.level),
                onEachFeature: (feature, lyr) => {
                    const label = BOUNDARY_LABELS[item.level] || 'boundary';
                    lyr.bindPopup(`<div class="popup"><strong class="popup-user">${escapeHtml(item.name)}</strong><div class="popup-meta">${escapeHtml(label.charAt(0).toUpperCase() + label.slice(1))} boundary</div></div>`);
                }
            });
            layer.addTo(boundaryLayerGroup);
            const b = layer.getBounds();
            if (b && b.isValid()) bounds.extend(b);
        });
        bounds.extend([data.lat, data.lng]);

        const tags = data.boundaries.map(b => `${b.name} ${BOUNDARY_LABELS[b.level] || 'boundary'}`);
        const marker = L.marker([data.lat, data.lng], {
            icon: searchPinIcon(),
            zIndexOffset: 1200,
            riseOnHover: true
        });
        marker.bindPopup(`
            <div class="popup search-popup">
                <div class="popup-top">
                    <strong class="popup-user">${escapeHtml(data.name)}</strong>
                    <span class="popup-tag">Search result</span>
                </div>
                ${data.displayName ? `<p class="popup-note">${escapeHtml(data.displayName)}</p>` : ''}
                <div class="popup-meta">Boundaries: ${escapeHtml(tags.join(' · ') || 'not found')}</div>
                <div class="popup-meta">${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}</div>
            </div>`, { maxWidth: 300, autoPan: false });
        marker.addTo(searchPinLayer);

        if (opts.fit !== false) {
            if (sorted.length) {
                map.fitBounds(bounds, { padding: [70, 70], maxZoom: 15, animate: true, duration: 0.8 });
            } else {
                map.flyTo([data.lat, data.lng], 13, { duration: 0.8 });
            }
        }

        setTimeout(() => {
            if (map && searchPinLayer && map.hasLayer(marker)) marker.openPopup();
        }, 800);
    }

    function activateBoundariesLayer() {
        boundariesActive = true;
        layersPanelOpen = true;
        updateLayersPanelVisibility();
        renderNasaLayers();
    }

    function toggleBoundaryLayer() {
        if (currentDataset !== 'worldview' || !map) return;
        boundariesActive = !boundariesActive;
        renderNasaLayers();
        if (boundariesActive) {
            if (lastBoundaryData) drawBoundaryData(lastBoundaryData, { fit: false });
            showToast(lastBoundaryData
                ? 'Boundaries layer on'
                : 'Boundaries layer on. Search a place to draw its borders.', 'success', 2600);
        } else {
            clearBoundaryOverlay();
            showToast('Boundaries layer off', 'info', 1800);
        }
    }

    function updateLayersPanelVisibility() {
        if (!layerControls) return;
        const show = currentDataset === 'worldview' && !!map && layersPanelOpen;
        layerControls.style.display = show ? 'flex' : 'none';
        const btn = $('#btn-layers');
        if (btn) {
            btn.classList.toggle('is-active', layersPanelOpen);
            btn.setAttribute('aria-pressed', layersPanelOpen ? 'true' : 'false');
        }
    }

    function toggleLayersPanel(force) {
        if (!map || currentDataset !== 'worldview') {
            showToast('Layers panel is available on Earth.', 'info', 2400);
            return;
        }
        layersPanelOpen = typeof force === 'boolean' ? force : !layersPanelOpen;
        updateLayersPanelVisibility();
        showToast(layersPanelOpen ? 'Layers panel shown' : 'Layers panel hidden', 'info', 1600);
    }

    async function searchPlace(query) {
        if (searchBusy) return;
        searchBusy = true;
        try {
            if (currentDataset !== 'worldview') {
                showToast('Switching to Earth for place search…', 'info', 2200);
                await setDataset('worldview');
                await delay(500);
            }
            if (!map) return;

            showToast('Searching…', 'info', 1600);
            const results = await geocodePlace(query, { limit: 3, threshold: '0.0008' });
            const place = Array.isArray(results) && results.length ? results[0] : null;
            if (!place) {
                showToast('No results found', 'warning');
                return;
            }

            const lat = parseFloat(place.lat);
            const lng = parseFloat(place.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
                showToast('No results found', 'warning');
                return;
            }

            const name = place.name || query;
            const ownLevel = adminLevelOf(place);
            const ownIsAdmin = isAdminBoundary(place);
            const boundaries = [];

            if (ownIsAdmin) {
                boundaries.push({ level: ownLevel || 'local', name, geojson: place.geojson });
            } else if (hasPolygon(place)) {
                boundaries.push({ level: 'local', name, geojson: place.geojson });
            }

            let targets = [];
            if (ownIsAdmin) {
                if (ownLevel === 'village' || ownLevel === 'town') targets = adminTargetsFor(place, ownLevel);
            } else {
                targets = adminTargetsFor(place, null);
                if (!targets.length) {
                    const bb = (place.boundingbox || []).map(Number);
                    const maxSpan = bb.length === 4 ? Math.max(Math.abs(bb[1] - bb[0]), Math.abs(bb[3] - bb[2])) : 0;
                    if (maxSpan > 0.01) {
                        const fallbackPoly = bboxToPolygon(place);
                        if (fallbackPoly) boundaries.push({ level: 'local', name, geojson: fallbackPoly });
                    }
                }
            }

            for (let i = 0; i < targets.length; i++) {
                if (i > 0) await delay(450);
                const target = targets[i];
                const found = await lookupAdminBoundary(target);
                if (found && hasPolygon(found)) {
                    const level = adminLevelOf(found) || target.level;
                    const bName = found.name || target.name;
                    const exists = boundaries.some(b => b.level === level && String(b.name).toLowerCase() === String(bName).toLowerCase());
                    if (!exists) boundaries.push({ level, name: bName, geojson: found.geojson });
                }
            }

            if (!boundaries.length) {
                const addr = place.address || {};
                const fbLevel = addr.state ? 'state' : (addr.country ? 'country' : null);
                const fbName = addr.state || addr.country;
                if (fbLevel && fbName) {
                    await delay(450);
                    const fbTarget = { level: fbLevel, name: fbName, query: adminQuery(fbLevel, fbName, addr) };
                    const found = await lookupAdminBoundary(fbTarget);
                    if (found && hasPolygon(found)) {
                        boundaries.push({ level: adminLevelOf(found) || fbLevel, name: found.name || fbName, geojson: found.geojson });
                    }
                }
            }

            const data = {
                name,
                displayName: place.display_name || name,
                lat,
                lng,
                boundaries
            };
            lastBoundaryData = data;
            activateBoundariesLayer();
            drawBoundaryData(data);

            const labels = boundaries.map(b => `${b.name} ${BOUNDARY_LABELS[b.level] || 'boundary'}`);
            if (labels.length) {
                showToast(`Found: ${name} · ${labels.join(' + ')}`, 'success', 5000);
            } else {
                showToast(`Pinned: ${name} · no boundary found on OpenStreetMap`, 'info', 3800);
            }
        } catch (e) {
            console.error('Geocode error', e);
            showToast('Search failed. Check your connection.', 'error');
        } finally {
            searchBusy = false;
        }
    }

    async function performSearch() {
        if (!searchBox) return;
        const query = searchBox.value.trim();
        if (!query) {
            showToast('Enter a place or coordinates', 'warning');
            return;
        }

        const coordMatch = query.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
        if (coordMatch) {
            const lat = parseFloat(coordMatch[1]);
            const lng = parseFloat(coordMatch[2]);
            if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
                if (map) map.flyTo([lat, lng], Math.max(map.getZoom(), 7), { duration: 0.8 });
                recordCoordinateSearch();
                showToast(`Jumped to ${lat.toFixed(3)}, ${lng.toFixed(3)}`, 'success', 2200);
            } else {
                showToast('Latitude must be -90 to 90 and longitude -180 to 180.', 'error');
            }
            return;
        }

        searchPlace(query);
    }

    /* =========================================================
       Share / fullscreen / sidebar / shortcuts
       ========================================================= */
    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (e) {
                /* fall back to the older copy method below */
            }
        }
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) {
            ok = false;
        }
        temp.remove();
        return ok;
    }

    async function shareView() {
        if (!map) return;
        const center = map.getCenter();
        const hash = `#dataset=${currentDataset}&lat=${center.lat.toFixed(5)}&lng=${center.lng.toFixed(5)}&z=${map.getZoom()}`;
        const url = `${window.location.origin}${window.location.pathname}${hash}`;

        try {
            const copied = await copyText(url);
            history.replaceState(null, '', hash);
            recordShare();
            if (copied) {
                showToast('Share link copied to clipboard', 'success', 2600);
            } else {
                showToast('Share link is ready in the address bar. Copy it from there.', 'info', 3400);
            }
        } catch (e) {
            console.error('Share failed', e);
            showToast('Could not create a share link', 'error');
        }
    }

    function toggleFullscreen() {
        const btn = $('#btn-fullscreen');
        if (!document.fullscreenElement) {
            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
            }
        } else if (document.exitFullscreen) {
            document.exitFullscreen();
        }
        if (btn) btn.classList.toggle('is-active');
    }

    function toggleSidebar(forceVisible) {
        if (!sidebar) return;
        const shouldShow = typeof forceVisible === 'boolean' ? forceVisible : sidebar.classList.contains('hidden');
        sidebar.classList.toggle('hidden', !shouldShow);
        if (fab) fab.classList.toggle('show', !shouldShow);
    }

    function openShortcuts() {
        closeRovers();
        if (shortcutsModal) shortcutsModal.classList.add('show');
    }

    function closeShortcuts() {
        if (shortcutsModal) shortcutsModal.classList.remove('show');
    }

    function returnToHome() {
        cancelDrawing(true);
        closeModal();
        closeShortcuts();
        closeMissions();
        closeLeaderboard();
        closeRovers();
        if (socket) {
            socket.disconnect();
            socket = null;
        }
        if (map) {
            map.remove();
            map = null;
        }
        activeTileLayer = null;
        currentNasaLayer = null;
        markersLayerGroup = null;
        annotationsCache = [];
        editingId = null;
        annFilter = '';
        annCategory = 'all';
        if (annSearch) annSearch.value = '';

        if (landing) {
            landing.style.display = 'flex';
            landing.classList.remove('is-leaving');
        }
        if (leftStack) leftStack.style.display = 'none';
        if (sidebar) {
            sidebar.style.display = 'none';
            sidebar.classList.remove('hidden');
        }
        if (fab) fab.classList.remove('show');
        if (layerControls) layerControls.style.display = 'none';
        boundariesActive = false;
        lastBoundaryData = null;
        clearBoundaryOverlay();
        boundaryLayerGroup = null;
        searchPinLayer = null;
        layersPanelOpen = true;
        const hud = $('#coordHud');
        if (hud) hud.style.display = 'none';
        mapDiv.classList.remove('show');
        if (window.location.hash) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        refreshStats();
        showToast('Returned to home screen', 'info', 1800);
    }

    function initKeyboard() {
        if (keyboardBound) return;
        keyboardBound = true;

        document.addEventListener('keydown', (e) => {
            const target = e.target;
            const typing = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.tagName === 'SELECT' ||
                target.isContentEditable
            );

            if (e.key === 'Escape') {
                if (shortcutsModal && shortcutsModal.classList.contains('show')) {
                    closeShortcuts();
                } else if (missionsModal && missionsModal.classList.contains('show')) {
                    closeMissions();
                } else if (leaderboardModal && leaderboardModal.classList.contains('show')) {
                    closeLeaderboard();
                } else if (roversModal && roversModal.classList.contains('show')) {
                    closeRovers();
                } else if (modal && modal.classList.contains('show')) {
                    closeModal();
                } else if (placingMarker || drawingShape) {
                    cancelDrawing();
                }
                return;
            }

            if (typing || !map) return;
            if (e.altKey || e.ctrlKey || e.metaKey) return;

            const key = e.key;
            if (key === 'h' || key === 'H') {
                e.preventDefault();
                toggleSidebar();
            } else if (key === 's' || key === 'S') {
                e.preventDefault();
                if (searchBox) {
                    searchBox.focus();
                    searchBox.select();
                }
            } else if (key === 'f' || key === 'F') {
                e.preventDefault();
                toggleFullscreen();
            } else if (key === 'm' || key === 'M') {
                e.preventDefault();
                if (missionsModal && missionsModal.classList.contains('show')) closeMissions();
                else openMissions();
            } else if (key === 'l' || key === 'L') {
                e.preventDefault();
                if (leaderboardModal && leaderboardModal.classList.contains('show')) closeLeaderboard();
                else openLeaderboard();
            } else if (key === 'r' || key === 'R') {
                e.preventDefault();
                if (roversModal && roversModal.classList.contains('show')) closeRovers();
                else openRovers();
            } else if (key === 'b' || key === 'B') {
                e.preventDefault();
                toggleLayersPanel();
            } else if (key === '?') {
                e.preventDefault();
                openShortcuts();
            } else if (key === 'Home') {
                e.preventDefault();
                returnToHome();
            } else if (key === '1' || key === '2' || key === '3') {
                const next = key === '1' ? 'worldview' : key === '2' ? 'moon' : 'mars';
                if (next !== currentDataset) setDataset(next);
            }
        });
    }

    function parseHash() {
        const raw = window.location.hash.replace(/^#/, '');
        if (!raw) return null;
        const params = new URLSearchParams(raw);
        const dataset = params.get('dataset');
        if (!DATASETS[dataset]) return null;
        const lat = parseFloat(params.get('lat'));
        const lng = parseFloat(params.get('lng'));
        const zoom = parseInt(params.get('z'), 10);
        return {
            dataset,
            lat: Number.isFinite(lat) && Math.abs(lat) <= 90 ? lat : null,
            lng: Number.isFinite(lng) && Math.abs(lng) <= 180 ? lng : null,
            zoom: Number.isFinite(zoom) ? zoom : null
        };
    }

    /* =========================================================
       Event bindings
       ========================================================= */
    function bindUI() {
        if (datasetSelect) {
            datasetSelect.addEventListener('change', (e) => setDataset(e.target.value));
        }

        if (dateInput) {
            dateInput.addEventListener('change', () => {
                if (!dateInput.value || !map) return;
                if (currentDataset === 'worldview') {
                    currentNasaLayer = createNasaTileLayer(currentNasaLayerId, dateInput.value);
                    setBaseLayer(currentNasaLayer);
                    recordDateUsed(dateInput.value);
                    showToast(`Imagery date: ${dateInput.value}`, 'info', 2000);
                }
            });
        }

        if (shapeSelect) {
            shapeSelect.addEventListener('change', (e) => {
                currentShapeType = e.target.value;
                const label = e.target.selectedOptions[0] ? e.target.selectedOptions[0].textContent : currentShapeType;
                showToast(`Shape: ${label}`, 'info', 1600);
            });
        }

        const addMarkerBtn = $('#btn-add-marker');
        if (addMarkerBtn) addMarkerBtn.addEventListener('click', startMarkerPlacement);

        const layersBtn = $('#btn-layers');
        if (layersBtn) layersBtn.addEventListener('click', () => toggleLayersPanel());

        const homeBtn = $('#btn-home');
        if (homeBtn) homeBtn.addEventListener('click', returnToHome);

        const shareBtn = $('#btn-share');
        if (shareBtn) shareBtn.addEventListener('click', shareView);

        const fullscreenBtn = $('#btn-fullscreen');
        if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

        const helpBtn = $('#btn-help');
        if (helpBtn) helpBtn.addEventListener('click', openShortcuts);

        const exportBtn = $('#btn-export');
        if (exportBtn) exportBtn.addEventListener('click', exportAnnotations);

        const importBtn = $('#btn-import');
        if (importBtn) importBtn.addEventListener('click', importAnnotations);

        const searchBtn = $('#btn-search');
        if (searchBtn) searchBtn.addEventListener('click', performSearch);
        if (searchBox) {
            searchBox.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') performSearch();
            });
        }

        const modalClose = $('#modalClose');
        const modalCancel = $('#modalCancel');
        if (modalClose) modalClose.addEventListener('click', closeModal);
        if (modalCancel) modalCancel.addEventListener('click', closeModal);
        if (modalSave) modalSave.addEventListener('click', saveAnnotation);

        const shortcutsClose = $('#shortcutsClose');
        if (shortcutsClose) shortcutsClose.addEventListener('click', closeShortcuts);

        [modal, shortcutsModal, missionsModal, leaderboardModal, roversModal].forEach(m => {
            if (!m) return;
            m.addEventListener('click', (e) => {
                if (e.target !== m) return;
                if (m === modal) closeModal();
                else if (m === shortcutsModal) closeShortcuts();
                else if (m === missionsModal) closeMissions();
                else if (m === roversModal) closeRovers();
                else closeLeaderboard();
            });
        });

        const toggleBtn = $('#btn-toggle-sidebar');
        if (toggleBtn) toggleBtn.addEventListener('click', () => toggleSidebar());
        if (fab) fab.addEventListener('click', () => toggleSidebar(true));

        if (annSearch) {
            annSearch.addEventListener('input', (e) => {
                annFilter = e.target.value;
                renderAnnList();
            });
        }

        if (annList) {
            annList.addEventListener('click', (e) => {
                const item = e.target.closest('.ann-item');
                if (!item) return;
                const id = Number(item.dataset.id);
                const btn = e.target.closest('button[data-action]');
                if (!btn) {
                    focusAnnotation(id);
                    return;
                }
                if (btn.dataset.action === 'edit') openEditModal(id);
                else if (btn.dataset.action === 'delete') window.deleteAnnotation(id);
            });
        }

        document.addEventListener('fullscreenchange', () => {
            if (fullscreenBtn) fullscreenBtn.classList.toggle('is-active', !!document.fullscreenElement);
        });

        // Game controls
        const missionsBtn = $('#btn-missions');
        if (missionsBtn) missionsBtn.addEventListener('click', openMissions);
        const leaderboardBtn = $('#btn-leaderboard');
        if (leaderboardBtn) leaderboardBtn.addEventListener('click', openLeaderboard);
        const missionsClose = $('#missionsClose');
        if (missionsClose) missionsClose.addEventListener('click', closeMissions);
        const leaderboardClose = $('#leaderboardClose');
        if (leaderboardClose) leaderboardClose.addEventListener('click', closeLeaderboard);

        const roversBtn = $('#btn-rovers');
        if (roversBtn) roversBtn.addEventListener('click', () => openRovers());
        const roversClose = $('#roversClose');
        if (roversClose) roversClose.addEventListener('click', closeRovers);
        const roverTabs = document.querySelector('.rover-tabs');
        if (roverTabs) {
            roverTabs.addEventListener('click', (e) => {
                const tab = e.target.closest('[data-rover-tab]');
                if (!tab) return;
                roverTab = tab.dataset.roverTab;
                renderRovers();
            });
        }
        const roverList = $('#roverList');
        if (roverList) {
            roverList.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-rover-index]');
                if (!btn) return;
                viewRoverSite(roverTab, Number(btn.dataset.roverIndex));
            });
        }

        const missionList = $('#missionList');
        if (missionList) {
            missionList.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-world]');
                if (!btn || !map) return;
                const world = btn.dataset.world;
                if (!DATASETS[world]) return;
                closeMissions();
                if (world !== currentDataset) {
                    setDataset(world);
                } else {
                    showToast(`You are already on ${DATASETS[world].name}`, 'info', 1800);
                }
            });
        }

        const playerNameInput = $('#playerName');
        if (playerNameInput) {
            playerNameInput.addEventListener('change', (e) => setPlayerName(e.target.value, { allowEmpty: true }));
            playerNameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    setPlayerName(e.target.value, { allowEmpty: true });
                    e.target.blur();
                }
            });
        }

        const hudNameInput = $('#hudNameInput');
        const saveNameBtn = $('#btn-save-name');
        const saveName = () => {
            if (!hudNameInput) return;
            const raw = hudNameInput.value.trim();
            if (!raw) {
                showToast('Enter an explorer name first', 'warning', 2000);
                return;
            }
            setPlayerName(raw);
            showToast(`Saved: ${playerName()}`, 'success', 2000);
            loadLeaderboard();
        };
        if (saveNameBtn) saveNameBtn.addEventListener('click', saveName);
        if (hudNameInput) {
            hudNameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    saveName();
                }
            });
        }

        if (noteInput) {
            noteInput.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') saveAnnotation();
            });
        }
    }

    function bindLanding() {
        [['#btn-earth', 'worldview'], ['#btn-moon', 'moon'], ['#btn-mars', 'mars']].forEach(([sel, dataset]) => {
            const btn = $(sel);
            if (!btn) return;
            btn.addEventListener('click', () => {
                if (btn.disabled) return;
                btn.disabled = true;
                setTimeout(() => { btn.disabled = false; }, 900);
                const nameInput = $('#playerName');
                if (nameInput && nameInput.value.trim()) setPlayerName(nameInput.value);
                animateLandingExit();
                setTimeout(() => { initMap(dataset); }, 360);
            });
        });
    }

    /* =========================================================
       Start
       ========================================================= */
    function boot() {
        createParticles();
        initDateInput();
        renderCategoryChips();
        bindUI();
        bindLanding();
        updateModalMode();
        renderGameHud();
        renderMissions();
        refreshStats();
        scheduleSync();

        const deep = parseHash();
        if (deep) {
            initMap(deep.dataset, { immediate: true, deep });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
