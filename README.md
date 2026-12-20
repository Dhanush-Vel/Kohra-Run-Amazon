# Kohra Run: Fog-Safe Route Planner for Winter Delivery Riders

> Plan every winter morning around the fog. Kohra Run re-sequences delivery routes using hourly visibility forecasts so riders avoid dangerous fog on open roads.

![Hackathon](https://img.shields.io/badge/WinterHacks%20x%20AWS-2026-F38C2B?style=flat-square)
![React](https://img.shields.io/badge/React-18-1B274A?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.12%2B-1B274A?style=flat-square)
![AWS SAM](https://img.shields.io/badge/AWS%20SAM-template.yaml-FF9900?style=flat-square)
![Strands Agents](https://img.shields.io/badge/Strands%20Agents-AWS%20Open%20Source-232F3E?style=flat-square)
![Open-Meteo](https://img.shields.io/badge/Weather-Open--Meteo-3B7CB8?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-1E8E6E?style=flat-square)

**Architecture:** [docs/architecture.md](docs/architecture.md) | **API Spec:** [docs/openapi.yaml](docs/openapi.yaml)

---

## The problem

Every winter, dense fog cuts visibility below 200 m on Indian roads in the early morning, right when delivery riders start their rounds. Standard routing tools optimize distance and time, not visibility, so riders end up on open, high-speed roads during the worst fog hours with no cold-weather guidance, and dispatchers cannot see who is exposed.

## The solution

Kohra Run takes a list of delivery stops and the hourly weather forecast, scores fog risk per stop, and re-sequences the route so high-weight highway and open-road stops fall in clearer hours while dense clusters or later-window stops are scheduled safely. A multilingual AI brief tells the rider what to do, and dispatchers get fleet, heatmap, and alert tools.

### Headline result (simulated Chennai demo, labeled in the app)

| | Original route | Optimized route |
|---|---|---|
| Stops in dangerous fog (<200 m) | **3** | **0** |
| Total risk score | **6.6** | **1.26** |

> Note: Delivery stops and orders are simulated; with live forecasts, results vary by day. The simulated fog curve is clearly labeled **"Demo fog scenario (Simulated)"** in the UI.

---

## Features

### Planning
- **Fog-aware route planner (`/app/planner`):** Re-sequences 1–12 stops across 8 Indian cities (Chennai, Delhi, Lucknow, Mumbai, Kolkata, Bengaluru, Hyderabad, Amritsar) plus Open-Meteo Geocoding city search, drag-and-drop stop reordering, road types, and time windows.
- **Original vs Optimized comparison:** Side-by-side stop ETAs with animated danger counts and percentage risk reduction.
- **Live Open-Meteo forecast & visibility chart:** Fetches hourly `visibility`, `temperature_2m`, `relative_humidity_2m`, and `dew_point_2m` with an SVG area chart marking the `<200 m` danger zone and stop ETAs.
- **Safe Departure Finder (`/app/time-machine`):** Simulates start times from `04:00` to `12:00` in 15-minute steps and recommends the lowest-risk departure window with a what-if selector.

### Safety
- **Multilingual rider brief & voice playback:** Generates a `<120`-word numbered brief in **English**, **Tamil**, or **Hindi** via Strands Agents (with deterministic template fallback) and reads it aloud via browser `speechSynthesis`.
- **Warm break & cold-stress guidance:** Suggests a 10-minute warm break when route duration exceeds 2.5 hours and temperature is below `10 °C`, paired with a winter gear checklist.
- **Check-in & SOS (simulated):** Rider check-ins, missed check-in warnings, and a simulated SOS button that logs alerts in the Alerts Center with an SNS email preview.

### Fleet and dispatch
- **Multi-rider fleet dispatch (`/app/fleet`):** Clusters 12–30 stops across 1–6 riders, optimizes each rider's route, displays a lowest-exposure leaderboard, and supports drag-and-drop stop reassignment.
- **Fog risk heatmap (`/app/heatmap`):** Displays an approximate interpolated city visibility grid with an hour slider and a multi-city morning comparison chart.
- **Time Machine (`/app/time-machine`):** Play/pause timeline scrubbing a rider marker along the optimized route with dynamic fog overlay opacity.

### Intelligence
- **Ask Kohra assistant (`/app/assistant`):** Chat Q&A backed by deterministic plan inspection tools (`riskiest stop`, `safest departure`, `warm break`, `summary`) with evidence chips.
- **Season analytics (`/app/analytics`):** Computes total plans, danger stops avoided, on-time window rate, and exposure hours saved from saved plans.

### Platform
- **History, compare & exports (`/app/history`):** Search saved plans, compare two plans side-by-side, export CSV, print reports, and open shareable rider views (`/share/:planId`).
- **Customer ETA page (`/track/:planId/:stopId`):** Public simulated tracking page showing fog-adjusted arrival windows.
- **Auth & guest access (`/signup`, `/login`):** Open guest access by default (`REQUIRE_LOGIN=false`), plus optional local accounts hashed with salted `hashlib.scrypt` and signed HMAC-SHA256 tokens.
- **Light/Dark theme, PWA & shortcuts:** Light-first Kohra theme (White, Sandal `#E7D7BA`, Navy `#1B274A`, Orange `#F38C2B`) with optional dark mode, offline-ready PWA shell, `Ctrl+K` quick jump, and OpenAPI docs (`/app/api`).

---

## How the risk model works

Implemented as a pure function `plan(stops, forecast, start_time, depot)` in `backend/plan/planner.py` (no network or AWS calls):

- **Per-stop risk at ETA:** `risk = visibilityFactor * roadWeight + coldFactor`
  - `visibilityFactor`: `1.0` if `< 200 m` (dangerous), `0.6` if `< 500 m`, `0.3` if `< 1000 m`, else `0.0`
  - `roadWeight`: `highway` = `1.5`, `open_road` = `1.2`, `dense_cluster` = `0.6`
  - `coldFactor`: `0.15` if `tempC < 8.0`, else `0.0`
- **Speed & travel time:** Haversine distance divided by `BASE_SPEED_KMH = 25.0 km/h`, slowed by `speedMultiplier` (`1.4x` under `200 m`, `1.2x` under `500 m`, `1.0x` otherwise).
- **Optimization:** Greedy construction + 2-opt local search (also evaluated from original order) minimizing `totalRisk + violationPenalty + totalDuration * 0.0005`. Early arrivals wait until `windowStart`; late arrivals past `windowEnd` are reported in `timeWindowViolations` rather than failing.
- **Worked example (`sample-data/stops_chennai.json`, 06:00 IST, simulated fog curve):**
  - **Original route** (`193 min`, `3` stops in danger, risk `6.6`): visits `Triplicane High Rd` (`06:09`, `150 m`, risk `1.35`), `Mylapore Luz Corner` (`06:25`, `150 m`, risk `1.35`), and `T. Nagar Pondy Bazaar` (`06:46`, `150 m`, risk `1.65`) during `<200 m` fog.
  - **Optimized route** (`293 min`, `0` stops in danger, risk `1.26` — **81% reduction**): starts at `OMR Sholinganallur` (`07:30`, `320 m`, risk `0.9`), then `Triplicane High Rd` (`08:28`, `850 m`, risk `0.36`), and `Porur Bypass` (`09:08`, `1600 m`, risk `0.0`).

---

## Architecture

```mermaid
flowchart LR
  Browser["React + Vite + Leaflet PWA (Runs locally now / Amplify design)"] -->|"HTTP JSON"| API["local_server.py (Runs locally now) / API Gateway + Lambda (AWS design)"]
  API -->|"Visibility & Geocoding"| OpenMeteo["Open-Meteo API (Live)"]
  API -->|"Risk 2-opt, Departure, Fleet"| Planner["planner.py, departure.py, fleet.py (Runs locally now)"]
  API -->|"Strands Agents SDK"| Brief["Template / Ollama (Runs locally now) / Amazon Bedrock (AWS design)"]
  API -->|"Plans, Users, Alerts, Check-ins"| Store["SQLite .kohra_local.db (Runs locally now) / DynamoDB (AWS design)"]
  API -->|"Optional Auth"| Auth["Salted scrypt + HMAC (Runs locally now) / Cognito (AWS design)"]
  API -->|"Nudges & SOS"| Nudge["Simulated Preview (Runs locally now) / EventBridge Scheduler + SNS (AWS design)"]
```

---

## How AWS is used

| Component | Type | Role in Kohra Run | Status |
|---|---|---|---|
| **Strands Agents SDK** | AWS open source | Agent wrapper for rider brief generation (`brief.py`) | Running locally (template / Ollama) |
| **AWS SAM (`template.yaml`)** | AWS open source | Infrastructure-as-Code for API, Lambdas, DynamoDB, Cognito, SNS | Defined in `template.yaml` |
| **AWS Lambda** | AWS service | Serverless handlers for `/plan`, `/nudge`, and route groups | Defined in `template.yaml` (emulated via `local_server.py`) |
| **Amazon API Gateway** | AWS service | HTTP API routing with CORS | Defined in `template.yaml` |
| **Amazon DynamoDB** | AWS service | Storage for `KohraPlans`, `KohraUsers`, `KohraAlerts`, `KohraCheckins` | Defined in `template.yaml` (SQLite locally) |
| **Amazon Bedrock** | AWS service | LLM model provider (`BEDROCK_MODEL_ID`) for Strands brief | Defined in `template.yaml` (falls back to template locally) |
| **Amazon EventBridge Scheduler** | AWS service | One-time scheduled dispatcher nudge trigger | Defined in `template.yaml` |
| **Amazon SNS** | AWS service | Email delivery for dispatcher fog nudges | Defined in `template.yaml` (simulated preview locally) |
| **Amazon Cognito** | AWS service | Production user pool (`KohraUserPool`) | Defined in `template.yaml` (scrypt/HMAC locally) |
| **AWS Amplify Hosting** | AWS service | Static hosting for the React + Vite frontend | Deployment target (Vite dev locally) |

### Deployment: Vercel (Services, no AWS account needed)

The repository includes [vercel.json](vercel.json) configured for **Vercel Services** (`backend` Python ASGI at `/api/(.*)` and `frontend` Vite SPA at `/(.*)`):

1. In Vercel, click **Add New → Project** and import `https://github.com/Dhanush-Vel/Kohra-Run-Amazon`.
2. Leave the **Root Directory** at the repository root (choose **Services** if prompted for a framework preset).
3. Add these environment variables (`VERCEL` is set automatically by Vercel):
   - `SECRET_KEY` — any long random string (used for stateless HMAC session tokens)
   - `BRIEF_PROVIDER=template`
   - `ENABLE_NUDGES=false`
4. Deploy. Deep links (`/app/planner`, `/signup`) fall back to `index.html` via [frontend/vercel.json](frontend/vercel.json).

> **Hosted demo notes:**
> - **Strands Agents runs locally; the hosted demo uses the template brief** (`backend/requirements.txt` omits heavy LLM/AWS packages to stay within Vercel's serverless size limit, while `backend/requirements-local.txt` includes `strands-agents` and `boto3`).
> - **Hosted demo uses temporary storage; accounts and plans may reset** across cold starts (`/tmp/.kohra_local.db` is ephemeral; a demo account and 3 sample plans are seeded automatically on startup, and valid HMAC tokens recreate user claims seamlessly).

### Deployment: AWS SAM (when an AWS account is available)

```powershell
cd kohra-run
sam build
sam deploy --guided
```

---

## Tech stack

- **Frontend:** React 18, Vite 5, Tailwind CSS 3 (`@tailwindcss/container-queries`), TypeScript/JSX, React Router, Motion (`motion/react` + `framer-motion`), Leaflet + CARTO/OSM tiles, Lucide icons, Fontsource (`Plus Jakarta Sans`, `Inter`, `Instrument Serif`).
- **Backend:** Python 3.12+ (`http.server` local wrapper + AWS Lambda handlers), SQLite local store, `hashlib.scrypt` + HMAC auth.
- **Data & AI:** Open-Meteo Forecast & Geocoding APIs, Strands Agents SDK.
- **Testing:** `pytest` (15 backend unit & handler tests), `tsc --noEmit`, `vite build`.

---

## Getting started (Windows, no AWS account needed)

### Prerequisites
- Python `3.12+` (verified on Python `3.14.3`)
- Node.js `18+` and npm (verified on Node `v24.14.0`, npm `11.9.0`)

### 1. Backend
```powershell
cd kohra-run\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-local.txt
$env:PYTHONPATH="."
python local_server.py
```
Local API listens on `http://127.0.0.1:3000`.

### 2. Frontend
```powershell
cd kohra-run\frontend
npm install
npm run dev
```
Open the local URL printed by Vite (`http://localhost:5173/`, or `http://localhost:5174/` if `5173` is in use).

### 3. Tests & Build
```powershell
python -m pytest kohra-run\backend -c kohra-run\backend\pytest.ini -v
cd kohra-run\frontend; npx tsc --noEmit; npm run build
```

### Environment variables (`.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `SECRET_KEY` | *(ephemeral)* | HMAC signing secret for stateless session tokens (required on Vercel) |
| `BRIEF_PROVIDER` | `template` | Rider brief provider: `template`, `bedrock`, or `ollama` |
| `BEDROCK_MODEL_ID` | `anthropic.claude-3-5-haiku-20241022-v1:0` | Bedrock model ID when `BRIEF_PROVIDER=bedrock` |
| `AWS_REGION` | `ap-south-1` | AWS region for Bedrock/DynamoDB/SNS |
| `TABLE_NAME` | `KohraPlans` | DynamoDB table name (SQLite used when unreachable) |
| `ENABLE_NUDGES` | `false` | Enable EventBridge/SNS nudges (`false` returns simulated preview) |
| `NUDGE_TOPIC_ARN` | *(empty)* | SNS topic ARN for dispatcher emails |
| `DISPATCHER_EMAIL` | `dispatcher@example.com` | Optional SNS subscription email parameter |
| `REQUIRE_LOGIN` | `false` | Require Bearer token on `/app` API routes |
| `KOHRA_DB_PATH` | `backend/.kohra_local.db` | Local SQLite database path (`/tmp/.kohra_local.db` on Vercel) |
| `VITE_API_URL` | `/api` | Backend API base URL (`/api` for Vercel & Vite proxy; API Gateway URL for Amplify) |
| `VITE_ENABLE_NUDGES` | `false` | Optional frontend nudge flag |

---

## API

Full OpenAPI 3.0 specification: [docs/openapi.yaml](docs/openapi.yaml).

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Health check and local config flags |
| `GET` | `/weather/cities` | Morning fog risk summary for 5–8 Indian cities |
| `GET` | `/geocode?q=...` | City coordinate lookup via Open-Meteo |
| `POST` | `/auth/signup` | Register local account (salted `scrypt`) |
| `POST` | `/auth/login` | Authenticate and return signed HMAC token |
| `GET` | `/auth/me` | Return current authenticated user |
| `GET` | `/dashboard` | KPIs, recent plans, alerts, and city fog summary |
| `POST` | `/plan` | Compute fog-optimized route, brief, and save plan |
| `GET` | `/plan/{planId}` | Retrieve saved plan |
| `DELETE` | `/plan/{planId}` | Delete saved plan |
| `GET` | `/plans` | List saved plans |
| `POST` | `/plan/{planId}/nudge` | Trigger SNS nudge or simulated email preview |
| `POST` | `/departure-finder` | Simulate `04:00`–`12:00` start times in 15-min steps |
| `POST` | `/fleet` | Split 12–30 stops across 1–6 riders |
| `POST` | `/assistant` | Plan-aware Q&A with evidence chips |
| `GET` / `POST` | `/checkins` | Record rider check-in or simulated SOS alert |
| `GET` | `/alerts` | List dispatcher alerts |
| `POST` | `/alerts/{alertId}/read` | Mark alert as read |
| `POST` | `/settings/reset` | Clear local SQLite plans, alerts, and check-ins |

<details>
<summary>Sample <code>POST /plan</code> request &amp; abbreviated response</summary>

```json
// Request
{
  "city": "Chennai",
  "startTime": "2026-12-20T06:00:00+05:30",
  "language": "en",
  "simulateFog": true,
  "depot": { "lat": 13.0827, "lng": 80.2707 },
  "stops": [
    { "id": "s1", "name": "Triplicane High Rd", "lat": 13.0588, "lng": 80.2756, "roadType": "open_road", "windowStart": "06:00", "windowEnd": "10:00", "serviceMinutes": 8 }
  ]
}

// Abbreviated Response (200 OK)
{
  "planId": "ca16ef245c54",
  "original": { "stopsInDanger": 3, "totalRisk": 6.6 },
  "optimized": { "stopsInDanger": 0, "totalRisk": 1.26 },
  "briefSource": "template",
  "weatherSource": "simulated",
  "disclaimer": "Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with Amazon."
}
```
</details>

---

## Project structure

```text
kohra-run/
  .env.example
  .gitignore
  LICENSE
  README.md
  template.yaml
  backend/
    local_server.py
    pytest.ini
    requirements.txt
    nudge/handler.py
    plan/
      assistant.py
      auth.py
      brief.py
      db.py
      departure.py
      fleet.py
      handler.py
      planner.py
      store.py
      weather.py
    tests/
      test_handler.py
      test_planner.py
      test_tier2.py
  docs/
    architecture.md
    openapi.yaml
  frontend/
    components.json
    index.html
    package.json
    tailwind.config.js
    tsconfig.json
    vite.config.js
    public/
      favicon.svg
      manifest.webmanifest
      sw.js
    src/
      App.jsx
      index.css
      main.jsx
      api/client.js
      components/
      context/
      data/samples.js
      lib/utils.ts
      pages/
  sample-data/
    stops_chennai.json
    stops_delhi.json
    stops_lucknow.json
```

---

## Screenshots

No screenshot images are committed yet. Capture and place `1440x900` screenshots in `docs/screenshots/`:
- `docs/screenshots/landing.png` — Landing page (`/`)
- `docs/screenshots/signup.png` — Split Sign-Up page (`/signup`)
- `docs/screenshots/planner.png` — Route Planner `Original: 3 -> Optimized: 0` (`/app/planner`)
- `docs/screenshots/dashboard.png` — Operations Dashboard (`/app`)
- `docs/screenshots/time-machine.png` — Time Machine & Safe Departure Finder (`/app/time-machine`)
- `docs/screenshots/fleet.png` — Multi-Rider Fleet Dispatch (`/app/fleet`)
- `docs/screenshots/heatmap.png` — Fog Risk Heatmap (`/app/heatmap`)
- `docs/screenshots/assistant.png` — Ask Kohra Assistant (`/app/assistant`)

---

## Honest scope and limitations

- **Simulated data:** Delivery stops, riders, fleet orders, SOS/check-in alerts, SNS email previews, and customer ETA tracking are simulated.
- **Coarse forecasts:** Open-Meteo provides hourly grid visibility forecasts, which do not capture hyper-local street fog pockets.
- **Not deployed to AWS:** The app runs 100% locally right now; `template.yaml` defines the AWS deployment architecture.
- **SMS in India:** Real SMS alerts in India require DLT sender/template registration, so alerts are previewed locally instead.

## Roadmap

- Live road traffic speed and road-closure feeds
- Native rider mobile app with background GPS check-ins
- Full AWS SAM deployment with Amazon Bedrock, DynamoDB, Cognito, and EventBridge/SNS
- Roadside visibility sensor ingestion and DLT-registered SMS/WhatsApp notifications
- Route learning from historical rider delay feedback

## Built for

**WinterHacks**, Bharat Builds Tour by WeMakeDevs x AWS Builder Center (Dec 17–20, 2026). Solo build by **Dhanush D**.

## Credits and licenses

- **Open-Meteo:** Hourly weather forecast and geocoding APIs
- **Leaflet & OpenStreetMap / CARTO:** Map rendering and Positron/Dark Matter tiles
- **Strands Agents & AWS SAM:** AWS open-source agent SDK and serverless IaC
- **Corbel Dashboard UI:** Adapted from the Corbel component by Code and Chill via 21st.dev (`src/components/ui/corbel-sales-dashboard.tsx`)
- **Fontsource:** Offline `Plus Jakarta Sans`, `Inter`, and `Instrument Serif` font packages
- **License:** MIT ([LICENSE](LICENSE))

## Disclaimer

Kohra Run is a decision aid only, not a safety guarantee. All delivery orders, routes, and alerts are simulated. Kohra Run is not affiliated with or endorsed by Amazon.
