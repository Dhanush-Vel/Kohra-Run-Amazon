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
          <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
            Operations Overview
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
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
          { label: 'Plans Created', val: kpis.plansCreated, icon: MapPin, color: 'text-[var(--primary)]' },
          {
            label: 'Danger Stops Avoided',
            val: kpis.stopsInDangerAvoided,
            icon: ShieldCheck,
            color: 'text-[var(--safe)]',
          },
          {
            label: 'Avg Risk Reduction',
            val: `${kpis.avgRiskReductionPct}%`,
            icon: TrendingDown,
            color: 'text-[var(--accent)]',
          },
          {
            label: 'Hours Saved at Risk',
            val: `${kpis.savedHoursAtRisk}h`,
            icon: Clock,
            color: 'text-[var(--warn)]',
          },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label} className="glass-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--muted)]">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
              {loading ? '...' : val}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/app/planner"
          className="glass-card p-4 hover:border-[var(--accent)] transition flex items-center gap-3"
        >
          <CloudFog className="w-6 h-6 text-[var(--accent)] shrink-0" />
          <div>
            <div className="font-semibold text-[var(--text)] text-sm">Open Route Planner</div>
            <div className="text-xs text-[var(--muted)]">8 Indian cities &amp; geocoding</div>
          </div>
        </Link>
        <Link
          to="/app/fleet"
          className="glass-card p-4 hover:border-[var(--accent)] transition flex items-center gap-3"
        >
          <Users className="w-6 h-6 text-[var(--primary)] shrink-0" />
          <div>
            <div className="font-semibold text-[var(--text)] text-sm">Fleet Dispatch</div>
            <div className="text-xs text-[var(--muted)]">Split stops across 6 riders</div>
          </div>
        </Link>
        <Link
          to="/app/time-machine"
          className="glass-card p-4 hover:border-[var(--accent)] transition flex items-center gap-3"
        >
          <Clock className="w-6 h-6 text-[var(--safe)] shrink-0" />
          <div>
            <div className="font-semibold text-[var(--text)] text-sm">Time Machine</div>
            <div className="text-xs text-[var(--muted)]">Replay fog &amp; safe departure</div>
          </div>
        </Link>
      </div>

      {/* Today's Fog Risk by City + Recent Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-[var(--text)]">
            Today&apos;s Morning Fog Risk
          </h2>
          <div className="space-y-2">
            {(data?.cities || []).map((c) => (
              <div
                key={c.city}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm"
              >
                <span className="font-semibold text-[var(--text)]">{c.city}</span>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[var(--muted)]">
                    {c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                      c.riskLevel === 'high'
                        ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                        : c.riskLevel === 'moderate'
                        ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                        : 'bg-[var(--safe-soft)] text-[var(--safe)]'
                    }`}
                  >
                    {c.riskLevel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text)]">
              Recent Plans &amp; Alerts
            </h2>
            <Bell className="w-4 h-4 text-[var(--muted)]" />
          </div>
          {(data?.recentPlans || []).length === 0 ? (
            <div className="text-sm text-[var(--muted)] py-6 text-center">
              No saved plans yet. Run your first optimization in the Planner!
            </div>
          ) : (
            <div className="space-y-2">
              {data.recentPlans.map((p) => (
                <div
                  key={p.planId}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm"
                >
                  <div>
                    <span className="font-semibold text-[var(--text)]">{p.city}</span>
                    <span className="text-xs text-[var(--faint)] ml-2">#{p.planId}</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--safe-soft)] text-[var(--safe)]">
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
