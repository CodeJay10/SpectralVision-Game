# SpectralVision-Game

**Explore real worlds. Complete missions. Level up.**

SpectralVision-Game turns real NASA imagery into an exploration game. Visit Earth, the Moon and Mars, unlock real science layers, mark discoveries on the map, finish 22 missions, earn XP and climb a live leaderboard. Built for the **NASA Space Apps Challenge 2025**.

![SpectralVision-Game home screen](public/assets/screenshots/home.png)

---

## Screenshots

| Home | Earth |
|:----:|:-----:|
| ![Home screen](public/assets/screenshots/home.png) | ![Earth view with NASA layers and notes](public/assets/screenshots/earth-view.png) |
| **Moon** | **Mars** |
| ![Moon view with LRO imagery and notes](public/assets/screenshots/moon-view.png) | ![Mars view with Viking imagery and notes](public/assets/screenshots/mars-view.png) |
| **Mission board** | **Rover landing sites** |
| ![Mission board with 22 missions](public/assets/screenshots/missions.png) | ![Rover landing sites on the Moon](public/assets/screenshots/rovers.png) |

---

## Features

- **Three worlds, real data** — Earth from NASA GIBS, the Moon from LRO WAC imagery and Mars from Mars Trek (Viking) imagery.
- **Science layers** — 7 curated Earth layers plus an automatic **Boundaries** overlay (8 layers in total).
- **Place search with boundaries** — search any place on Earth and the map turns on borders (country, state, city, district, village), drops a pin and flies there.
- **Game system** — 22 missions, 8 ranks, XP bar, daily streak bonus (+20 XP) and a live leaderboard.
- **Annotation tools** — markers, circles and rectangles with color-coded categories. Edit, delete, filter, search, import and export as JSON.
- **Live updates** — notes and the leaderboard sync between all players in real time with Socket.IO.
- **Rover learning tab** — quick facts and landing sites for 8 Moon rovers and 6 Mars rovers, with a button to fly to each site.
- **Shareable links** — copy a link that restores the world, position and zoom.
- **Fast, secure server** — Express 5, SQLite storage, strict security headers, input checks and write rate limiting.

---

## Quick Start

You need **Node.js 20 or newer**.

### Windows (double-click)

| File | What it does |
|------|--------------|
| `run.bat` | Starts the game on this computer and opens http://localhost:8000 |
| `run-cloudflare.bat` | Starts the game and prints a temporary public link (https://....trycloudflare.com) to share with friends |

The Cloudflare link is temporary. It stops when you close the window. Your computer must stay on while friends play. The script finds `cloudflared` on your computer, or downloads it to `tools\cloudflared.exe`.

### Any computer (terminal)

```bash
npm install
npm start
```

Open **http://localhost:8000**.

Optional routes:
- `/moon` — standalone lunar pin map
- `/mars` — standalone Mars layer map with polar mosaics
- `/health` — service health check

To stop the server, press `Ctrl+C`.

### Settings

| Variable | Default | Use |
|----------|---------|-----|
| `PORT` | `8000` | Port the server listens on |
| `DB_FILE` | `annotations.db` in the project folder | Path to the SQLite database file |

To reset the local database, run `npm run reset-db`. Game progress lives in the browser (local key: `spectralvision_game_v1`). Clear the site data for `localhost` to reset your own progress.

---

## How to Play

1. Type an explorer name on the home screen and pick a world: Earth, Moon or Mars.
2. Open the **Mission board** (`M`) and finish missions to earn XP.
3. Right-click anywhere on the map to add a note. Drag on the map to draw a circle or rectangle.
4. Search a place on Earth to see its boundaries and pin, or search coordinates like `28.61, 77.20` on any world.
5. Play on consecutive days to keep your streak and earn +20 XP.

Your progress is saved in the browser and synced to the shared leaderboard.

### Ranks and Levels

| Level | XP needed | Rank |
|-------|-----------|------|
| 1 | 0 | Cadet |
| 2 | 80 | Scout |
| 3 | 200 | Navigator |
| 4 | 380 | Cartographer |
| 5 | 600 | Commander |
| 6 | 850 | Trailblazer |
| 7 | 1150 | Legend |
| 8 | 1450 | Cosmic Legend |

---

## Missions (22 total, 1450 XP)

### Earth
| Mission | Task | XP |
|---------|------|----|
| Blue Planet | Open the Earth map | 30 |
| Infrared Eye | Open the False Color (Infrared) layer | 60 |
| Heat Seeker | Open the Land Surface Temperature layer | 60 |
| Ice Watch | Open the Snow & Ice Cover layer | 60 |
| City Lights | Open the Night Lights layer | 60 |
| Ocean Explorer | Open the Sea Surface Temperature layer | 60 |
| Ocean Floor | Open the Shaded Relief & Bathymetry layer | 60 |
| Water Watch | Add a Water / Ice annotation on Earth | 90 |
| Time Traveler | View Earth imagery from two different dates | 60 |

### Moon
| Mission | Task | XP |
|---------|------|----|
| Lunar Scout | Open the Moon map | 30 |
| Crater Hunter | Add a Crater annotation on the Moon | 100 |
| Moon Mapper | Place 3 annotations on the Moon | 110 |

### Mars
| Mission | Task | XP |
|---------|------|----|
| Red Planet | Open the Mars map | 30 |
| Basin Broker | Add a Region annotation on Mars | 100 |
| Peak Finder | Add a Mountain annotation on Mars | 100 |

### Any world
| Mission | Task | XP |
|---------|------|----|
| First Contact | Place your first annotation | 50 |
| Shape Shifter | Draw a circle or a rectangle | 70 |
| Pathfinder | Search with coordinates (lat, lng) | 50 |
| Signal Caller | Copy a share link | 40 |
| Deep Diver | Zoom in to level 6 | 60 |
| Fact Checker | Edit a saved annotation | 50 |
| Grand Tour | Visit Earth, the Moon and Mars | 120 |

---

## Earth Science Layers

The Earth view has 7 working NASA GIBS layers plus a **Boundaries** overlay (8 layers in total). Six science layers are tied to missions.

| Layer | What it shows | Mission |
|-------|---------------|---------|
| True Color | Daily natural color view from VIIRS NOAA-20 | Base layer |
| False Color (Infrared) | Ice, snow, clouds and burn scars | Infrared Eye |
| Land Surface Temperature | Daytime ground temperature | Heat Seeker |
| Snow & Ice Cover | Daily snow and ice index | Ice Watch |
| Night Lights | Earth at night (Black Marble) | City Lights |
| Sea Surface Temperature | Ocean temperature and currents | Ocean Explorer |
| Shaded Relief & Bathymetry | Terrain relief and ocean floor | Ocean Floor |
| Boundaries | Country, state, city, district and village borders | Auto on search |

### Automatic Boundaries on Search

Search a place on Earth and the map switches to the **Boundaries** layer, pins the place and draws clear borders:

- **Russia** (country) → country boundary + pin
- **Taj Mahal** (landmark) → state boundary + city boundary + pin
- **A village** → village boundary (when mapped) + city or district boundary + pin

Boundary data comes from OpenStreetMap (Nominatim). Press `B` to show or hide the layers panel on Earth.

---

## Rover Landing Sites

Open the **Rovers** tab in the game HUD (or press `R`) to see where rovers landed on the Moon and Mars. Each card shows the rover, country, year, landing site, coordinates and one quick fact. Click **View site** to fly to that landing spot on the map.

- **Moon:** Lunokhod 1, Apollo 15/16/17 rovers, Lunokhod 2, Yutu, Yutu-2, Pragyan
- **Mars:** Sojourner, Spirit, Opportunity, Curiosity, Perseverance, Zhurong

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `M` | Open or close the mission board |
| `L` | Open or close the leaderboard |
| `R` | Open or close the rover landing sites |
| `H` | Show or hide the notes panel |
| `S` | Focus the map search box |
| `B` | Show or hide the Earth layers panel |
| `F` | Toggle fullscreen |
| `?` | Open the shortcut list |
| `1` / `2` / `3` | Switch to Earth / Moon / Mars |
| `Esc` | Cancel drawing or close a dialog |
| `Home` | Return to the landing screen |
| Right-click | Quick-annotate a location on the map |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/annotations?dataset=` | List annotations |
| `POST` | `/api/annotations` | Create an annotation |
| `PUT` | `/api/annotations/:id` | Update user, note or category |
| `DELETE` | `/api/annotations/:id` | Delete an annotation |
| `GET` | `/api/annotations/export?dataset=` | Download annotations as JSON |
| `GET` | `/api/stats` | Notes per world and explorer count |
| `GET` | `/api/nasa-layers` | Curated Earth science layers |
| `GET` | `/api/celestial-info/:body` | Facts for Earth, Moon or Mars |
| `GET` | `/api/leaderboard` | Top explorers by XP |
| `POST` | `/api/players` | Save player XP, level and missions |
| `GET` | `/health` | Service health check |

---

## Tech Stack

| Part | Technology |
|------|------------|
| Frontend | HTML5, CSS3, vanilla JavaScript, Leaflet 1.9.4 (served locally from `public/vendor/leaflet`) |
| Backend | Node.js 20+, Express 5, Socket.IO 4 |
| Database | SQLite (`sqlite3`) for notes and players |
| Real-time | Socket.IO (new, edited and deleted notes, leaderboard updates) |
| Data sources | NASA GIBS (Earth), LRO WAC via NASA Trek (Moon), Mars Trek Viking (Mars), OpenStreetMap Nominatim (search and boundaries) |
| Fonts | Google Fonts (Inter, Space Grotesk) |
| Runtime | Local server, or temporary public link with Cloudflare Quick Tunnel |

### Project Structure

```
SpectralVision-Game/
├── server.js                  Express server, API, Socket.IO, security headers
├── package.json
├── run.bat                    Windows launcher (localhost)
├── run-cloudflare.bat         Windows launcher with temporary public link
├── public/
│   ├── index.html             Game app page
│   ├── moon.html              Standalone lunar map (/moon)
│   ├── mars.html              Standalone Mars map (/mars)
│   ├── script.js              Game, map, search, boundaries and leaderboard logic
│   ├── style.css              App styles
│   ├── vendor/leaflet/        Leaflet 1.9.4 (local copy, no CDN at runtime)
│   └── assets/screenshots/    README screenshots
├── annotations.db             SQLite database (created at first start, ignored by git)
└── LICENSE
```

### Security

- Security headers on every response: Content Security Policy, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `X-Powered-By` is disabled.
- The Content Security Policy allows only the sources the app needs. Leaflet is hosted in the project, so no third-party script runs from a CDN.
- JSON body limit of 100 KB, strict input checks on coordinates, shapes, datasets and categories, and generic error messages.
- Write rate limit: 60 write requests per minute per IP (Cloudflare Tunnel clients are limited by `CF-Connecting-IP`).
- Leaderboard values are clamped to the real game limits (XP, level, missions).
- Text input is cleaned of control characters and length-limited. The frontend escapes all user text before it reaches the page.

---

## Contributors

| Name | Role |
|------|------|
| **Jay Bhusari** | Full-Stack Developer & Project Lead |
| **Saul Patil** | Data Specialist — Managing NASA Datasets & Resources |

---

## Data Credits

Imagery and data are provided by NASA (NASA GIBS, NASA LRO, NASA Mars Trek). Search and boundary data are provided by OpenStreetMap contributors through Nominatim. This project is not affiliated with NASA.

---

## License

MIT — see [LICENSE](LICENSE).
