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
  Sparkles,
} from 'lucide-react'
import { api } from '../api/client'
import SnowParticles from '../components/SnowParticles'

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
  const [heroCount, setHeroCount] = useState(3)

  useEffect(() => {
    api
      .citiesWeather(5)
      .then((res) => setCities(res.cities || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroCount((c) => (c === 3 ? 0 : 3))
    }, 2400)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="aurora-bg min-h-screen text-slate-100 relative overflow-x-hidden">
      <SnowParticles />

      {/* Top Nav */}
      <header className="relative z-10 max-w-6xl mx-auto px-4 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-300 to-violet-400 flex items-center justify-center text-slate-950 font-extrabold">
            KR
          </span>
          <span className="font-display text-lg font-bold text-white">Kohra Run</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-slate-200 min-h-[42px] flex items-center"
          >
            Continue as guest
          </Link>
          <Link
            to="/app/planner"
            className="aurora-btn px-4 py-2 rounded-xl text-sm font-bold min-h-[42px] flex items-center gap-1.5"
          >
            Open the Planner <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-16">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-400/10 border border-teal-300/30 text-xs font-semibold text-teal-200">
              <Sparkles className="w-3.5 h-3.5" /> WinterHacks 2026 &middot; Strands Agents + AWS SAM
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white leading-tight">
              Fog-Safe Winter Last-Mile{' '}
              <span className="aurora-gradient-text">Delivery Routing</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-xl">
              Kohra Run pairs hourly visibility forecasts with risk-aware 2-opt optimization so
              riders avoid dangerous &lt;200 m highway fog and receive clear briefs in English,
              Tamil, or Hindi.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/app/planner"
                className="aurora-btn px-6 py-3 rounded-xl font-display font-bold text-base flex items-center gap-2 shadow-lg shadow-teal-500/20"
              >
                Open the Planner <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/app"
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-semibold text-base text-white"
              >
                Continue as guest
              </Link>
            </div>
          </div>

          {/* Live Mini-Demo Hero Card */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-6 border border-teal-300/25 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
                Illustrative Chennai 06:00 Demo
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                Simulated fog curve
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 p-4">
                <div className="text-xs text-rose-200">Original Route</div>
                <div className="font-display text-4xl font-extrabold text-rose-400 mt-1">3</div>
                <div className="text-xs text-rose-200/80">stops in &lt;200m fog</div>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4">
                <div className="text-xs text-emerald-200">Optimized Route</div>
                <div className="font-display text-4xl font-extrabold text-emerald-400 mt-1">
                  {heroCount === 0 ? '0' : '0'}
                </div>
                <div className="text-xs text-emerald-200/80">100% danger avoided</div>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              High-weight open-road &amp; highway stops shift past 07:00 IST as visibility lifts.
            </p>
          </div>
        </motion.section>

        {/* Today's Fog Risk (Live Open-Meteo 5 Cities) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">
              Today&apos;s Morning Fog Risk (Live Open-Meteo)
            </h2>
            <span className="text-xs text-slate-400">5 Indian cities</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(cities.length ? cities : [{ city: 'Loading...' }]).map((c, idx) => (
              <div key={c.city + idx} className="glass-card rounded-xl p-4 space-y-1.5">
                <div className="font-semibold text-white">{c.city}</div>
                <div className="text-xs text-slate-400">
                  Min visibility:{' '}
                  <strong className="text-teal-200">
                    {c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}
                  </strong>
                </div>
                <div className="text-xs text-slate-400">
                  Temp: <strong className="text-slate-200">{c.tempC != null ? `${c.tempC}°C` : '--'}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works (4 steps) */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">How It Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['1. Load Stops', 'Enter 8–12 stops with road types and delivery windows.'],
              ['2. Fetch Visibility', 'Pull hourly Open-Meteo visibility & temp (or Demo fog).'],
              ['3. Risk 2-Opt', 'Re-sequence stops to keep highways out of <200 m fog.'],
              ['4. Rider Brief', 'Generate EN/TA/HI brief via Strands Agents + voice readout.'],
            ].map(([title, desc]) => (
              <div key={title} className="glass-card rounded-2xl p-4 space-y-1.5">
                <h3 className="font-display font-bold text-teal-200">{title}</h3>
                <p className="text-sm text-slate-300">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Product Suite</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ title, desc, to, icon: Icon }) => (
              <Link
                key={title}
                to={to}
                className="glass-card rounded-2xl p-5 hover:border-teal-300/40 transition group space-y-2"
              >
                <Icon className="w-6 h-6 text-teal-300 group-hover:scale-110 transition" />
                <h3 className="font-display font-bold text-white">{title}</h3>
                <p className="text-sm text-slate-300">{desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Built with AWS */}
        <section className="glass-card rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            Built with AWS Open Source &amp; AWS Architecture
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-300">
            <div>
              <strong className="text-teal-300">Runs Locally Now:</strong> Strands Agents SDK
              (template / Ollama), local_server.py, SQLite persistence, Open-Meteo, React + Leaflet.
            </div>
            <div>
              <strong className="text-violet-300">Deploys to AWS (`template.yaml`):</strong> AWS
              SAM, Lambda, API Gateway HTTP API, DynamoDB, Bedrock, EventBridge Scheduler, SNS,
              Amplify, Cognito.
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-white">FAQ</h2>
          <div className="space-y-2">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="glass-card rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between font-semibold text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 text-sm text-slate-300">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="glass-card rounded-2xl p-8 text-center space-y-4 border-teal-300/30">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Ready to test a fog-aware route?
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/app/planner" className="aurora-btn px-6 py-3 rounded-xl font-bold">
              Open the Planner
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-semibold text-white"
            >
              Continue as guest
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 max-w-6xl mx-auto px-4 py-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <span>
          Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
          Amazon.
        </span>
        <a
          href="https://github.com/Dhanush-Vel/Kohra-Run-Amazon"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-teal-300 hover:text-teal-200"
        >
          <ExternalLink className="w-4 h-4" /> GitHub
        </a>
      </footer>
    </div>
  )
}
