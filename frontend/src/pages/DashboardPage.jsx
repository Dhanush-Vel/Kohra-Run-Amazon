import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Clock,
  CloudFog,
  MapPin,
  ShieldCheck,
  TrendingDown,
  Users,
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  const kpis = data?.kpis || {
    plansCreated: 0,
    stopsInDangerAvoided: 0,
    avgRiskReductionPct: 0,
    savedHoursAtRisk: 0,
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
            Operations Overview
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Good morning, {user?.name || 'Guest'}
          </h1>
        </div>
        <Link
          to="/app/planner"
          className="aurora-btn px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 min-h-[44px]"
        >
          New Fog Route <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Plans Created', val: kpis.plansCreated, icon: MapPin, color: 'text-teal-300' },
          {
            label: 'Danger Stops Avoided',
            val: kpis.stopsInDangerAvoided,
            icon: ShieldCheck,
            color: 'text-emerald-300',
          },
          {
            label: 'Avg Risk Reduction',
            val: `${kpis.avgRiskReductionPct}%`,
            icon: TrendingDown,
            color: 'text-violet-300',
          },
          {
            label: 'Hours Saved at Risk',
            val: `${kpis.savedHoursAtRisk}h`,
            icon: Clock,
            color: 'text-amber-300',
          },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label} className="glass-card rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {loading ? '...' : val}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/app/planner"
          className="glass-card rounded-2xl p-4 hover:border-teal-300/40 transition flex items-center gap-3"
        >
          <CloudFog className="w-6 h-6 text-teal-300 shrink-0" />
          <div>
            <div className="font-semibold text-white text-sm">Open Route Planner</div>
            <div className="text-xs text-slate-400">8 Indian cities &amp; geocoding</div>
          </div>
        </Link>
        <Link
          to="/app/fleet"
          className="glass-card rounded-2xl p-4 hover:border-teal-300/40 transition flex items-center gap-3"
        >
          <Users className="w-6 h-6 text-violet-300 shrink-0" />
          <div>
            <div className="font-semibold text-white text-sm">Fleet Dispatch</div>
            <div className="text-xs text-slate-400">Split stops across 6 riders</div>
          </div>
        </Link>
        <Link
          to="/app/time-machine"
          className="glass-card rounded-2xl p-4 hover:border-teal-300/40 transition flex items-center gap-3"
        >
          <Clock className="w-6 h-6 text-emerald-300 shrink-0" />
          <div>
            <div className="font-semibold text-white text-sm">Time Machine</div>
            <div className="text-xs text-slate-400">Replay fog &amp; safe departure</div>
          </div>
        </Link>
      </div>

      {/* Today's Fog Risk by City + Recent Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-white">
            Today&apos;s Morning Fog Risk
          </h2>
          <div className="space-y-2">
            {(data?.cities || []).map((c) => (
              <div
                key={c.city}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 text-sm"
              >
                <span className="font-medium text-white">{c.city}</span>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-300">
                    {c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                      c.riskLevel === 'high'
                        ? 'bg-rose-500/20 text-rose-300'
                        : c.riskLevel === 'moderate'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {c.riskLevel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Recent Plans &amp; Alerts</h2>
            <Bell className="w-4 h-4 text-slate-400" />
          </div>
          {(data?.recentPlans || []).length === 0 ? (
            <div className="text-sm text-slate-400 py-6 text-center">
              No saved plans yet. Run your first optimization in the Planner!
            </div>
          ) : (
            <div className="space-y-2">
              {data.recentPlans.map((p) => (
                <div
                  key={p.planId}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 text-sm"
                >
                  <div>
                    <span className="font-semibold text-white">{p.city}</span>
                    <span className="text-xs text-slate-400 ml-2">#{p.planId}</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-300">
                    {p.original?.stopsInDanger} &rarr; {p.optimized?.stopsInDanger} in danger
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
