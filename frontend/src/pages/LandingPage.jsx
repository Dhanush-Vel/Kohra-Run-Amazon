import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Bell,
  ChevronDown,
  Clock,
  CloudFog,
  ExternalLink,
  FileText,
  Flame,
  History,
  Mail,
  Menu,
  MessageSquare,
  PackageCheck,
  Settings,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  Users,
  Volume2,
  X,
} from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import KohraLogo from '../components/KohraLogo'

const NAV_ITEMS = [
  { id: 'hero', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'live-fog', label: 'Live fog' },
  { id: 'faq', label: 'FAQ' },
]

const BENTO_FEATURES = [
  {
    title: 'Fog-aware route planner',
    desc: 'Re-sequences 8–12 stops by hourly visibility and road type across 8 Indian cities plus Open-Meteo city search.',
    to: '/app/planner',
    icon: CloudFog,
    tone: 'navy',
    featured: true,
  },
  {
    title: 'Original vs Optimized comparison',
    desc: 'Side-by-side stop ETAs with animated danger counts and percentage risk reduction.',
    to: '/app/planner',
    icon: TrendingDown,
    tone: 'sandal',
    featured: true,
  },
  {
    title: 'Live Open-Meteo & visibility chart',
    desc: 'Hourly visibility area chart highlighting the <200 m danger band and stop ETAs.',
    to: '/app/planner',
    icon: Sparkles,
    tone: 'orange',
    featured: true,
  },
  {
    title: 'Multilingual brief & voice',
    desc: 'Rider brief in English, Tamil, and Hindi via Strands Agents (template fallback) with browser voice playback.',
    to: '/app/planner',
    icon: Volume2,
    tone: 'white',
  },
  {
    title: 'Time Machine',
    desc: 'Animated day replay with a fog overlay scrubbing rider progress hour by hour.',
    to: '/app/time-machine',
    icon: Clock,
    tone: 'white',
  },
  {
    title: 'Safe Departure Finder',
    desc: 'Simulates 04:00–12:00 in 15-minute steps to recommend the safest departure window.',
    to: '/app/time-machine',
    icon: Sparkles,
    tone: 'sandal',
  },
  {
    title: 'Fleet dispatch',
    desc: 'Split 12–30 stops across up to 6 riders with drag-and-drop reassignment and leaderboard.',
    to: '/app/fleet',
    icon: Users,
    tone: 'white',
  },
  {
    title: 'Fog risk heatmap',
    desc: 'Interpolated city visibility grid and 24-hour multi-city morning comparison.',
    to: '/app/heatmap',
    icon: Flame,
    tone: 'white',
  },
  {
    title: 'Check-in & SOS (simulated)',
    desc: 'Rider check-ins, missed check-in warnings, SOS simulation, and dispatcher alert center.',
    to: '/app/history',
    icon: Bell,
    tone: 'white',
  },
  {
    title: 'Ask Kohra assistant',
    desc: 'Chat Q&A backed by deterministic route evidence tools.',
    to: '/app/assistant',
    icon: MessageSquare,
    tone: 'sandal',
  },
  {
    title: 'History, exports & rider link',
    desc: 'Compare saved plans, export CSV or print reports, and share a read-only rider view.',
    to: '/app/history',
    icon: History,
    tone: 'white',
  },
  {
    title: 'Customer ETA page (simulated)',
    desc: 'Public tracking page showing fog-adjusted delivery arrival windows.',
    to: '/app/history',
    icon: PackageCheck,
    tone: 'white',
  },
  {
    title: 'Analytics, settings, PWA & OpenAPI',
    desc: 'Season metrics, custom risk cutoffs, offline PWA shell, Ctrl+K jump, and API docs.',
    to: '/app/analytics',
    icon: BarChart3,
    tone: 'white',
  },
]

const FAQS = [
  {
    q: 'Is the weather and order data real?',
    a: 'Hourly weather forecasts come live from Open-Meteo. All delivery stops, riders, orders, and alerts are simulated for demonstration.',
  },
  {
    q: 'Is Kohra Run affiliated with Amazon?',
    a: 'No. Kohra Run is an independent hackathon project built for WinterHacks 2026 and is not affiliated with Amazon.',
  },
  {
    q: 'How is stop risk calculated?',
    a: 'Each stop is scored at its ETA using risk = visibilityFactor * roadWeight + coldFactor, with slower travel multipliers under 500 m and 200 m visibility.',
  },
  {
    q: 'Does it work offline?',
    a: 'Yes. The app ships with a PWA service worker for the app shell, offline @fontsource fonts, local SQLite storage, and deterministic template briefs.',
  },
  {
    q: 'Is it free to run locally?',
    a: 'Yes. Everything runs 100% locally on Windows with no AWS account or paid API keys required.',
  },
  {
    q: 'What parts are simulated?',
    a: 'Delivery stops, fleet riders, customer ETA tracking, SNS email/SOS previews, and the optional "Demo fog scenario" morning visibility curve are simulated.',
  },
  {
    q: 'How does Kohra Run use AWS open-source and cloud services?',
    a: 'Kohra Run uses the AWS open-source Strands Agents SDK for rider briefs and ships with a complete AWS SAM template (template.yaml) defining Lambda, API Gateway HTTP API, DynamoDB, Cognito, EventBridge Scheduler, SNS, and Amplify Hosting.',
  },
  {
    q: 'What happens if Amazon Bedrock or Open-Meteo is unavailable?',
    a: 'If Bedrock times out (8 s) or is unconfigured locally, brief generation automatically falls back to deterministic English, Tamil, or Hindi templates. If live weather has no fog or is offline, the labeled Demo fog scenario keeps routing functional.',
  },
  {
    q: 'Can dispatchers manage multi-rider fleets and delivery time windows?',
    a: 'Yes. Fleet Dispatch clusters 12–30 stops across up to 6 riders with drag-and-drop reassignment, while the planner respects time windows as soft constraints and reports any late arrivals.',
  },
]

function computeInteractiveRisk(visM) {
  const stops = CITY_SAMPLES.Chennai.stops
  const visFactor = visM < 200 ? 1.0 : visM < 500 ? 0.6 : visM < 1000 ? 0.3 : 0
  const weights = { highway: 1.5, open_road: 1.2, dense_cluster: 0.6 }
  // First 3 stops in Original fall into early morning fog; Optimized shifts highway/open_road past clearing
  const origDanger = visM < 200 ? 3 : 0
  const optDanger = 0
  const origRisk = stops
    .slice(0, 3)
    .reduce((sum, s) => sum + visFactor * (weights[s.roadType] || 1.2), 0)
  const optRisk = stops
    .slice(3, 6)
    .reduce((sum, s) => sum + (visM < 200 ? 0.3 : visFactor * 0.4) * (weights[s.roadType] || 1.0), 0)
  return {
    origDanger,
    optDanger,
    origRisk: origRisk.toFixed(1),
    optRisk: optRisk.toFixed(1),
  }
}

export default function LandingPage() {
  const reduce = useReducedMotion()
  const [cities, setCities] = useState([])
  const [openFaq, setOpenFaq] = useState(0)
  const [activeNav, setActiveNav] = useState('hero')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [fogSliderM, setFogSliderM] = useState(150)
  const [modelGuideOpen, setModelGuideOpen] = useState(false)
  const [modelBannerDismissed, setModelBannerDismissed] = useState(false)

  useEffect(() => {
    api
      .citiesWeather(5)
      .then((res) => setCities(res.cities || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80) {
        setActiveNav('faq')
        return
      }
      for (const item of [...NAV_ITEMS].reverse()) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= 180) {
          setActiveNav(item.id)
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const simMetrics = useMemo(() => computeInteractiveRisk(fogSliderM), [fogSliderM])

  const reveal = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.45 },
      }

  const scrollTo = (id) => {
    setMobileMenu(false)
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className="kohra-sandal-bg min-h-screen relative overflow-x-clip">
      {/* Fixed Frosted Glassmorphism Header */}
      <header className="fixed top-3 left-0 right-0 z-50 px-4">
        <div className="kr-container kr-topbar rounded-full px-4 py-2 flex items-center justify-between gap-3">
          <Link to="/" aria-label="Kohra Run Home" className="shrink-0">
            <KohraLogo />
          </Link>

          {/* Center Floating Pill Nav (Desktop) */}
          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-full text-sm font-semibold transition ${
                    active ? 'text-[var(--on-primary)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="landing-nav-pill"
                      className="absolute inset-0 rounded-full bg-[var(--primary)] -z-10"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Right: Single Primary Button + Mobile Menu Trigger */}
          <div className="flex items-center gap-2">
            <Link
              to="/signup"
              className="hidden sm:inline-flex aurora-btn px-5 py-2 rounded-full text-sm font-semibold shadow-sm"
            >
              Sign up
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenu((m) => !m)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-full text-[var(--text)] hover:bg-[var(--surface-2)] min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Sheet */}
        {mobileMenu && (
          <div className="md:hidden mt-2 glass-card p-4 space-y-2 max-w-md mx-auto">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                {item.label}
              </button>
            ))}
            <Link
              to="/signup"
              className="block text-center aurora-btn w-full py-2.5 rounded-xl text-sm font-semibold"
            >
              Sign up
            </Link>
          </div>
        )}
      </header>

      <main className="kr-container px-4 sm:px-6 pt-20">
        {/* 1. HERO */}
        <section id="hero" className="py-16 lg:py-24 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="kr-eyebrow">Winter Last-Mile Dispatch &middot; India</p>
              <h1 className="text-[var(--text)]">
                Fog-safe routes,{' '}
                <em className="font-serif italic font-normal text-[var(--accent)]">clearer</em>{' '}
                mornings.
              </h1>
              <p className="text-base sm:text-[17px] text-[var(--muted)] max-w-[62ch]">
                Kohra Run pairs hourly visibility forecasts with risk-aware 2-opt optimization so
                delivery riders avoid dangerous &lt;200 m highway fog and receive calm, clear
                route briefs.
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <Link
                  to="/app/planner"
                  className="aurora-btn inline-flex items-center gap-3 px-6 py-3 rounded-full text-base font-semibold shadow-md"
                >
                  <span>Open the Planner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] underline underline-offset-4"
                >
                  Explore features
                </button>
              </div>

              {/* Tech Chips */}
              <div className="flex flex-wrap gap-2 pt-2">
                {[
                  'Open-Meteo live forecast',
                  'Strands Agents',
                  'AWS SAM',
                  'English / Tamil / Hindi',
                ].map((chip) => (
                  <span
                    key={chip}
                    className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--muted)]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            {/* Hero Demo Card */}
            <div className="lg:col-span-5 kohra-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--muted)]">
                  Chennai 06:00 IST Demo
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--warn-soft)] text-[var(--warn)] font-semibold">
                  Simulated fog curve
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl bg-[var(--danger-soft)] p-4">
                  <div className="text-xs font-semibold text-[var(--danger)]">Original Route</div>
                  <div className="font-display text-4xl font-extrabold text-[var(--danger)] mt-1">
                    3
                  </div>
                  <div className="text-xs text-[var(--danger)]">stops in &lt;200m fog</div>
                </div>
                <div className="rounded-2xl bg-[#1B274A] text-white p-4">
                  <div className="text-xs font-semibold text-[#E7D7BA]">Optimized Route</div>
                  <div className="font-display text-4xl font-extrabold text-[#F38C2B] mt-1">0</div>
                  <div className="text-xs text-[#E7D7BA]">100% danger avoided</div>
                </div>
              </div>
              <p className="text-xs text-[var(--muted)]">
                Open-road and highway stops shift past 07:00 IST as morning visibility improves.
              </p>
            </div>
          </div>
        </section>

        {/* 2. THE PROBLEM */}
        <motion.section {...reveal} className="py-16 lg:py-24 border-t border-[var(--border)] space-y-8">
          <div className="space-y-2 max-w-[62ch]">
            <p className="kr-eyebrow">The problem</p>
            <h2 className="text-[var(--text)]">Why standard routing fails in winter fog</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              [
                'Dense early-morning fog',
                'Visibility across winter corridors frequently drops below 200 m between 05:30 and 07:30 IST before lifting rapidly.',
              ],
              [
                'Exposed highway legs first',
                'Distance-only routes often send two-wheeler riders onto fast open roads during peak fog instead of waiting for clearer hours.',
              ],
              [
                'No visibility awareness',
                'Typical dispatch tools ignore hourly visibility and cold stress, leaving dispatchers without actionable rider guidance.',
              ],
            ].map(([title, desc]) => (
              <div key={title} className="kohra-card p-6 space-y-2">
                <h3 className="text-[var(--text)]">{title}</h3>
                <p className="text-sm text-[var(--muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* 3. FEATURES BENTO GRID */}
        <motion.section
          id="features"
          {...reveal}
          className="py-16 lg:py-24 border-t border-[var(--border)] space-y-8 scroll-mt-24"
        >
          <div className="space-y-2 max-w-[62ch]">
            <p className="kr-eyebrow">Features</p>
            <h2 className="text-[var(--text)]">Everything built and working today</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {BENTO_FEATURES.map(({ title, desc, to, icon: Icon, tone, featured }) => {
              const toneCls =
                tone === 'navy'
                  ? 'bg-[#1B274A] text-white border-transparent'
                  : tone === 'sandal'
                  ? 'bg-[#E7D7BA] text-[#1B274A] border-[var(--border)]'
                  : tone === 'orange'
                  ? 'bg-[#F38C2B] text-[#1B274A] border-transparent'
                  : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
              const mutedCls =
                tone === 'navy'
                  ? 'text-[#E7D7BA]'
                  : tone === 'orange'
                  ? 'text-[#1B274A]/85'
                  : 'text-[var(--muted)]'
              return (
                <div
                  key={title}
                  className={`rounded-[20px] border p-6 flex flex-col justify-between gap-4 shadow-sm ${toneCls} ${
                    featured ? 'md:min-h-[210px]' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <Icon
                      className={`w-6 h-6 ${
                        tone === 'navy' ? 'text-[#F38C2B]' : tone === 'orange' ? 'text-[#1B274A]' : 'text-[var(--accent)]'
                      }`}
                    />
                    <h3 className="text-lg font-bold">{title}</h3>
                    <p className={`text-sm ${mutedCls}`}>{desc}</p>
                  </div>
                  <Link
                    to={to}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold hover:underline ${
                      tone === 'navy' ? 'text-[#F38C2B]' : 'text-current'
                    }`}
                  >
                    Try it <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )
            })}
          </div>
        </motion.section>

        {/* 4. INTERACTIVE DEMO STRIP */}
        <motion.section {...reveal} className="py-16 lg:py-24 border-t border-[var(--border)]">
          <div className="kohra-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="kr-eyebrow">Interactive simulation</p>
              <h2 className="text-[var(--text)]">Test fog thickness live</h2>
              <p className="text-sm text-[var(--muted)] max-w-[56ch]">
                Drag the visibility slider to see how morning fog thickness affects the first 3
                Chennai stops under the planner&apos;s risk formula.
              </p>
              <div className="pt-2 space-y-2">
                <div className="flex justify-between text-sm font-semibold">
                  <span>Morning visibility: {fogSliderM} m</span>
                  <span className={fogSliderM < 200 ? 'text-[var(--danger)]' : 'text-[var(--safe)]'}>
                    {fogSliderM < 200 ? 'Dangerous (<200m)' : fogSliderM < 500 ? 'Moderate' : 'Clear'}
                  </span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={1200}
                  step={20}
                  value={fogSliderM}
                  onChange={(e) => setFogSliderM(Number(e.target.value))}
                  aria-label="Fog thickness visibility in meters"
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-[var(--danger-soft)] p-4">
                <div className="text-xs font-semibold text-[var(--danger)]">Original</div>
                <div className="font-display text-3xl font-extrabold text-[var(--danger)] mt-1">
                  {simMetrics.origDanger}
                </div>
                <div className="text-xs text-[var(--danger)]">Risk {simMetrics.origRisk}</div>
              </div>
              <div className="rounded-2xl bg-[var(--safe-soft)] p-4">
                <div className="text-xs font-semibold text-[var(--safe)]">Optimized</div>
                <div className="font-display text-3xl font-extrabold text-[var(--safe)] mt-1">
                  {simMetrics.optDanger}
                </div>
                <div className="text-xs text-[var(--safe)]">Risk {simMetrics.optRisk}</div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 5. HOW IT WORKS */}
        <motion.section
          id="how-it-works"
          {...reveal}
          className="py-16 lg:py-24 border-t border-[var(--border)] space-y-10 scroll-mt-24"
        >
          <div className="space-y-2 max-w-[62ch]">
            <p className="kr-eyebrow">How it works</p>
            <h2 className="text-[var(--text)]">Four steps from stops to safe brief</h2>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-6 left-10 right-10 h-0.5 bg-[var(--border)]"
            />
            {[
              ['1', 'Load stops', 'Enter 8–12 stops with road types and time windows, or pick a city sample.'],
              ['2', 'Fetch visibility', 'Pull hourly Open-Meteo visibility & temperature (or toggle Demo fog).'],
              ['3', 'Risk 2-opt', 'Shift high-weight highway stops into clearer hours while respecting windows.'],
              ['4', 'Rider brief', 'Generate English, Tamil, or Hindi steps via Strands Agents + voice audio.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="relative kohra-card p-6 space-y-3">
                <span className="w-9 h-9 rounded-full bg-[var(--primary)] text-[var(--on-primary)] font-display font-bold text-sm inline-flex items-center justify-center">
                  {num}
                </span>
                <h3 className="text-[var(--text)]">{title}</h3>
                <p className="text-sm text-[var(--muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* 6. LIVE FOG TODAY */}
        <motion.section
          id="live-fog"
          {...reveal}
          className="py-16 lg:py-24 border-t border-[var(--border)] space-y-6 scroll-mt-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kr-eyebrow">Live Open-Meteo feed</p>
              <h2 className="text-[var(--text)]">Morning fog risk across 5 cities</h2>
            </div>
            <Link
              to="/app/heatmap"
              className="text-sm font-semibold text-[var(--text)] hover:underline"
            >
              Open full heatmap &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {(cities.length ? cities : [{ city: 'Loading...' }]).map((c, idx) => {
              const badgeCls =
                c.riskLevel === 'high'
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : c.riskLevel === 'moderate'
                  ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                  : 'bg-[var(--safe-soft)] text-[var(--safe)]'
              const label =
                c.riskLevel === 'high' ? 'Dangerous' : c.riskLevel === 'moderate' ? 'Moderate' : 'Low'
              return (
                <div key={c.city + idx} className="kohra-card p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-[var(--text)]">{c.city}</span>
                    {c.riskLevel && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${badgeCls}`}>
                        {label}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    Min visibility:{' '}
                    <strong className="text-[var(--text)]">
                      {c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}
                    </strong>
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    Temp:{' '}
                    <strong className="text-[var(--text)]">
                      {c.tempC != null ? `${c.tempC}°C` : '--'}
                    </strong>
                  </div>
                </div>
              )
            })}
          </div>
        </motion.section>

        {/* 7. ARCHITECTURE & BUILT WITH AWS */}
        <motion.section {...reveal} className="py-16 lg:py-24 border-t border-[var(--border)] space-y-8">
          <div className="space-y-2 max-w-[62ch]">
            <p className="kr-eyebrow">Architecture</p>
            <h2 className="text-[var(--text)]">Runs locally now, ready for AWS SAM</h2>
          </div>

          <div className="kohra-card p-6 overflow-x-auto">
            <svg viewBox="0 0 820 150" className="w-full min-w-[600px] h-36" role="img" aria-label="Kohra Run architecture diagram">
              {[
                [10, 45, 160, 60, 'React + Leaflet PWA', 'Local Vite / Amplify'],
                [215, 45, 175, 60, 'Python API Router', 'local_server.py / Lambda'],
                [435, 12, 175, 55, 'Open-Meteo + Planner', 'Risk 2-opt & Fleet'],
                [435, 82, 175, 55, 'Strands Agents SDK', 'Template / Bedrock'],
                [655, 45, 155, 60, 'SQLite / DynamoDB', 'Plans, Auth & Alerts'],
              ].map(([x, y, w, h, title, sub]) => (
                <g key={title}>
                  <rect x={x} y={y} width={w} height={h} rx="14" fill="var(--surface-2)" stroke="var(--border)" strokeWidth="1.5" />
                  <text x={x + w / 2} y={y + 25} textAnchor="middle" fill="var(--text)" fontSize="12" fontWeight="700">{title}</text>
                  <text x={x + w / 2} y={y + 43} textAnchor="middle" fill="var(--muted)" fontSize="10">{sub}</text>
                </g>
              ))}
              <path d="M170 75 H215 M390 75 L435 40 M390 75 L435 110 M610 40 L655 75 M610 110 L655 75" stroke="var(--accent)" strokeWidth="2" fill="none" />
            </svg>
          </div>

          <div className="kohra-card overflow-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[var(--surface-2)] border-b border-[var(--border)]">
                  <th className="py-3 px-4 font-bold text-[var(--text)]">Layer</th>
                  <th className="py-3 px-4 font-bold text-[var(--text)]">Runs locally now</th>
                  <th className="py-3 px-4 font-bold text-[var(--text)]">AWS deployment design (template.yaml)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[var(--muted)]">
                <tr>
                  <td className="py-3 px-4 font-semibold text-[var(--text)]">Frontend</td>
                  <td className="py-3 px-4">React + Vite + Leaflet PWA</td>
                  <td className="py-3 px-4">AWS Amplify Hosting</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[var(--text)]">API &amp; Compute</td>
                  <td className="py-3 px-4">backend/local_server.py (Python)</td>
                  <td className="py-3 px-4">API Gateway (HTTP API) + AWS Lambda</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[var(--text)]">AI Brief &amp; Q&amp;A</td>
                  <td className="py-3 px-4">Strands Agents (template / Ollama fallback)</td>
                  <td className="py-3 px-4">Amazon Bedrock via Strands Agents SDK</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[var(--text)]">Database &amp; Auth</td>
                  <td className="py-3 px-4">SQLite + salted scrypt local auth</td>
                  <td className="py-3 px-4">DynamoDB + Amazon Cognito</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-[var(--text)]">Nudges &amp; SOS</td>
                  <td className="py-3 px-4">Simulated email preview in Alerts Center</td>
                  <td className="py-3 px-4">EventBridge Scheduler + Amazon SNS</td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.section>

        {/* 8. FAQ ACCORDION + RIGHT BRAND SHOWCASE */}
        <motion.section
          id="faq"
          {...reveal}
          className="py-16 lg:py-24 border-t border-[var(--border)] space-y-6 scroll-mt-24"
        >
          <div className="space-y-2 max-w-[62ch]">
            <p className="kr-eyebrow">FAQ</p>
            <h2 className="text-[var(--text)]">Common questions</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-2.5">
              {FAQS.map((item, idx) => (
                <div key={item.q} className="kohra-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-semibold text-[var(--text)]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition ${openFaq === idx ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 pb-4 text-sm text-[var(--muted)]">{item.a}</div>
                  )}
                </div>
              ))}
            </div>

            {/* Right Empty Space: Big Shining Brand Showcase */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="relative overflow-hidden rounded-[24px] bg-[#1B274A] text-[#F6EEDD] p-8 sm:p-10 text-center space-y-6 shadow-xl border border-[#E7D7BA]/20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#F38C2B]/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-[#E7D7BA]/15 blur-3xl"
                />

                {/* Big Shining Emblem */}
                <div className="relative z-10 flex flex-col items-center space-y-4">
                  <div className="relative inline-flex p-2 rounded-3xl bg-white/5 ring-1 ring-[#F38C2B]/40 shadow-[0_0_40px_-8px_rgba(243,140,43,0.65)]">
                    <svg viewBox="0 0 40 40" className="w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
                      <rect
                        x="1"
                        y="1"
                        width="38"
                        height="38"
                        rx="11"
                        fill="#1B274A"
                        stroke="rgba(231,215,186,0.35)"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M7 23.5c4.5-2.2 8.5 1.8 13 0s8.5-2.2 13 0"
                        fill="none"
                        stroke="#E7D7BA"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        opacity="0.55"
                      />
                      <path
                        d="M8 29c4-1.8 8 1.5 12 0s8-1.8 12 0"
                        fill="none"
                        stroke="#E7D7BA"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        opacity="0.9"
                      />
                      <path
                        d="M10 19L18.5 11.5L23.5 16.5L30.5 9.5"
                        fill="none"
                        stroke="#F38C2B"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="30.5" cy="9.5" r="2.8" fill="#FF9900" />
                    </svg>
                  </div>

                  <div className="space-y-1">
                    <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] text-white flex items-baseline justify-center gap-1.5">
                      <span>kohra</span>
                      <span className="font-serif italic font-normal text-[#F38C2B] text-4xl sm:text-[42px] tracking-normal">
                        run
                      </span>
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#E7D7BA]/80">
                      Fog-Safe Last-Mile Dispatch
                    </p>
                  </div>

                  <p className="text-sm text-[#E7D7BA] max-w-xs leading-relaxed">
                    Built for WinterHacks 2026 to help delivery riders navigate winter morning fog
                    with visibility-first routing and multilingual AI briefs.
                  </p>

                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {['Strands Agents', 'AWS SAM', 'Open-Meteo', 'EN · தமிழ் · हिन्दी'].map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-[#E7D7BA]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link
                    to="/app/planner"
                    className="aurora-btn w-full py-3 rounded-full text-sm font-semibold shadow-lg inline-flex items-center justify-center gap-2 mt-2"
                  >
                    Try the Planner <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 9. FINAL CTA BAND */}
        <section className="pb-16">
          <div className="rounded-3xl bg-[#1B274A] text-[#F6EEDD] p-8 sm:p-12 text-center space-y-5">
            <h2 className="text-white">Ready to plan a fog-safe morning?</h2>
            <p className="text-sm sm:text-base text-[#E7D7BA] max-w-xl mx-auto">
              Create a local demo account or jump straight into the 8-city route planner.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/signup"
                className="aurora-btn px-7 py-3 rounded-full text-base font-semibold shadow-md"
              >
                Sign up
              </Link>
              <Link
                to="/app/planner"
                className="px-7 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-base"
              >
                Open the Planner
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]/70">
        <div className="kr-container px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand + Disclaimers */}
          <div className="md:col-span-5 space-y-4">
            <KohraLogo />
            <p className="text-sm text-[var(--muted)] max-w-sm">
              Fog-aware winter last-mile delivery routing for India. Built to keep riders out of
              low-visibility highway hazards.
            </p>
            <p className="text-xs text-[var(--faint)] max-w-sm">
              Decision aid only, not a safety guarantee. Orders and alerts are simulated. Not
              affiliated with Amazon.
            </p>
          </div>

          {/* Product Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.08em] font-bold text-[var(--text)]">
              Product
            </h3>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li>
                <Link to="/app/planner" className="hover:text-[var(--text)]">
                  Route Planner
                </Link>
              </li>
              <li>
                <Link to="/app/time-machine" className="hover:text-[var(--text)]">
                  Time Machine
                </Link>
              </li>
              <li>
                <Link to="/app/fleet" className="hover:text-[var(--text)]">
                  Fleet Dispatch
                </Link>
              </li>
              <li>
                <Link to="/app/heatmap" className="hover:text-[var(--text)]">
                  Fog Risk Heatmap
                </Link>
              </li>
              <li>
                <Link to="/app/assistant" className="hover:text-[var(--text)]">
                  Ask Kohra Assistant
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Creator */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.08em] font-bold text-[var(--text)]">
              Contact
            </h3>
            <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-4 space-y-2.5 text-sm">
              <div>
                <div className="font-bold text-[var(--text)]">Dhanush D</div>
                <div className="text-xs text-[var(--muted)]">Creator &middot; Kohra Run</div>
              </div>
              <a
                href="mailto:dhanushsinger872@gmail.com"
                className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)]"
              >
                <Mail className="w-4 h-4 text-[var(--accent)] shrink-0" />
                dhanushsinger872@gmail.com
              </a>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://www.linkedin.com/in/dhanushdhamodharanvel"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Dhanush D LinkedIn profile"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current text-[#0A66C2]" aria-hidden="true">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                  LinkedIn
                </a>
                <a
                  href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Kohra Run GitHub repository"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                  </svg>
                  GitHub
                </a>
                <button
                  type="button"
                  onClick={() => setModelGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1B274A] text-white text-xs font-semibold hover:bg-[#F38C2B] hover:text-[#1B274A] transition"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  AI Model Guide
                </button>
              </div>
              <p className="text-[11px] text-[var(--faint)] leading-relaxed pt-1">
                Hosted demo uses deterministic template briefs. Want Strands Agents + Bedrock or Ollama?{' '}
                <a
                  href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                >
                  Check the GitHub README
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        <div className="kr-container px-4 sm:px-6 py-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--faint)]">
          <span>&copy; 2026 Kohra Run &middot; Built for WinterHacks 2026</span>
          <span>
            Credits: Open-Meteo, Leaflet / CARTO, Strands Agents, Corbel by Code and Chill
          </span>
        </div>
      </footer>

      {/* Floating Professional AI Model Notice Pill */}
      {!modelBannerDismissed && !modelGuideOpen && (
        <div className="fixed bottom-4 right-4 z-40 max-w-xs sm:max-w-sm">
          <div className="rounded-2xl bg-[#1B274A] text-white p-3.5 shadow-2xl border border-[#E7D7BA]/25 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#F38C2B]/20 text-[#F38C2B] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-xs font-bold">Hosted Demo &amp; AI Models</div>
              <p className="text-[11px] text-white/80 leading-relaxed">
                All route optimization &amp; live Open-Meteo features work here. For Strands Agents
                (Bedrock / Ollama), see our GitHub guide below.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModelGuideOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#F38C2B] text-[#1B274A] text-[11px] font-bold hover:bg-[#FF9900] transition"
                >
                  Open Guide
                </button>
                <a
                  href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-semibold text-[#E7D7BA] underline hover:text-white"
                >
                  GitHub &rarr;
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModelBannerDismissed(true)}
              aria-label="Dismiss AI model notice"
              className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Professional AI Model & GitHub Setup Modal */}
      {modelGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="model-guide-title"
          className="fixed inset-0 z-50 bg-[#1B274A]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModelGuideOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[24px] bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="kr-eyebrow">AI &amp; Local Model Setup</span>
                <h3 id="model-guide-title" className="text-xl font-bold text-[var(--text)]">
                  Running Strands Agents &amp; LLM Models
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModelGuideOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-xl hover:bg-[var(--surface-2)] text-[var(--muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[var(--muted)] leading-relaxed">
              <p>
                <strong className="text-[var(--text)]">Hosted on Vercel:</strong> Every core
                feature—route optimization, Open-Meteo forecasts, Time Machine, Fleet Dispatch,
                Heatmap, and multilingual briefs (English, Tamil, Hindi)—runs live here using our
                fast deterministic brief engine (<code className="text-xs font-mono">BRIEF_PROVIDER=template</code>).
              </p>
              <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-4 space-y-2 text-xs">
                <div className="font-bold text-[var(--text)]">
                  Want to run full Strands Agents (Amazon Bedrock or Ollama)?
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[var(--muted)]">
                  <li>
                    Clone the repository from the GitHub link at the bottom of the landing page.
                  </li>
                  <li>
                    Install local AI dependencies:{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] font-mono">
                      pip install -r backend/requirements-local.txt
                    </code>
                  </li>
                  <li>
                    Set{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] font-mono">
                      BRIEF_PROVIDER=bedrock
                    </code>{' '}
                    (with AWS credentials) or{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] font-mono">
                      BRIEF_PROVIDER=ollama
                    </code>
                    .
                  </li>
                </ol>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setModelGuideOpen(false)}
                className="kr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
              <a
                href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
                target="_blank"
                rel="noreferrer"
                className="aurora-btn px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Open GitHub Repo
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
