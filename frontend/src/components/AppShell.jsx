import React, { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Bell, Command, Moon, Sun, UserCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../api/client'
import SnowParticles from './SnowParticles'
import MissionRail from './MissionRail'
import CommandPalette from './CommandPalette'

export default function AppShell() {
  const { user, switchRole } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [unreadAlerts, setUnreadAlerts] = useState(0)

  useEffect(() => {
    api
      .listAlerts()
      .then((res) => {
        const unread = (res.alerts || []).filter((a) => !a.isRead).length
        setUnreadAlerts(unread)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((p) => !p)
      } else if (e.key === 'Escape' && paletteOpen) {
        setPaletteOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen])

  return (
    <div className="aurora-bg min-h-screen text-[var(--text)] relative overflow-x-hidden">
      <SnowParticles />

      <MissionRail
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div
        className={`relative z-10 transition-all duration-300 pb-24 sm:pb-10 ${
          collapsed ? 'sm:pl-24' : 'sm:pl-24 lg:pl-64'
        }`}
      >
        {/* Top Floating Glass Bar */}
        <header className="sticky top-3 z-20 px-4 pt-3">
          <div className="max-w-6xl mx-auto kr-topbar rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm text-[var(--muted)] hover:text-[var(--text)] transition min-h-[38px]"
            >
              <Command className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Quick Jump</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[var(--sandal)]/60 text-[var(--text)] text-[11px]">
                Ctrl+K
              </kbd>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                className="p-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--sandal)]/50 border border-[var(--border)] text-[var(--text)] min-h-[38px] min-w-[38px] flex items-center justify-center"
                title={theme === 'light' ? 'Dark theme' : 'Light theme'}
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => switchRole(user?.role === 'rider' ? 'dispatcher' : 'rider')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--sandal)]/50 border border-[var(--border)] text-xs font-semibold text-[var(--text)] min-h-[38px]"
                title="Switch demo role"
              >
                <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="capitalize">{user?.role || 'rider'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/app/history')}
                aria-label="Alerts and history"
                className="relative p-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--sandal)]/50 border border-[var(--border)] text-[var(--text)] min-h-[38px] min-w-[38px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--danger)] text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              <Link
                to="/login"
                className="px-3 py-1.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold min-h-[38px] flex items-center"
              >
                {user?.isGuest ? 'Guest' : user?.name?.split(' ')[0]}
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
          <Outlet />

          <footer className="pt-6 pb-4 border-t border-[var(--border)] text-center text-xs text-[var(--muted)]">
            Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
            Amazon.
          </footer>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
