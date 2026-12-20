import React, { useEffect, useState } from 'react'
import { BarChart3, Clock, ShieldCheck, TrendingDown } from 'lucide-react'
import { api } from '../api/client'

export default function AnalyticsPage() {
  const [plans, setPlans] = useState([])

  useEffect(() => {
    api
      .listPlans()
      .then((res) => setPlans(res.plans || []))
      .catch(() => {})
  }, [])

  const totalAvoided = plans.reduce(
    (acc, p) =>
      acc + Math.max(0, (p.original?.stopsInDanger || 0) - (p.optimized?.stopsInDanger || 0)),
    0,
  )
  const totalStops = plans.reduce((acc, p) => acc + (p.stops?.length || 0), 0)
  const totalViolations = plans.reduce(
    (acc, p) => acc + (p.optimized?.timeWindowViolations?.length || 0),
    0,
  )
  const onTimePct = totalStops > 0 ? Math.round(((totalStops - totalViolations) / totalStops) * 100) : 100
  const savedHours = ((totalAvoided * 18) / 60).toFixed(1)

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
          Computed From Saved Plans
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          Season Analytics
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Saved Plans', val: plans.length, icon: BarChart3 },
          { label: 'Danger Stops Avoided', val: totalAvoided, icon: ShieldCheck },
          { label: 'On-Time Window Rate', val: `${onTimePct}%`, icon: TrendingDown },
          { label: 'Exposure Hours Saved', val: `${savedHours}h`, icon: Clock },
        ].map(({ label, val, icon: Icon }) => (
          <div key={label} className="glass-card rounded-2xl p-4 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-400">
              <span>{label}</span>
              <Icon className="w-4 h-4 text-teal-300" />
            </div>
            <div className="font-display text-2xl font-extrabold text-white">{val}</div>
          </div>
        ))}
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-white">
          Danger Reduction Across Plans
        </h2>
        {plans.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">
            Run a few plans in the Planner to populate season analytics.
          </p>
        ) : (
          <div className="space-y-2.5">
            {plans.slice(0, 8).map((p) => {
              const orig = p.original?.stopsInDanger || 0
              const opt = p.optimized?.stopsInDanger || 0
              return (
                <div key={p.planId} className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>{p.city} (#{p.planId})</span>
                    <span>Original {orig} &rarr; Optimized {opt}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden flex">
                    <div
                      className="bg-emerald-400 h-full"
                      style={{ width: `${orig > 0 ? Math.max(10, ((orig - opt) / orig) * 100) : 100}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
