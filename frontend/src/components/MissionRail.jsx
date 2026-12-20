import React from 'react'
import {
  MapPin,
  GitCompareArrows,
  Map as MapIcon,
  CloudFog,
  FileText,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'plan', label: 'Plan', icon: MapPin },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows },
  { id: 'map', label: 'Map', icon: MapIcon },
  { id: 'forecast', label: 'Forecast', icon: CloudFog },
  { id: 'brief', label: 'Rider Brief', icon: FileText },
]

export default function MissionRail({
  activeSection,
  scrollProgress,
  collapsed,
  onToggleCollapse,
  onOpenAbout,
  onOptimize,
  loading,
}) {
  const scrollTo = (id) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* Desktop (>=1024px) & Tablet (640-1023px) Left Mission Rail */}
      <aside
        aria-label="Primary navigation"
        className={`hidden sm:flex fixed left-3 top-3 bottom-3 z-30 flex-col justify-between glass-card rounded-2xl py-4 transition-all duration-300 ${
          collapsed ? 'w-16 px-2' : 'w-16 lg:w-52 px-2 lg:px-3'
        }`}
      >
        {/* Animated scroll progress track */}
        <div
          aria-hidden="true"
          className="absolute right-0 top-6 bottom-6 w-[2px] bg-white/5 rounded-full overflow-hidden"
        >
          <div
            className="w-full bg-gradient-to-b from-teal-300 to-violet-400 transition-all duration-150"
            style={{ height: `${Math.max(8, scrollProgress * 100)}%` }}
          />
        </div>

        <div className="space-y-4">
          {/* Brand + collapse toggle */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => scrollTo('plan')}
              className="flex items-center gap-2.5 text-left min-h-[40px]"
              title="Kohra Run"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-300 to-violet-400 flex items-center justify-center text-slate-950 font-extrabold text-sm shrink-0 shadow-lg shadow-teal-500/20">
                KR
              </span>
              {!collapsed && (
                <span className="hidden lg:block font-display font-bold text-white tracking-tight">
                  Kohra Run
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand navigation rail' : 'Collapse navigation rail'}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollTo(id)}
                  title={label}
                  aria-current={active ? 'location' : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium transition relative min-h-[44px] ${
                    active
                      ? 'bg-white/10 text-teal-200 shadow-inner'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-teal-300 to-violet-400"
                    />
                  )}
                  <Icon className="w-5 h-5 shrink-0 mx-auto lg:mx-0" />
                  {!collapsed && <span className="hidden lg:inline truncate">{label}</span>}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom About item */}
        <button
          type="button"
          onClick={onOpenAbout}
          title="About Kohra Run"
          className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-white/5 min-h-[44px]"
        >
          <Info className="w-5 h-5 shrink-0 mx-auto lg:mx-0" />
          {!collapsed && <span className="hidden lg:inline">About</span>}
        </button>
      </aside>

      {/* Mobile (<640px) Floating Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-3 left-3 right-3 z-30 glass-card rounded-full px-2 py-1.5 flex items-center justify-around shadow-2xl"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
      >
        {NAV_ITEMS.slice(0, 2).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollTo(id)}
            aria-label={label}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              activeSection === id ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
          </button>
        ))}

        {/* Raised center Optimize button */}
        <button
          type="button"
          onClick={onOptimize}
          disabled={loading}
          aria-label="Optimize route"
          className="aurora-btn -mt-5 min-w-[52px] min-h-[52px] rounded-full flex items-center justify-center shadow-lg shadow-teal-500/30 border-2 border-slate-950 font-bold"
        >
          <Zap className={`w-5 h-5 ${loading ? 'animate-pulse' : ''}`} />
        </button>

        {NAV_ITEMS.slice(2, 4).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollTo(id)}
            aria-label={label}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              activeSection === id ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5" />
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenAbout}
          aria-label="About"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-400"
        >
          <Info className="w-5 h-5" />
        </button>
      </nav>
    </>
  )
}
