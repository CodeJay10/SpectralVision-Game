const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const http = require('http');

const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server);

const PORT = process.env.PORT || 8000;
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'annotations.db');
const PUBLIC_DIR = path.join(__dirname, 'public');

const DATASETS = ['worldview', 'moon', 'mars'];
const SHAPE_TYPES = ['marker', 'circle', 'rectangle'];
const CATEGORIES = ['general', 'crater', 'water', 'mountain', 'region', 'anomaly'];

// The browser keeps game progress. Cap what it can report so one request
// cannot put an impossible score on the shared leaderboard.
const MAX_XP = 10000;
const MAX_LEVEL = 8;
const MAX_MISSIONS = 22;

const WRITE_LIMIT_PER_MINUTE = 60;

/* ---------- Security headers ---------- */
// CSP allows only the sources the app really uses: Google Fonts, NASA tiles,
// OpenStreetMap search and same-origin Socket.IO. Leaflet is served from
// /vendor/leaflet. Inline styles and scripts stay allowed because the pages
// and Leaflet popups use them.
const CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://gibs.earthdata.nasa.gov https://trek.nasa.gov",
    "connect-src 'self' ws: wss: https://nominatim.openstreetmap.org",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
].join('; ');

app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

app.use(express.json({ limit: '100kb' }));
app.use(express.static(PUBLIC_DIR));

/* ---------- Rate limit for write requests ---------- */
// Cloudflare Tunnel adds CF-Connecting-IP, so each friend gets their own bucket.
const writeHits = new Map();
app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    const ip = req.headers['cf-connecting-ip'] || req.ip || 'unknown';
    const now = Date.now();
    const list = (writeHits.get(ip) || []).filter(t => now - t < 60000);
    if (list.length >= WRITE_LIMIT_PER_MINUTE) {
        res.setHeader('Retry-After', '60');
        return res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
    }
    list.push(now);
    writeHits.set(ip, list);
    if (writeHits.size > 2000) {
        for (const [key, times] of writeHits) {
            if (!times.length || now - times[times.length - 1] > 60000) writeHits.delete(key);
        }
    }
    next();
});

/* ---------- Database ---------- */
const db = new sqlite3.Database(DB_FILE, (err) => {
    if (err) {
        console.error('Failed to open DB:', err);
        process.exit(1);
    }
    console.log('Database opened:', DB_FILE);
    initializeDatabase();
});

function initializeDatabase() {
    db.serialize(() => {
        db.run(`
            CREATE TABLE IF NOT EXISTS players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                xp INTEGER DEFAULT 0,
                level INTEGER DEFAULT 1,
                missions INTEGER DEFAULT 0,
                updated_at TEXT
            )
        `, (err) => {
            if (err) console.error('Error creating players table:', err);
        });

        // Never drop existing annotations. Create the table only if it is missing.
        db.run(`
            CREATE TABLE IF NOT EXISTS annotations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user TEXT,
                note TEXT,
                lat REAL,
                lng REAL,
                shape_type TEXT DEFAULT 'marker',
                shape_data TEXT,
                dataset TEXT,
                category TEXT DEFAULT 'general',
                created_at TEXT,
                updated_at TEXT
            )
        `, (err) => {
            if (err) console.error('Error creating annotations table:', err);
        });

        // Lightweight migrations for databases created by older versions.
        db.all('PRAGMA table_info(annotations)', [], (err, cols) => {
            if (err) return;
            const existing = cols.map(c => c.name);
            if (!existing.includes('category')) {
                db.run(`ALTER TABLE annotations ADD COLUMN category TEXT DEFAULT 'general'`);
            }
            if (!existing.includes('updated_at')) {
                db.run(`ALTER TABLE annotations ADD COLUMN updated_at TEXT`);
            }
        });
    });
}

/* ---------- Helpers ---------- */
function parseRow(row) {
    let shapeData = {};
    try {
        shapeData = row.shape_data ? JSON.parse(row.shape_data) : {};
    } catch (e) {
        shapeData = {};
    }
    return {
        ...row,
        category: row.category || 'general',
        updated_at: row.updated_at || null,
        shape_data: shapeData
    };
}

function cleanText(value, maxLength, fallback = '') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLength);
}

function validateCoordinates(lat, lng) {
    return typeof lat === 'number' && typeof lng === 'number' &&
        Number.isFinite(lat) && Number.isFinite(lng) &&
        Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

function validateShapeData(shapeType, shapeData) {
    if (shapeData === undefined || shapeData === null) return {};
    if (typeof shapeData !== 'object' || Array.isArray(shapeData)) return null;
    if (JSON.stringify(shapeData).length > 5000) return null;
    if (shapeType === 'circle' && shapeData.radius !== undefined) {
        if (typeof shapeData.radius !== 'number' || !Number.isFinite(shapeData.radius) || shapeData.radius < 0) {
            return null;
        }
    }
    return shapeData;
}

function clampInt(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
}

function fail(res, status, message) {
    return res.status(status).json({ error: message });
}

/* ---------- Annotations API ---------- */
app.get('/api/annotations', (req, res) => {
    const dataset = req.query.dataset;
    const sql = dataset ?
        'SELECT * FROM annotations WHERE dataset = ? ORDER BY created_at DESC' :
        'SELECT * FROM annotations ORDER BY created_at DESC';
    const params = dataset ? [dataset] : [];

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error('Database error:', err);
            return fail(res, 500, 'Could not read annotations');
        }
        res.json(rows.map(parseRow));
    });
});

app.get('/api/annotations/export', (req, res) => {
    const dataset = req.query.dataset;
    const sql = dataset ?
        'SELECT * FROM annotations WHERE dataset = ? ORDER BY created_at DESC' :
        'SELECT * FROM annotations ORDER BY created_at DESC';
    const params = dataset ? [dataset] : [];

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error('Export error:', err);
            return fail(res, 500, 'Could not export annotations');
        }
        const safeDataset = DATASETS.includes(dataset) ? dataset : 'all';
        const filename = `spectralvision_annotations_${safeDataset}_${new Date().toISOString().slice(0, 10)}.json`;
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', 'application/json');
        res.send(JSON.stringify(rows.map(parseRow), null, 2));
    });
});

app.post('/api/annotations', (req, res) => {
    const body = req.body || {};
    const { user, note, lat, lng, shape_type = 'marker', shape_data, dataset = 'worldview', category = 'general' } = body;

    if (!validateCoordinates(lat, lng)) {
        return fail(res, 400, 'lat and lng must be valid numbers within range');
    }
    if (!SHAPE_TYPES.includes(shape_type)) {
        return fail(res, 400, 'Unsupported shape_type');
    }
    if (!DATASETS.includes(dataset)) {
        return fail(res, 400, 'Unsupported dataset');
    }
    const safeCategory = CATEGORIES.includes(category) ? category : 'general';
    const cleanShape = validateShapeData(shape_type, shape_data);
    if (cleanShape === null) {
        return fail(res, 400, 'Invalid shape_data');
    }

    const cleanUser = cleanText(user, 80, 'Anonymous');
    const cleanNote = cleanText(note, 2000, '');
    const created_at = new Date().toISOString();

    db.run(`
        INSERT INTO annotations (user, note, lat, lng, shape_type, shape_data, dataset, category, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        cleanUser, cleanNote, lat, lng, shape_type,
        JSON.stringify(cleanShape), dataset, safeCategory, created_at, created_at
    ], function (err) {
        if (err) {
            console.error('Database insert error:', err);
            return fail(res, 500, 'Could not save annotation');
        }

        const inserted = {
            id: this.lastID,
            user: cleanUser,
            note: cleanNote,
            lat,
            lng,
            shape_type,
            shape_data: cleanShape,
            dataset,
            category: safeCategory,
            created_at,
            updated_at: created_at
        };

        io.emit('new_annotation', inserted);
        res.status(201).json(inserted);
    });
});

app.put('/api/annotations/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return fail(res, 400, 'Invalid annotation ID');

    db.get('SELECT * FROM annotations WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error('Database read error:', err);
            return fail(res, 500, 'Could not read annotation');
        }
        if (!row) return fail(res, 404, 'Annotation not found');

        const body = req.body || {};
        const user = body.user !== undefined ? cleanText(body.user, 80, 'Anonymous') : row.user;
        const note = body.note !== undefined ? cleanText(body.note, 2000, '') : row.note;
        let category = row.category || 'general';
        if (body.category !== undefined) {
            category = CATEGORIES.includes(body.category) ? body.category : 'general';
        }
        const updated_at = new Date().toISOString();

        db.run(
            'UPDATE annotations SET user = ?, note = ?, category = ?, updated_at = ? WHERE id = ?',
            [user, note, category, updated_at, id],
            function (updateErr) {
                if (updateErr) {
                    console.error('Database update error:', updateErr);
                    return fail(res, 500, 'Could not update annotation');
                }
                const updated = parseRow({ ...row, user, note, category, updated_at });
                io.emit('annotation_updated', updated);
                res.json(updated);
            }
        );
    });
});

app.delete('/api/annotations/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return fail(res, 400, 'Invalid annotation ID');

    db.run('DELETE FROM annotations WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('Database delete error:', err);
            return fail(res, 500, 'Could not delete annotation');
        }
        if (this.changes === 0) return fail(res, 404, 'Annotation not found');

        io.emit('annotation_deleted', id);
        res.json({ success: true, message: 'Annotation deleted successfully' });
    });
});

/* ---------- Stats API ---------- */
app.get('/api/stats', (req, res) => {
    db.all('SELECT dataset, COUNT(*) AS count FROM annotations GROUP BY dataset', [], (err, rows) => {
        if (err) {
            console.error('Stats error:', err);
            return fail(res, 500, 'Could not read stats');
        }
        const byDataset = { worldview: 0, moon: 0, mars: 0 };
        let total = 0;
        rows.forEach(row => {
            const count = Number(row.count) || 0;
            if (byDataset[row.dataset] !== undefined) byDataset[row.dataset] = count;
            total += count;
        });
        db.get('SELECT COUNT(*) AS count FROM players', [], (playerErr, playerRow) => {
            const players = !playerErr && playerRow ? Number(playerRow.count) || 0 : 0;
            res.json({ total, byDataset, players });
        });
    });
});

/* ---------- Curated Earth layers ---------- */
// Each science layer maps to a mission in the game.
const EARTH_LAYERS = [
    {
        id: 'VIIRS_NOAA20_CorrectedReflectance_TrueColor',
        name: 'True Color',
        description: 'Daily natural-color view of Earth from VIIRS NOAA-20',
        mission: 'Base camp',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/{time}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg'
    },
    {
        id: 'boundaries',
        name: 'Boundaries',
        description: 'Country, state, city and village borders. Turns on when you search.',
        mission: 'Auto on search',
        overlay: true,
        wmtsUrl: null
    },
    {
        id: 'VIIRS_NOAA20_CorrectedReflectance_BandsM11-I2-I1',
        name: 'False Color (Infrared)',
        description: 'Infrared false color — spot ice, snow, clouds and burn scars',
        mission: 'Infrared Eye',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_BandsM11-I2-I1/default/{time}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg'
    },
    {
        id: 'VIIRS_NOAA20_Land_Surface_Temp_Day',
        name: 'Land Surface Temperature',
        description: 'Daytime ground temperature from VIIRS NOAA-20',
        mission: 'Heat Seeker',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_Land_Surface_Temp_Day/default/{time}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png'
    },
    {
        id: 'VIIRS_NOAA20_NDSI_Snow_Cover',
        name: 'Snow & Ice Cover',
        description: 'Daily snow and ice index — find the frozen regions',
        mission: 'Ice Watch',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_NDSI_Snow_Cover/default/{time}/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
    },
    {
        id: 'VIIRS_Black_Marble',
        name: 'Night Lights',
        description: 'Earth at night — city lights and human activity',
        mission: 'City Lights',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
    },
    {
        id: 'GHRSST_L4_MUR_Sea_Surface_Temperature',
        name: 'Sea Surface Temperature',
        description: 'Ocean surface temperature — warm and cold currents',
        mission: 'Ocean Explorer',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GHRSST_L4_MUR_Sea_Surface_Temperature/default/{time}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png'
    },
    {
        id: 'BlueMarble_ShadedRelief_Bathymetry',
        name: 'Shaded Relief & Bathymetry',
        description: 'Terrain relief and ocean floor reference map',
        mission: 'Ocean Floor',
        wmtsUrl: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg'
    }
];

app.get('/api/nasa-layers', (req, res) => {
    res.json(EARTH_LAYERS);
});

/* ---------- Leaderboard API ---------- */
app.get('/api/leaderboard', (req, res) => {
    const limit = clampInt(req.query.limit, 1, 100, 20);
    db.all(
        'SELECT id, name, xp, level, missions, updated_at FROM players ORDER BY xp DESC, missions DESC, updated_at ASC LIMIT ?',
        [limit],
        (err, rows) => {
            if (err) {
                console.error('Leaderboard error:', err);
                return fail(res, 500, 'Could not read leaderboard');
            }
            res.json(rows.map((row, index) => ({ ...row, rank: index + 1 })));
        }
    );
});

app.post('/api/players', (req, res) => {
    const body = req.body || {};
    const name = cleanText(body.name, 24, '');
    if (!name) return fail(res, 400, 'name is required');

    const xp = clampInt(body.xp, 0, MAX_XP, 0);
    const level = clampInt(body.level, 1, MAX_LEVEL, 1);
    const missions = clampInt(body.missions, 0, MAX_MISSIONS, 0);
    const updated_at = new Date().toISOString();

    db.run(`
        INSERT INTO players (name, xp, level, missions, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(name) DO UPDATE SET
            xp = MAX(players.xp, excluded.xp),
            level = MAX(players.level, excluded.level),
            missions = MAX(players.missions, excluded.missions),
            updated_at = excluded.updated_at
    `, [name, xp, level, missions, updated_at], (err) => {
        if (err) {
            console.error('Player upsert error:', err);
            return fail(res, 500, 'Could not save player');
        }
        db.get('SELECT id, name, xp, level, missions, updated_at FROM players WHERE name = ?', [name], (getErr, row) => {
            if (getErr) return fail(res, 500, 'Could not read player');
            io.emit('leaderboard_updated');
            res.status(201).json(row);
        });
    });
});

/* ---------- Info, health and pages ---------- */
app.get('/api/celestial-info/:body', (req, res) => {
    const info = {
        earth: {
            name: 'Earth',
            description: 'Our home planet with diverse ecosystems and abundant water',
            diameter: '12,742 km',
            gravity: '9.8 m/s²',
            distance: '0 km (reference)',
            dayLength: '24 hours',
            moons: '1',
            features: ['Oceans', 'Continents', 'Atmosphere', 'Life']
        },
        moon: {
            name: 'Moon',
            description: "Earth's only natural satellite with a cratered surface",
            diameter: '3,474 km',
            gravity: '1.6 m/s²',
            distance: '384,400 km',
            dayLength: '27.3 Earth days',
            moons: '0',
            features: ['Craters', 'Maria', 'Highlands', 'No atmosphere']
        },
        mars: {
            name: 'Mars',
            description: 'The Red Planet with polar ice caps and ancient riverbeds',
            diameter: '6,779 km',
            gravity: '3.7 m/s²',
            distance: '225M km average',
            dayLength: '24.6 hours',
            moons: '2',
            features: ['Olympus Mons', 'Valles Marineris', 'Polar Ice Caps', 'Dust Storms']
        }
    };

    const body = info[req.params.body];
    if (!body) return fail(res, 404, 'Celestial body not found');
    res.json(body);
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), database: 'connected' });
});

app.get('/moon', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'moon.html')));
app.get('/mars', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'mars.html')));

app.use('/api', (req, res) => fail(res, 404, 'API endpoint not found'));
// Every other GET shows the main page.
app.use((req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

/* ---------- Realtime ---------- */
io.on('connection', (socket) => {
    socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', socket.id, 'Reason:', reason);
    });
    socket.on('error', (error) => {
        console.error('Socket error:', socket.id, error);
    });
});

/* ---------- Errors ---------- */
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    if (error && error.type === 'entity.parse.failed') return fail(res, 400, 'Invalid JSON');
    if (error && error.type === 'entity.too.large') return fail(res, 413, 'Request body too large');
    console.error('Unhandled error:', error);
    fail(res, 500, 'Internal server error');
});

/* ---------- Start and stop ---------- */
function shutdown() {
    console.log('\nShutting down gracefully...');
    server.close();
    db.close((err) => {
        if (err) console.error('Error closing database:', err);
        process.exit(0);
    });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, () => {
    console.log(`\nSpectralVision-Game server started`);
    console.log(`Local: http://localhost:${PORT}`);
    console.log(`Database: ${DB_FILE}`);
});
