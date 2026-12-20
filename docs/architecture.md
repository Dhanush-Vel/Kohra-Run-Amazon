# Kohra Run — Architecture

```mermaid
flowchart LR
  Rider["Rider / Dispatcher Browser (Runs Locally / Amplify)"] -->|"POST /plan, GET /plan/{id}, POST /nudge"| LocalAPI["local_server.py (Runs Locally) / API Gateway + Lambda (AWS)"]
  LocalAPI -->|"Hourly visibility & temp"| OpenMeteo["Open-Meteo API (Live) / Demo Fog Curve"]
  LocalAPI -->|"Pure route risk + 2-opt"| Planner["planner.py (Runs Locally & Lambda)"]
  LocalAPI -->|"Strands Agents SDK (BRIEF_PROVIDER)"| Brief["Template / Ollama (Local) or Bedrock (AWS)"]
  LocalAPI -->|"Save / Get planId"| Store["Local JSON + Memory (Local) / DynamoDB (AWS)"]
  LocalAPI -->|"Optional ENABLE_NUDGES=true"| Nudge["Simulated Preview (Local) / EventBridge + SNS (AWS)"]
```
