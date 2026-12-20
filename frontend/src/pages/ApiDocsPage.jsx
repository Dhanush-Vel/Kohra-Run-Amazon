import React from 'react'

const ENDPOINTS = [
  { method: 'GET', path: '/health', desc: 'Service health & local runtime flags' },
  { method: 'GET', path: '/weather/cities?limit=5', desc: 'Live Open-Meteo morning fog risk for Indian cities' },
  { method: 'GET', path: '/geocode?q=Amritsar', desc: 'Open-Meteo city coordinate search' },
  { method: 'POST', path: '/auth/signup', desc: 'Create local user with salted scrypt password hash' },
  { method: 'POST', path: '/auth/login', desc: 'Authenticate and receive signed HMAC token' },
  { method: 'POST', path: '/plan', desc: 'Optimize stop sequence against fog visibility & generate EN/TA/HI brief' },
  { method: 'GET', path: '/plan/{planId}', desc: 'Fetch a saved route plan' },
  { method: 'POST', path: '/plan/{planId}/nudge', desc: 'Trigger SNS nudge or return simulated dispatcher email preview' },
  { method: 'POST', path: '/departure-finder', desc: 'Simulate 04:00-12:00 in 15-min steps to find safest departure' },
  { method: 'POST', path: '/fleet', desc: 'Cluster & optimize 12-30 stops across 1-6 riders' },
  { method: 'POST', path: '/assistant', desc: 'Plan-aware Q&A with deterministic evidence tools' },
  { method: 'GET / POST', path: '/checkins', desc: 'Record rider check-in or simulated SOS alert' },
  { method: 'GET', path: '/alerts', desc: 'List dispatcher alerts and simulated email/SNS previews' },
]

export default function ApiDocsPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
          Matches docs/openapi.yaml
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Kohra Run API Reference
        </h1>
      </div>

      <div className="space-y-2.5">
        {ENDPOINTS.map((ep) => (
          <div
            key={ep.path}
            className="glass-card p-4 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] font-mono text-xs font-bold">
                {ep.method}
              </span>
              <code className="text-[var(--text)] font-mono text-xs sm:text-sm font-semibold">
                {ep.path}
              </code>
            </div>
            <span className="text-xs text-[var(--muted)]">{ep.desc}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
