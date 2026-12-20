import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowRight } from 'lucide-react'

const COMMANDS = [
  { label: 'Dashboard', path: '/app', group: 'Navigate' },
  { label: 'Route Planner (8 Cities)', path: '/app/planner', group: 'Navigate' },
  { label: 'Time Machine', path: '/app/time-machine', group: 'Navigate' },
  { label: 'Fleet Dispatch', path: '/app/fleet', group: 'Navigate' },
  { label: 'Fog Risk Heatmap', path: '/app/heatmap', group: 'Navigate' },
  { label: 'Ask Kohra Assistant', path: '/app/assistant', group: 'Navigate' },
  { label: 'History & Compare', path: '/app/history', group: 'Navigate' },
  { label: 'Analytics', path: '/app/analytics', group: 'Navigate' },
  { label: 'Settings', path: '/app/settings', group: 'Navigate' },
  { label: 'API Docs', path: '/app/api', group: 'Navigate' },
  { label: 'About & Disclaimers', path: '/app/about', group: 'Navigate' },
  { label: 'Landing Page', path: '/', group: 'Navigate' },
]

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  if (!open) return null

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="glass-card max-w-lg w-full rounded-2xl overflow-hidden shadow-2xl border border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-teal-300" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page... (Esc to close)"
            className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                navigate(item.path)
                onClose()
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-slate-200 hover:bg-white/10 hover:text-teal-200 transition"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 text-slate-500" />
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-4 text-center text-sm text-slate-400">
              No matching pages
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
