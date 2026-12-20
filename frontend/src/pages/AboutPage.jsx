import React from 'react'
import { ExternalLink, ShieldAlert } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
          Project Proof &amp; Methodology
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          About Kohra Run
        </h1>
      </div>

      <div className="glass-card p-5 bg-[var(--danger-soft)] flex gap-3 text-sm text-[var(--danger)]">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <strong>Disclaimers:</strong> Kohra Run is a decision aid only, not a safety guarantee.
          All delivery stops, riders, and alerts are simulated. It is not affiliated with Amazon.
        </div>
      </div>

      <div className="glass-card p-5 space-y-3 text-sm text-[var(--muted)]">
        <h2 className="font-display text-lg font-bold text-[var(--text)]">Risk Scoring Formula</h2>
        <pre className="bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-3 font-mono text-xs text-[var(--text)] overflow-x-auto">
{`risk = visibilityFactor * roadWeight + coldFactor
  visibilityFactor: 1.0 (<200m), 0.6 (<500m), 0.3 (<1000m), else 0
  roadWeight:       highway 1.5, open_road 1.2, dense_cluster 0.6
  coldFactor:       0.15 if temp < 8°C else 0
  speedMultiplier:  x1.4 (<200m), x1.2 (<500m), else 1.0`}
        </pre>
      </div>

      <div className="glass-card p-5 space-y-3 text-sm text-[var(--muted)]">
        <h2 className="font-display text-lg font-bold text-[var(--text)]">
          Local vs AWS Architecture
        </h2>
        <p>
          Runs 100% locally on Windows (<code>local_server.py</code>, SQLite, Strands Agents
          template/Ollama fallback, Open-Meteo, React + Vite + Leaflet) and ships with{' '}
          <code>template.yaml</code> for AWS SAM deployment (Lambda, API Gateway, DynamoDB,
          Bedrock, EventBridge Scheduler, SNS, Cognito, Amplify).
        </p>
        <a
          href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-[var(--text)] hover:text-[var(--accent)] font-semibold"
        >
          View Source on GitHub <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  )
}
