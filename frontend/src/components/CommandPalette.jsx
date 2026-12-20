import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowRight } from 'lucide-react'

const COMMANDS = [
  { label: 'Dashboard', path: '/app' },
  { label: 'Route Planner (8 Cities)', path: '/app/planner' },
  { label: 'Time Machine', path: '/app/time-machine' },
  { label: 'Fleet Dispatch', path: '/app/fleet' },
  { label: 'Fog Risk Heatmap', path: '/app/heatmap' },
  { label: 'Ask Kohra Assistant', path: '/app/assistant' },
  { label: 'History & Compare', path: '/app/history' },
  { label: 'Analytics', path: '/app/analytics' },
  { label: 'Settings', path: '/app/settings' },
  { label: 'API Docs', path: '/app/api' },
  { label: 'About & Disclaimers', path: '/app/about' },
  { label: 'Landing Page', path: '/' },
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-[#1B274A]/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="glass-card max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search className="w-4 h-4 text-[var(--accent)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page... (Esc to close)"
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none"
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
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-[var(--text)] hover:bg-[var(--surface-2)] transition"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 text-[var(--muted)]" />
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-4 text-center text-sm text-[var(--muted)]">
              No matching pages
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
