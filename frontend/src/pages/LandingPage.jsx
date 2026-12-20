import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CloudFog,
  Clock,
  Users,
  Flame,
  MessageSquare,
  ShieldCheck,
  ChevronDown,
  ExternalLink,
  Moon,
  Sun,
} from 'lucide-react'
import { api } from '../api/client'
import { useTheme } from '../context/ThemeContext'
import KohraLogo from '../components/KohraLogo'

const FEATURES = [
  {
    title: 'Fog-Aware Route Planner',
    desc: 'Re-sequences highway & open-road stops out of <200 m fog hours.',
    to: '/app/planner',
    icon: CloudFog,
  },
  {
    title: 'Route Time Machine',
    desc: 'Scrub hour-by-hour as the rider moves and fog lifts across the city.',
    to: '/app/time-machine',
    icon: Clock,
  },
  {
    title: 'Multi-Rider Fleet Dispatch',
    desc: 'Balance 12–30 stops across up to 6 riders with lowest fog exposure.',
    to: '/app/fleet',
    icon: Users,
  },
  {
    title: 'Fog Risk Heatmap',
    desc: 'City-wide visibility grid and 24-hour multi-city comparison.',
    to: '/app/heatmap',
    icon: Flame,
  },
  {
    title: 'Ask Kohra Assistant',
    desc: 'Strands-powered Q&A with deterministic evidence lookup.',
    to: '/app/assistant',
    icon: MessageSquare,
  },
  {
    title: 'Rider Safety & Check-In',
    desc: 'Winter gear advisor, cold-stress meter, and simulated SOS alerts.',
    to: '/app/planner',
    icon: ShieldCheck,
  },
]

const FAQS = [
  {
    q: 'Does Kohra Run require an AWS account to run locally?',
    a: 'No. Everything runs 100% locally on Windows using local_server.py, SQLite, Open-Meteo, and Strands template/Ollama fallbacks. A full SAM template.yaml is included for AWS deployment.',
  },
  {
    q: 'Are the delivery orders and safety alerts real?',
    a: 'No. All orders, riders, and SOS/SNS alerts are simulated for demonstration. Kohra Run is a decision aid only, not a safety guarantee, and is not affiliated with Amazon.',
  },
  {
    q: 'How does the 3 -> 0 fog reduction work?',
    a: 'The planner scores each stop at its ETA (visibilityFactor * roadWeight + coldFactor) and shifts highway/open-road stops into clearer hours while scheduling dense clusters or later windows first.',
  },
]

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme()
  const [cities, setCities] = useState([])
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    api
      .citiesWeather(5)
      .then((res) => setCities(res.cities || []))
      .catch(() => {})
  }, [])

  return (
    <div className="kohra-sandal-bg min-h-screen relative overflow-x-hidden">
      {/* Top Bar: Logo left, Floating Pill Nav center, Status & Theme right */}
      <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" aria-label="Kohra Run Home">
          <KohraLogo />
        </Link>

        <nav
          aria-label="Landing navigation"
          className="flex items-center gap-1 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-1 shadow-sm"
        >
          <Link
            to="/"
            className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)]"
          >
            Home
          </Link>
          <Link
            to="/app/planner"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
          >
            Planner
          </Link>
          <Link
            to="/app/time-machine"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)] hidden sm:inline-block"
          >
            Time Machine
          </Link>
          <Link
            to="/app/fleet"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)] hidden sm:inline-block"
          >
            Fleet
          </Link>
        </nav>

        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-semibold text-[var(--text)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
            OPEN-METEO &middot; LOCAL
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="p-2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-sm"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[var(--muted)]">
              WINTER LAST-MILE DISPATCH / INDIA
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-[var(--text)] leading-[0.98] tracking-tight">
              fog-safe routes,
              <br />
              clearer mornings.
            </h1>
            <p className="font-serif italic text-xl sm:text-2xl text-[var(--muted)] max-w-lg leading-snug">
              We re-sequence winter deliveries around hourly visibility forecasts so riders stay off
              fog-bound highways.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                to="/app/planner"
                className="group inline-flex items-center gap-3 text-xs uppercase tracking-[0.16em] font-bold text-[var(--text)]"
              >
                <span className="w-8 h-[1.5px] bg-[var(--muted)] group-hover:w-12 transition-all" />
                <span>Open the Planner</span>
                <span className="w-10 h-10 rounded-full bg-[var(--accent)] group-hover:bg-[var(--accent-hot)] text-[var(--on-accent)] flex items-center justify-center shadow-md group-hover:scale-105 transition">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>

              <Link
                to="/login"
                className="text-xs uppercase tracking-[0.14em] font-semibold text-[var(--muted)] underline underline-offset-4 hover:text-[var(--text)]"
              >
                Continue as guest
              </Link>
            </div>
          </div>

          {/* Live Mini-Demo Hero Card */}
          <div className="lg:col-span-5 kohra-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[var(--muted)]">
                Illustrative Chennai 06:00 Demo
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--warn-soft)] text-[var(--warn)] font-semibold">
                Simulated fog curve
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-[var(--danger-soft)] border border-[var(--border)] p-4">
                <div className="text-xs font-semibold text-[var(--danger)]">Original Route</div>
                <div className="font-display text-4xl font-extrabold text-[var(--danger)] mt-1">3</div>
                <div className="text-xs text-[var(--danger)]">stops in &lt;200m fog</div>
              </div>
              <div className="rounded-2xl bg-[#1B274A] text-white p-4">
                <div className="text-xs font-semibold text-[#E7D7BA]">Optimized Route</div>
                <div className="font-display text-4xl font-extrabold text-[#F38C2B] mt-1">0</div>
                <div className="text-xs text-[#E7D7BA]">100% danger avoided</div>
              </div>
            </div>
            <p className="text-xs text-[var(--muted)]">
              High-weight open-road &amp; highway stops shift past 07:00 IST as morning visibility
              lifts.
            </p>
          </div>
        </motion.section>

        {/* Today's Fog Risk (Live Open-Meteo 5 Cities) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[var(--text)]">
              Today&apos;s Morning Fog Risk (Live Open-Meteo)
            </h2>
            <span className="text-xs uppercase tracking-wider font-semibold text-[var(--muted)]">
              5 Indian cities
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(cities.length ? cities : [{ city: 'Loading...' }]).map((c, idx) => (
              <div key={c.city + idx} className="kohra-card p-4 space-y-1.5">
                <div className="font-display font-bold text-[var(--text)]">{c.city}</div>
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
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text)]">How It Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['01. Load Stops', 'Enter 8–12 stops with road types and delivery windows.'],
              ['02. Fetch Visibility', 'Pull hourly Open-Meteo visibility & temp (or Demo fog).'],
              ['03. Risk 2-Opt', 'Re-sequence stops to keep highways out of <200 m fog.'],
              ['04. Rider Brief', 'Generate EN/TA/HI brief via Strands Agents + voice readout.'],
            ].map(([title, desc]) => (
              <div key={title} className="kohra-card p-5 space-y-1.5">
                <h3 className="font-display font-bold text-[var(--text)]">{title}</h3>
                <p className="text-sm text-[var(--muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text)]">Product Suite</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ title, desc, to, icon: Icon }) => (
              <Link
                key={title}
                to={to}
                className="kohra-card p-5 hover:border-[var(--accent)] transition group space-y-2"
              >
                <Icon className="w-6 h-6 text-[var(--accent)] group-hover:scale-110 transition" />
                <h3 className="font-display font-bold text-[var(--text)]">{title}</h3>
                <p className="text-sm text-[var(--muted)]">{desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Built with AWS */}
        <section className="rounded-3xl bg-[#1B274A] text-[#F6EEDD] p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-xl font-bold">
            Built with AWS Open Source &amp; AWS Architecture
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#E7D7BA]">
            <div>
              <strong className="text-[#F38C2B]">Runs Locally Now:</strong> Strands Agents SDK
              (template / Ollama), local_server.py, SQLite persistence, Open-Meteo, React + Leaflet.
            </div>
            <div>
              <strong className="text-[#F38C2B]">Deploys to AWS (`template.yaml`):</strong> AWS SAM,
              Lambda, API Gateway HTTP API, DynamoDB, Bedrock, EventBridge Scheduler, SNS, Amplify,
              Cognito.
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-[var(--text)]">FAQ</h2>
          <div className="space-y-2">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="kohra-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-[var(--text)]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-[var(--muted)]">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="kohra-card p-8 text-center space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
            Ready to test a fog-aware route?
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/app/planner"
              className="aurora-btn px-6 py-3 rounded-full font-bold text-sm"
            >
              Open the Planner
            </Link>
            <Link
              to="/login"
              className="kr-btn-secondary px-6 py-3 rounded-full font-semibold text-sm"
            >
              Continue as guest
            </Link>
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
        <span>
          Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
          Amazon.
        </span>
        <a
          href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--text)] hover:text-[var(--accent)]"
        >
          <ExternalLink className="w-4 h-4" /> GitHub
        </a>
      </footer>
    </div>
  )
}
