import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, Download, ExternalLink, Printer, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import { useToast } from '../context/ToastContext'

export default function HistoryPage() {
  const { pushToast } = useToast()
  const [plans, setPlans] = useState([])
  const [alerts, setAlerts] = useState([])
  const [query, setQuery] = useState('')
  const [compareIds, setCompareIds] = useState([])

  const loadAll = async () => {
    try {
      const [pRes, aRes] = await Promise.all([api.listPlans(), api.listAlerts()])
      setPlans(pRes.plans || [])
      setAlerts(aRes.alerts || [])
    } catch {}
  }

  useEffect(() => {
    loadAll()
  }, [])

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id],
    )
  }

  const exportCsv = (plan) => {
    const rows = [
      ['Order', 'Stop', 'RoadType', 'ETA', 'VisibilityM', 'Risk', 'InDanger'],
      ...(plan.optimized?.stopDetails || []).map((s, i) => [
        i + 1,
        s.name,
        s.roadType,
        s.eta,
        s.visibilityM,
        s.risk,
        s.inDanger,
      ]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kohra-plan-${plan.planId}.csv`
    a.click()
    URL.revokeObjectURL(url)
    pushToast('Exported CSV!', 'success')
  }

  const handleDelete = async (id) => {
    await api.deletePlan(id)
    pushToast('Plan deleted', 'info')
    loadAll()
  }

  const handleMarkRead = async (id) => {
    await api.markAlertRead(id)
    loadAll()
  }

  const filtered = plans.filter((p) =>
    `${p.city} ${p.planId}`.toLowerCase().includes(query.toLowerCase()),
  )
  const compared = compareIds
    .map((id) => plans.find((p) => p.planId === id))
    .filter(Boolean)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
            Saved Plans, Exports &amp; Alerts
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            History &amp; Alerts Center
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-teal-200 flex items-center gap-2"
        >
          <Printer className="w-4 h-4" /> Print Report
        </button>
      </div>

      {/* Compare Two Plans */}
      {compared.length === 2 && (
        <div className="glass-card rounded-2xl p-4 border-teal-300/30 space-y-2">
          <h2 className="font-display text-base font-bold text-white">Side-by-Side Comparison</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {compared.map((p) => (
              <div key={p.planId} className="rounded-xl bg-slate-950/70 p-3 space-y-1">
                <div className="font-bold text-teal-200">{p.city} (#{p.planId})</div>
                <div>Danger: {p.original?.stopsInDanger} &rarr; {p.optimized?.stopsInDanger}</div>
                <div>Risk: {p.optimized?.totalRisk} &middot; Duration: {p.optimized?.totalDurationMinutes}m</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Plans */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-white">Saved Plans</h2>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by city or ID..."
            className="bg-slate-950/70 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">
            No saved plans yet. Run the Planner to save one.
          </p>
        ) : (
          <div className="space-y-2">
            {filtered.map((p) => (
              <div
                key={p.planId}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-sm"
              >
                <div>
                  <strong className="text-white">{p.city}</strong>
                  <span className="text-xs text-slate-400 ml-2">#{p.planId}</span>
                  <span className="ml-3 text-xs text-emerald-300 font-semibold">
                    {p.original?.stopsInDanger} &rarr; {p.optimized?.stopsInDanger} danger
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleCompare(p.planId)}
                    className={`px-2.5 py-1 rounded-lg border ${
                      compareIds.includes(p.planId)
                        ? 'bg-teal-300 text-slate-950 border-teal-300'
                        : 'border-white/10 text-slate-300'
                    }`}
                  >
                    Compare
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCsv(p)}
                    className="px-2.5 py-1 rounded-lg bg-white/5 text-slate-200 flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                  <Link
                    to={`/share/${p.planId}`}
                    className="px-2.5 py-1 rounded-lg bg-white/5 text-teal-200 flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Share
                  </Link>
                  {p.stops?.[0] && (
                    <Link
                      to={`/track/${p.planId}/${p.stops[0].id}`}
                      className="px-2.5 py-1 rounded-lg bg-white/5 text-violet-200"
                    >
                      Track Stop 1
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(p.planId)}
                    aria-label="Delete plan"
                    className="p-1.5 text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Alerts Center */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-300" /> Alerts Center (Simulated Channels)
        </h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-slate-400 py-3">No alerts yet.</p>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div
                key={a.alertId}
                className={`rounded-xl p-3 border text-xs sm:text-sm flex items-start justify-between gap-3 ${
                  a.severity === 'critical'
                    ? 'bg-rose-500/15 border-rose-400/40'
                    : 'bg-slate-950/60 border-white/10'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-semibold text-white">{a.title}</div>
                  <div className="text-slate-300">{a.message}</div>
                  <div className="text-[11px] text-slate-400">Channel: {a.channel}</div>
                </div>
                {!a.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(a.alertId)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-xs text-teal-200 flex items-center gap-1 shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" /> Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
