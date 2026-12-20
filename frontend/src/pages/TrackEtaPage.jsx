import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CloudFog, PackageCheck } from 'lucide-react'
import { api } from '../api/client'

export default function TrackEtaPage() {
  const { planId, stopId } = useParams()
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getPlan(planId)
      .then(setPlan)
      .catch((e) => setError(e.message))
  }, [planId])

  const detail = plan?.optimized?.stopDetails?.find((d) => d.stopId === stopId)

  return (
    <div className="aurora-bg min-h-screen text-[var(--text)] flex items-center justify-center p-4">
      <div className="glass-card max-w-md w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
            Simulated Customer ETA
          </span>
          <PackageCheck className="w-5 h-5 text-[var(--accent)]" />
        </div>

        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        {detail && (
          <>
            <h1 className="font-display text-2xl font-bold text-[var(--text)]">{detail.name}</h1>
            <div className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-4 space-y-1">
              <div className="text-xs font-semibold text-[var(--muted)]">Fog-Adjusted Arrival Window</div>
              <div className="font-display text-2xl font-extrabold text-[var(--text)]">
                Around {detail.eta} IST
              </div>
              <p className="text-xs text-[var(--muted)] flex items-center gap-1.5 pt-1">
                <CloudFog className="w-4 h-4 text-[var(--accent)] shrink-0" />
                Route adjusted for winter morning fog ({detail.visibilityM} m visibility).
              </p>
            </div>
            <ol className="space-y-2 text-xs text-[var(--muted)] border-l-2 border-[var(--accent)] pl-3">
              <li><strong className="text-[var(--text)]">Dispatched:</strong> Hub departure {plan.startTime.slice(11, 16)}</li>
              <li><strong className="text-[var(--text)]">Fog Optimization:</strong> Safer sequence active</li>
              <li><strong className="text-[var(--safe)]">Estimated Arrival:</strong> {detail.eta}</li>
            </ol>
          </>
        )}

        <p className="text-[11px] text-[var(--faint)] text-center pt-2 border-t border-[var(--border)]">
          Simulated demo only. Not affiliated with Amazon.
        </p>
      </div>
    </div>
  )
}
