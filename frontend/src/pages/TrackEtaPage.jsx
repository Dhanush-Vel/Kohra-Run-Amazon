import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CloudFog, PackageCheck } from 'lucide-react'
import { api } from '../api/client'
import SnowParticles from '../components/SnowParticles'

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
    <div className="aurora-bg min-h-screen text-slate-100 flex items-center justify-center p-4 relative">
      <SnowParticles />
      <div className="relative z-10 glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
            Simulated Customer ETA
          </span>
          <PackageCheck className="w-5 h-5 text-teal-300" />
        </div>

        {error && <p className="text-sm text-rose-300">{error}</p>}
        {detail && (
          <>
            <h1 className="font-display text-2xl font-bold text-white">{detail.name}</h1>
            <div className="rounded-xl bg-teal-400/10 border border-teal-300/30 p-4 space-y-1">
              <div className="text-xs text-teal-200">Fog-Adjusted Arrival Window</div>
              <div className="font-display text-2xl font-extrabold text-white">
                Around {detail.eta} IST
              </div>
              <p className="text-xs text-slate-300 flex items-center gap-1.5 pt-1">
                <CloudFog className="w-4 h-4 text-amber-300 shrink-0" />
                Route adjusted for winter morning fog ({detail.visibilityM} m visibility).
              </p>
            </div>
            <ol className="space-y-2 text-xs text-slate-300 border-l-2 border-teal-400/40 pl-3">
              <li><strong className="text-white">Dispatched:</strong> Hub departure {plan.startTime.slice(11, 16)}</li>
              <li><strong className="text-white">Fog Optimization:</strong> Safer sequence active</li>
              <li><strong className="text-teal-300">Estimated Arrival:</strong> {detail.eta}</li>
            </ol>
          </>
        )}

        <p className="text-[11px] text-slate-400 text-center pt-2 border-t border-white/10">
          Simulated demo only. Not affiliated with Amazon.
        </p>
      </div>
    </div>
  )
}
