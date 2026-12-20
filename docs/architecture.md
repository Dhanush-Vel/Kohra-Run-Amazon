# Kohra Run — Architecture

```mermaid
flowchart LR
  Rider["React + Vite + Leaflet PWA (Runs locally now / Amplify Hosting design)"] -->|"HTTP JSON"| API["local_server.py (Runs locally now) / API Gateway + Lambda (AWS deployment design)"]
  API -->|"Hourly visibility & geocoding"| OpenMeteo["Open-Meteo Forecast & Geocoding API (Live)"]
  API -->|"Pure route risk + 2-opt, Departure, Fleet"| Planner["planner.py, departure.py, fleet.py (Runs locally now)"]
  API -->|"Strands Agents SDK (BRIEF_PROVIDER)"| Brief["Template / Ollama (Runs locally now) / Amazon Bedrock (AWS deployment design)"]
  API -->|"Plans, Users, Alerts, Check-ins"| Store["SQLite .kohra_local.db (Runs locally now) / DynamoDB (AWS deployment design)"]
  API -->|"Optional Auth"| Auth["Salted scrypt + HMAC (Runs locally now) / Amazon Cognito (AWS deployment design)"]
  API -->|"Nudges & SOS (ENABLE_NUDGES)"| Nudge["Simulated Preview (Runs locally now) / EventBridge Scheduler + SNS (AWS deployment design)"]
```
