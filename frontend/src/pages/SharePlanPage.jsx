import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import SnowParticles from '../components/SnowParticles'

export default function SharePlanPage() {
  const { planId } = useParams()
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getPlan(planId)
      .then(setPlan)
      .catch((e) => setError(e.message))
  }, [planId])

  return (
    <div className="aurora-bg min-h-screen text-slate-100 p-4 sm:p-8 relative">
      <SnowParticles />
      <div className="relative z-10 max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-extrabold text-white">
            Kohra Run &middot; Rider View
          </h1>
          <Link to="/app/planner" className="text-xs text-teal-300 hover:underline">
            Open Full App
          </Link>
        </div>

        {error && <div className="glass-card rounded-2xl p-4 text-rose-300">{error}</div>}
        {plan && (
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <strong className="text-lg text-white">{plan.city}</strong>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                {plan.original.stopsInDanger} &rarr; {plan.optimized.stopsInDanger} danger
              </span>
            </div>
            <p className="text-sm text-slate-200 whitespace-pre-line">{plan.brief}</p>
            <ol className="space-y-1.5 text-sm">
              {plan.optimized.stopDetails.map((s, i) => (
                <li
                  key={s.stopId}
                  className="flex justify-between px-3 py-2 rounded-xl bg-slate-950/60"
                >
                  <span>{i + 1}. {s.name}</span>
                  <span className="font-mono text-xs text-teal-200">{s.eta} ({s.visibilityM}m)</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <p className="text-center text-xs text-slate-400">
          Simulated demo. Decision aid only, not a safety guarantee. Not affiliated with Amazon.
        </p>
      </div>
    </div>
  )
}
