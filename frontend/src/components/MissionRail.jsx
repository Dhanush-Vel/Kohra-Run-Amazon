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
import KohraLogo from './KohraLogo'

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
      {/* Desktop & Tablet Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden sm:flex fixed left-3 top-3 bottom-3 z-30 flex-col justify-between glass-card py-4 transition-all duration-300 ${
          collapsed ? 'w-16 px-2' : 'w-16 lg:w-56 px-2 lg:px-3'
        }`}
      >
        <div className="space-y-4 overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between px-1">
            <NavLink to="/" className="flex items-center text-left min-h-[40px]" title="Kohra Run Home">
              <span className="lg:hidden">
                <KohraLogo compact size="sm" />
              </span>
              <span className="hidden lg:inline-flex">
                <KohraLogo compact={collapsed} size="sm" />
              </span>
            </NavLink>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand navigation rail' : 'Collapse navigation rail'}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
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
                  `w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-semibold transition relative min-h-[42px] ${
                    isActive
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2.5 w-2 h-2 rounded-full bg-[var(--accent)] hidden lg:inline-block"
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

        <div className="pt-2 border-t border-[var(--border)] px-1">
          <NavLink
            to="/app/api"
            title="API Docs"
            className={({ isActive }) =>
              `w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
                isActive
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
              }`
            }
          >
            <span className="font-mono font-bold mx-auto lg:mx-0">API</span>
            {!collapsed && <span className="hidden lg:inline">OpenAPI Docs</span>}
          </NavLink>
        </div>
      </aside>

      {/* Mobile Floating Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-3 left-3 right-3 z-30 kr-topbar rounded-full px-2 py-1.5 flex items-center justify-around"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
      >
        <NavLink
          to="/app"
          end
          aria-label="Dashboard"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-[var(--muted)]'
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
              isActive ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <Users className="w-5 h-5" />
        </NavLink>

        <button
          type="button"
          onClick={() => navigate('/app/planner')}
          aria-label="Open Planner"
          className="aurora-btn -mt-5 min-w-[52px] min-h-[52px] rounded-full flex items-center justify-center shadow-lg border-2 border-[var(--bg)] font-bold"
        >
          <Zap className="w-5 h-5" />
        </button>

        <NavLink
          to="/app/time-machine"
          aria-label="Time Machine"
          className={({ isActive }) =>
            `min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full ${
              isActive ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-[var(--muted)]'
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
              isActive ? 'bg-[var(--primary)] text-[var(--on-primary)]' : 'text-[var(--muted)]'
            }`
          }
        >
          <MessageSquare className="w-5 h-5" />
        </NavLink>
      </nav>
    </>
  )
}
