import React, { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Bell, Command, UserCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import SnowParticles from './SnowParticles'
import MissionRail from './MissionRail'
import CommandPalette from './CommandPalette'

export default function AppShell() {
  const { user, switchRole } = useAuth()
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
    <div className="aurora-bg min-h-screen text-slate-100 relative overflow-x-hidden">
      <SnowParticles />
      <div
        aria-hidden="true"
        className="fog-mist pointer-events-none fixed -top-24 left-1/4 w-[620px] h-[320px] rounded-full bg-teal-400/10 blur-[120px] z-0"
      />

      <MissionRail
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div
        className={`relative z-10 transition-all duration-300 pb-24 sm:pb-10 ${
          collapsed ? 'sm:pl-24' : 'sm:pl-24 lg:pl-60'
        }`}
      >
        {/* Top Floating Command Bar */}
        <header className="sticky top-3 z-20 px-4 pt-3">
          <div className="max-w-6xl mx-auto glass-card rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xl">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs sm:text-sm text-slate-300 hover:text-white transition min-h-[38px]"
              >
                <Command className="w-3.5 h-3.5 text-teal-300" />
                <span>Quick Jump</span>
                <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-white/10 text-[11px]">
                  Ctrl+K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  switchRole(user?.role === 'rider' ? 'dispatcher' : 'rider')
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 min-h-[38px]"
                title="Switch demo role"
              >
                <UserCheck className="w-3.5 h-3.5 text-violet-300" />
                <span className="capitalize">{user?.role || 'rider'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/app/history')}
                aria-label="Alerts and history"
                className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white min-h-[38px] min-w-[38px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              <Link
                to="/login"
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-teal-200 min-h-[38px] flex items-center"
              >
                {user?.isGuest ? 'Guest' : user?.name?.split(' ')[0]}
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
          <Outlet />

          <footer className="pt-6 pb-4 border-t border-white/10 text-center text-xs text-slate-400">
            Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
            Amazon.
          </footer>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
