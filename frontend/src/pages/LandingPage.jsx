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
} from 'lucide-react'
import { api } from '../api/client'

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
  const [cities, setCities] = useState([])
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    api
      .citiesWeather(5)
      .then((res) => setCities(res.cities || []))
      .catch(() => {})
  }, [])

  return (
    <div data-palette="kohra" className="kohra-sandal-bg min-h-screen relative overflow-x-hidden">
      {/* Reference-style Top Header: Micro-label left, Pill Nav center, Status Chip right */}
      <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--kr-muted)] leading-tight">
          <div>KOHRA RUN &middot; 01</div>
          <div>WINTERHACKS &middot; 2026</div>
        </div>

        <nav
          aria-label="Landing navigation"
          className="flex items-center gap-1 rounded-full bg-[var(--kr-surface)] border border-[var(--kr-border)] px-2 py-1 shadow-sm"
        >
          <Link
            to="/"
            className="px-3 py-1 rounded-full text-xs font-semibold bg-[#1B274A] text-[#F6EEDD]"
          >
            Home
          </Link>
          <Link
            to="/app/planner"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[#1B274A] hover:bg-[#E7D7BA]/60"
          >
            Planner
          </Link>
          <Link
            to="/app/time-machine"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[#1B274A] hover:bg-[#E7D7BA]/60 hidden sm:inline-block"
          >
            Time Machine
          </Link>
          <Link
            to="/app/fleet"
            className="px-3 py-1 rounded-full text-xs font-semibold text-[#1B274A] hover:bg-[#E7D7BA]/60 hidden sm:inline-block"
          >
            Fleet
          </Link>
        </nav>

        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1B274A]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7D7BA]/80 border border-[#1B274A]/15 px-3 py-1">
            <span className="w-2 h-2 rounded-full bg-[#F38C2B]" />
            OPEN-METEO &middot; LOCAL
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
        {/* Hero Section (Reference Mood: Heavy Navy Display + Italic Serif + Orange Circle Arrow) */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
        >
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[var(--kr-muted)]">
              WINTER LAST-MILE DISPATCH / INDIA
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-[#1B274A] leading-[0.98] tracking-tight">
              fog-safe routes,
              <br />
              clearer mornings.
            </h1>
            <p className="font-serif italic text-xl sm:text-2xl text-[#4A5576] max-w-lg leading-snug">
              We re-sequence winter deliveries around hourly visibility forecasts so riders stay off
              fog-bound highways.
            </p>

            {/* Orange Circular Arrow CTA + Guest Link */}
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                to="/app/planner"
                className="group inline-flex items-center gap-3 text-xs uppercase tracking-[0.16em] font-bold text-[#1B274A]"
              >
                <span className="w-8 h-[1.5px] bg-[#1B274A]/40 group-hover:w-12 transition-all" />
                <span>Open the Planner</span>
                <span className="w-10 h-10 rounded-full bg-[#F38C2B] text-[#1B274A] flex items-center justify-center shadow-md group-hover:scale-105 transition">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>

              <Link
                to="/login"
                className="text-xs uppercase tracking-[0.14em] font-semibold text-[#4A5576] underline underline-offset-4 hover:text-[#1B274A]"
              >
                Continue as guest
              </Link>
            </div>
          </div>

          {/* Live Mini-Demo Hero Card */}
          <div className="lg:col-span-5 kohra-card rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#4A5576]">
                Illustrative Chennai 06:00 Demo
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E7D7BA] text-[#1B274A] font-semibold">
                Simulated fog curve
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-[#E7D7BA]/50 border border-[#1B274A]/10 p-4">
                <div className="text-xs font-semibold text-[#4A5576]">Original Route</div>
                <div className="font-display text-4xl font-extrabold text-[#1B274A] mt-1">3</div>
                <div className="text-xs text-[#4A5576]">stops in &lt;200m fog</div>
              </div>
              <div className="rounded-2xl bg-[#1B274A] text-[#F6EEDD] p-4">
                <div className="text-xs font-semibold text-[#E7D7BA]">Optimized Route</div>
                <div className="font-display text-4xl font-extrabold text-[#F38C2B] mt-1">0</div>
                <div className="text-xs text-[#E7D7BA]/90">100% danger avoided</div>
              </div>
            </div>
            <p className="text-xs text-[#4A5576]">
              High-weight open-road &amp; highway stops shift past 07:00 IST as morning visibility
              lifts.
            </p>
          </div>
        </motion.section>

        {/* Today's Fog Risk (Live Open-Meteo 5 Cities) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#1B274A]">
              Today&apos;s Morning Fog Risk (Live Open-Meteo)
            </h2>
            <span className="text-xs uppercase tracking-wider font-semibold text-[#4A5576]">
              5 Indian cities
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(cities.length ? cities : [{ city: 'Loading...' }]).map((c, idx) => (
              <div key={c.city + idx} className="kohra-card rounded-2xl p-4 space-y-1.5">
                <div className="font-display font-bold text-[#1B274A]">{c.city}</div>
                <div className="text-xs text-[#4A5576]">
                  Min visibility:{' '}
                  <strong className="text-[#1B274A]">
                    {c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}
                  </strong>
                </div>
                <div className="text-xs text-[#4A5576]">
                  Temp: <strong className="text-[#1B274A]">{c.tempC != null ? `${c.tempC}°C` : '--'}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#1B274A]">How It Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['01. Load Stops', 'Enter 8–12 stops with road types and delivery windows.'],
              ['02. Fetch Visibility', 'Pull hourly Open-Meteo visibility & temp (or Demo fog).'],
              ['03. Risk 2-Opt', 'Re-sequence stops to keep highways out of <200 m fog.'],
              ['04. Rider Brief', 'Generate EN/TA/HI brief via Strands Agents + voice readout.'],
            ].map(([title, desc]) => (
              <div key={title} className="kohra-card rounded-2xl p-5 space-y-1.5">
                <h3 className="font-display font-bold text-[#1B274A]">{title}</h3>
                <p className="text-sm text-[#4A5576]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#1B274A]">Product Suite</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ title, desc, to, icon: Icon }) => (
              <Link
                key={title}
                to={to}
                className="kohra-card rounded-2xl p-5 hover:border-[#F38C2B] transition group space-y-2"
              >
                <Icon className="w-6 h-6 text-[#F38C2B] group-hover:scale-110 transition" />
                <h3 className="font-display font-bold text-[#1B274A]">{title}</h3>
                <p className="text-sm text-[#4A5576]">{desc}</p>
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
          <h2 className="font-display text-2xl font-bold text-[#1B274A]">FAQ</h2>
          <div className="space-y-2">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="kohra-card rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-[#1B274A]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-[#4A5576]">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="kohra-card rounded-3xl p-8 text-center space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B274A]">
            Ready to test a fog-aware route?
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/app/planner"
              className="px-6 py-3 rounded-full bg-[#F38C2B] text-[#1B274A] font-bold text-sm"
            >
              Open the Planner
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-full bg-[#1B274A] text-[#F6EEDD] font-semibold text-sm"
            >
              Continue as guest
            </Link>
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-6 border-t border-[#1B274A]/15 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A5576]">
        <span>
          Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
          Amazon.
        </span>
        <a
          href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#1B274A] hover:text-[#F38C2B]"
        >
          <ExternalLink className="w-4 h-4" /> GitHub
        </a>
      </footer>
    </div>
  )
}
