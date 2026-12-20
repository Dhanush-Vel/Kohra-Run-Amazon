import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  MapPin,
  Users,
  Flame,
  Clock,
  History,
  BarChart3,
  MessageSquare,
  Settings,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
} from 'lucide-react'

const RAIL_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/planner', label: 'Planner', icon: MapPin },
  { to: '/app/fleet', label: 'Fleet', icon: Users },
  { to: '/app/heatmap', label: 'Heatmap', icon: Flame },
  { to: '/app/time-machine', label: 'Time Machine', icon: Clock },
  { to: '/app/history', label: 'History', icon: History },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/assistant', label: 'Assistant', icon: MessageSquare },
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/app/about', label: 'About', icon: Info },
]

export default function MissionRail({ collapsed, onToggleCollapse }) {
  const navigate = useNavigate()

  return (
    <>
      {/* Desktop (>=1024px) & Tablet (640-1023px) Left Mission Rail */}
      <aside
        aria-label="Primary navigation"
        className={`hidden sm:flex fixed left-3 top-3 bottom-3 z-30 flex-col justify-between glass-card rounded-2xl py-4 transition-all duration-300 ${
          collapsed ? 'w-16 px-2' : 'w-16 lg:w-52 px-2 lg:px-3'
        }`}
      >
        <div className="space-y-3 overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between px-1">
            <NavLink
              to="/"
              className="flex items-center gap-2.5 text-left min-h-[40px]"
              title="Kohra Run Home"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-300 to-violet-400 flex items-center justify-center text-slate-950 font-extrabold text-sm shrink-0 shadow-lg shadow-teal-500/20">
                KR
              </span>
              {!collapsed && (
                <span className="hidden lg:block font-display font-bold text-white tracking-tight">
                  Kohra Run
                </span>
              )}
            </NavLink>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand navigation rail' : 'Collapse navigation rail'}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="space-y-1">
            {RAIL_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={label}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition relative min-h-[42px] ${
                    isActive
                      ? 'bg-white/10 text-teal-200 shadow-inner'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-teal-300 to-violet-400"
                      />
                    )}
                    <Icon className="w-5 h-5 shrink-0 mx-auto lg:mx-0" />
                    {!collapsed && <span className="hidden lg:inline truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-2 border-t border-white/10 px-1">
          <NavLink
            to="/app/api"
            title="API Docs"
            className={({ isActive }) =>
              `w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium min-h-[40px] ${
                isActive ? 'text-teal-200 bg-white/10' : 'text-slate-400 hover:text-white'
              }`
            }
          >
            <span className="font-mono font-bold mx-auto lg:mx-0">API</span>
            {!collapsed && <span className="hidden lg:inline">OpenAPI Docs</span>}
          </NavLink>
        </div>
      </aside>

      {/* Mobile (<640px) Floating Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-3 left-3 right-3 z-30 glass-card rounded-full px-2 py-1.5 flex items-center justify-around shadow-2xl"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
      >
        <NavLink
          to="/app"
          end
          aria-label="Dashboard"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5" />
        </NavLink>

        <NavLink
          to="/app/fleet"
          aria-label="Fleet"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`
          }
        >
          <Users className="w-5 h-5" />
        </NavLink>

        {/* Raised center Planner/Optimize button */}
        <button
          type="button"
          onClick={() => navigate('/app/planner')}
          aria-label="Open Planner"
          className="aurora-btn -mt-5 min-w-[52px] min-h-[52px] rounded-full flex items-center justify-center shadow-lg shadow-teal-500/30 border-2 border-slate-950 font-bold"
        >
          <Zap className="w-5 h-5" />
        </button>

        <NavLink
          to="/app/time-machine"
          aria-label="Time Machine"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`
          }
        >
          <Clock className="w-5 h-5" />
        </NavLink>

        <NavLink
          to="/app/assistant"
          aria-label="Assistant"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'text-teal-300 bg-white/10' : 'text-slate-400'
            }`
          }
        >
          <MessageSquare className="w-5 h-5" />
        </NavLink>
      </nav>
    </>
  )
}
