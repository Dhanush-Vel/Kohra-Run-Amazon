# Kohra Run

**Fog-aware winter last-mile delivery route planner for India.**

> **Disclaimers:** This is a decision aid, not a safety guarantee. Orders and routes are simulated. Kohra Run is not affiliated with Amazon.

---

## Problem

During winter mornings in Indian cities, visibility can drop below 200 m before 08:00 IST. Standard delivery sequences often send riders onto highways and open roads during peak fog, increasing exposure to low-visibility hazards.

## How It Works

1. **Stop Setup:** Enter 8–12 delivery stops with road types (`highway`, `open_road`, `dense_cluster`) and time windows, or load a city sample (Chennai, Delhi, Lucknow).
2. **Weather Forecast:** Fetches hourly `visibility`, `temperature_2m`, `relative_humidity_2m`, and `dew_point_2m` from Open-Meteo, or overlays the clearly labeled **Demo fog scenario** winter-morning visibility curve when live weather is clear.
3. **Fog-Aware Optimization (`planner.py`):** Evaluates `risk = visibilityFactor * roadWeight + coldFactor`, applies low-visibility travel slowdowns, and runs greedy + 2-opt re-sequencing to shift high-risk stops into clearer hours.
4. **AI Rider Brief (`brief.py`):** Uses the **Strands Agents SDK** (AWS open source), configurable via `BRIEF_PROVIDER` (`template` | `bedrock` | `ollama`), with automatic fallback to deterministic English or Tamil templates.
5. **Hero Result:** Shows **Original: 3 in danger → Optimized: 0** with animated metrics, a CartoDB Dark Matter Leaflet map, an hourly visibility area chart with stop ETAs, and a simulated dispatcher alert preview.

## Screenshots

- *Hero Compare & Mission Rail (Desktop)* — `[docs/screenshots/desktop-hero.png]` *(placeholder)*
- *Dark-Mode Route Map & Visibility Area Chart* — `[docs/screenshots/map-chart.png]` *(placeholder)*
- *Mobile Floating Dock (360px)* — `[docs/screenshots/mobile-dock.png]` *(placeholder)*

## Local vs AWS Architecture

| Component | Runs Locally Now | Intended AWS Deployment (`template.yaml`) |
|---|---|---|
| Frontend | Vite dev server (`npm run dev`) | AWS Amplify Hosting |
| API & Compute | `backend/local_server.py` | Amazon API Gateway (HTTP API) + AWS Lambda (Python 3.12) |
| AI Rider Brief | Strands template / local Ollama (`BRIEF_PROVIDER`) | Amazon Bedrock via Strands Agents SDK |
| Persistence | In-memory + `.kohra_plans_local.json` | Amazon DynamoDB (`KohraPlans`) |
| Dispatcher Nudges | Simulated email preview (`ENABLE_NUDGES=false`) | Amazon EventBridge Scheduler + Amazon SNS |

## Run Locally on Windows (No AWS Account Required)

### 1. Backend
```powershell
cd kohra-run\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v
python local_server.py
```
The local API runs at `http://127.0.0.1:3000` with `BRIEF_PROVIDER=template` by default.

### 2. Frontend
```powershell
cd kohra-run\frontend
npm install
npm run dev
```
Open the Vite URL (usually `http://localhost:5173`).

## Optional: LocalStack / SAM Local / AWS Deployment

If you later install AWS SAM CLI (`sam`) or LocalStack:
```powershell
cd kohra-run
sam build
sam local start-api   # optional local Lambda emulation
sam deploy --guided   # deploy to AWS when you have an account
```

## Limitations

- **Simulated Orders:** Stop coordinates, road types, and time windows are simulated.
- **Coarse Visibility Forecasts:** Hourly weather grids do not capture hyper-local street fog pockets.
- **Decision Aid Only:** Does not replace rider judgment or guarantee road safety.
