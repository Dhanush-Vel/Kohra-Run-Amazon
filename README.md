# Kohra Run

**Fog-aware winter last-mile delivery route planner for India.**

> **Disclaimers:** This is a decision aid, not a safety guarantee. All delivery stops, riders, and alerts are simulated. Kohra Run is not affiliated with Amazon.

---

## Problem

During winter mornings across Indian cities, dense fog (<200 m visibility) before 08:00 IST exposes delivery riders on highways and open roads to severe hazards. Standard shortest-path routing ignores hourly visibility shifts.

## Features

- **Landing & Open Guest Access (`/` & `/login`):** Animated `3 -> 0` hero, live 5-city Open-Meteo fog widget, FAQ, and instant Guest Rider/Dispatcher access (plus optional salted-scrypt local auth).
- **8-City Route Planner (`/app/planner`):** Chennai, Delhi, Lucknow, Mumbai, Kolkata, Bengaluru, Hyderabad, Amritsar + Open-Meteo Geocoding city search, drag-and-drop stop reordering, EN/TA/HI briefs, Voice Brief (`speechSynthesis`), and Rider Safety Center (gear checklist, check-in, simulated SOS).
- **Time Machine & Safe Departure Finder (`/app/time-machine`):** Play/pause timeline scrubbing rider position & fog opacity, plus 04:00–12:00 15-min departure simulation.
- **Multi-Rider Fleet Dispatch (`/app/fleet`):** Balanced spatial clustering across 1–6 riders with drag-and-drop stop reassignment and lowest-exposure leaderboard.
- **Fog Risk Heatmap (`/app/heatmap`):** Approximate interpolated city visibility grid + 24-hour multi-city bar comparison.
- **Ask Kohra Assistant (`/app/assistant`):** Plan-aware Q&A with deterministic evidence tools.
- **History, Compare, Export & Public Links (`/app/history`, `/share/:planId`, `/track/:planId/:stopId`):** Side-by-side plan compare, CSV export, print report, Alerts Center, Rider Share view, and Customer Fog-Adjusted ETA page.
- **Analytics, Settings, PWA & OpenAPI (`/app/analytics`, `/app/settings`, `/app/api`, `/app/about`):** Season metrics, configurable cutoffs, offline PWA shell, and `docs/openapi.yaml`.

## Screenshots

Capture and place screenshots in `docs/screenshots/`:
1. `docs/screenshots/landing.png` — Landing page, floating pill nav, bento features & live 5-city fog widget
2. `docs/screenshots/signup.png` — Split Sign-Up / Login page
3. `docs/screenshots/planner-hero.png` — Planner `Original: 3 in danger -> Optimized: 0` hero & light map
3. `docs/screenshots/time-machine.png` — Time Machine replay & Safe Departure Finder
4. `docs/screenshots/fleet.png` — Multi-rider Fleet Dispatch & leaderboard
5. `docs/screenshots/heatmap.png` — Fog Risk Heatmap & multi-city chart
6. `docs/screenshots/assistant.png` — Ask Kohra Assistant with evidence chips

## Architecture (Local vs AWS)

```mermaid
flowchart LR
  Browser["React + Vite + Leaflet PWA (Runs Locally / Amplify)"] -->|"HTTP JSON"| API["local_server.py (Runs Locally) / API Gateway + Lambda (AWS)"]
  API -->|"Visibility & Geocoding"| OpenMeteo["Open-Meteo API / Demo Fog Curve"]
  API -->|"Risk 2-Opt, Fleet, Departure"| Planner["planner.py, fleet.py, departure.py"]
  API -->|"Strands Agents SDK"| Brief["Template / Ollama (Local) or Bedrock (AWS)"]
  API -->|"Plans, Users, Alerts, Check-ins"| Store["SQLite (Runs Locally) / DynamoDB (AWS)"]
  API -->|"Nudges & SOS Preview"| Nudge["Simulated Preview (Local) / EventBridge + SNS (AWS)"]
```

| Component | Runs Locally Now | Intended AWS Deployment (`template.yaml`) |
|---|---|---|
| Frontend | Vite dev server (`npm run dev`) | AWS Amplify Hosting |
| API & Compute | `backend/local_server.py` | Amazon API Gateway (HTTP API) + AWS Lambda (Python 3.12) |
| AI Brief & Assistant | Strands Agents SDK (`template` / `ollama`) | Amazon Bedrock via Strands Agents SDK |
| Persistence | SQLite (`.kohra_local.db`) | Amazon DynamoDB (`KohraPlans`, `KohraUsers`, `KohraAlerts`, `KohraCheckins`) |
| Auth | Salted `scrypt` + HMAC tokens (`REQUIRE_LOGIN=false`) | Amazon Cognito (`KohraUserPool`) |
| Nudges | Simulated email preview (`ENABLE_NUDGES=false`) | Amazon EventBridge Scheduler + Amazon SNS |

## Run Locally on Windows

### Backend
```powershell
cd kohra-run\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v
python local_server.py
```

### Frontend
```powershell
cd kohra-run\frontend
npm install
npm run dev
```

## Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `BRIEF_PROVIDER` | `template` | `template`, `bedrock`, or `ollama` |
| `REQUIRE_LOGIN` | `false` | Enforce token auth on `/app` routes |
| `ENABLE_NUDGES` | `false` | Publish real SNS alerts when deployed |
| `KOHRA_DB_PATH` | `.kohra_local.db` | Local SQLite database path |
| `VITE_API_URL` | `http://127.0.0.1:3000` | Backend API URL for Vite |

## Testing

```powershell
python -m pytest kohra-run\backend -c kohra-run\backend\pytest.ini -v
cd kohra-run\frontend; npm run build
```

## Limitations & Next Steps

- **Simulated Orders & Alerts:** Stops, riders, and SOS/SNS alerts are simulated.
- **Coarse Visibility Forecasts:** Hourly weather grids do not capture hyper-local street fog pockets.
- **Next Steps:** Integrate live traffic speeds, real-time rider telemetry, and hyper-local roadside visibility sensors.
