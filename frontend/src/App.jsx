import React, { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Clock,
  CloudFog,
  Globe,
  MapPin,
  Search,
  Sparkles,
  ThermometerSnowflake,
  TrendingDown,
  Zap,
} from 'lucide-react'
import { CITY_SAMPLES } from './data/samples'
import SnowParticles from './components/SnowParticles'
import MissionRail from './components/MissionRail'
import RouteMap from './components/RouteMap'
import VisibilityChart from './components/VisibilityChart'
import AboutModal from './components/AboutModal'

const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')

const ROAD_LABELS = {
  highway: 'Highway',
  open_road: 'Open Road',
  dense_cluster: 'Dense Cluster',
}

function useAnimatedNumber(target, duration = 550) {
  const [val, setVal] = useState(target)
  useEffect(() => {
    if (typeof target !== 'number') return
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setVal(target)
      return
    }
    let start = null
    const from = 0
    let rafId = null
    const step = (ts) => {
      if (!start) start = ts
      const p = Math.min(1, (ts - start) / duration)
      setVal(Math.round(from + (target - from) * p))
      if (p < 1) rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => rafId && cancelAnimationFrame(rafId)
  }, [target, duration])
  return val
}

export default function App() {
  const [city, setCity] = useState('Chennai')
  const [language, setLanguage] = useState('en')
  const [simulateFog, setSimulateFog] = useState(true)
  const [depot, setDepot] = useState(CITY_SAMPLES.Chennai.depot)
  const [startTime, setStartTime] = useState(CITY_SAMPLES.Chennai.startTime)
  const [stops, setStops] = useState(CITY_SAMPLES.Chennai.stops)
  const [stopQuery, setStopQuery] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [mapMode, setMapMode] = useState('both')

  const [nudgeLoading, setNudgeLoading] = useState(false)
  const [nudgePreview, setNudgePreview] = useState(null)

  const [railCollapsed, setRailCollapsed] = useState(false)
  const [activeSection, setActiveSection] = useState('plan')
  const [scrollProgress, setScrollProgress] = useState(0)
  const [aboutOpen, setAboutOpen] = useState(false)

  const searchInputRef = useRef(null)

  const origDangerAnim = useAnimatedNumber(result?.original?.stopsInDanger ?? 0)
  const optDangerAnim = useAnimatedNumber(result?.optimized?.stopsInDanger ?? 0)

  const loadSample = (targetCity) => {
    const sample = CITY_SAMPLES[targetCity] || CITY_SAMPLES.Chennai
    setCity(sample.city)
    setDepot(sample.depot)
    setStartTime(sample.startTime)
    setStops(sample.stops.map((s) => ({ ...s })))
    setResult(null)
    setError('')
    setNudgePreview(null)
  }

  const updateStop = (index, field, value) => {
    setStops((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, [field]: value } : s)),
    )
  }

  const handleOptimize = async (overrideLang) => {
    const langToUse = typeof overrideLang === 'string' ? overrideLang : language
    setLoading(true)
    setError('')
    setNudgePreview(null)

    try {
      const resp = await fetch(`${API_URL}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city,
          startTime,
          language: langToUse,
          depot,
          stops,
          simulateFog,
        }),
      })
      const data = await resp.json()
      if (!resp.ok) {
        throw new Error(data.error || `Request failed (${resp.status})`)
      }
      setResult(data)
    } catch (err) {
      setError(
        err.message ||
          'Unable to reach Kohra Run API. Ensure backend local_server.py is running on port 3000.',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleLanguageSwitch = (newLang) => {
    setLanguage(newLang)
    if (result) {
      handleOptimize(newLang)
    }
  }

  const handleSendNudge = async () => {
    if (!result?.planId) return
    setNudgeLoading(true)
    try {
      const resp = await fetch(`${API_URL}/plan/${result.planId}/nudge`, {
        method: 'POST',
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.error || 'Failed to trigger nudge')
      setNudgePreview(data)
    } catch (err) {
      setNudgePreview({
        simulated: true,
        reason: err.message,
        preview: {
          subject: `Kohra Run Fog Alert — ${city}`,
          body: `Fallback preview: ${result.original.stopsInDanger} -> ${result.optimized.stopsInDanger} stops in fog.`,
          channel: 'Local preview',
        },
      })
    } finally {
      setNudgeLoading(false)
    }
  }

  // Keyboard shortcuts: "/" focuses stop search, "O" optimizes, "Escape" closes About
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase()
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select'
      if (e.key === 'Escape' && aboutOpen) {
        setAboutOpen(false)
        return
      }
      if (isTyping) return
      if (e.key === '/') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key.toLowerCase() === 'o') {
        e.preventDefault()
        handleOptimize()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Scroll-spy + rail progress
  useEffect(() => {
    const sectionIds = ['plan', 'compare', 'map', 'forecast', 'brief']
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0)

      let current = 'plan'
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (el) {
          const rect = el.getBoundingClientRect()
          if (rect.top <= 180) current = id
        }
      }
      setActiveSection(current)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [result])

  const filteredStops = stops
    .map((s, idx) => ({ ...s, _idx: idx }))
    .filter((s) => s.name.toLowerCase().includes(stopQuery.toLowerCase()))

  const origDanger = result?.original?.stopsInDanger ?? 0
  const optDanger = result?.optimized?.stopsInDanger ?? 0
  const reductionPct =
    origDanger > 0 ? Math.round(((origDanger - optDanger) / origDanger) * 100) : 0

  return (
    <div className="aurora-bg min-h-screen text-slate-100 relative overflow-x-hidden">
      <SnowParticles />

      {/* Subtle ambient fog mist */}
      <div
        aria-hidden="true"
        className="fog-mist pointer-events-none fixed -top-24 left-1/4 w-[620px] h-[320px] rounded-full bg-teal-400/10 blur-[120px] z-0"
      />

      <MissionRail
        activeSection={activeSection}
        scrollProgress={scrollProgress}
        collapsed={railCollapsed}
        onToggleCollapse={() => setRailCollapsed((c) => !c)}
        onOpenAbout={() => setAboutOpen(true)}
        onOptimize={() => handleOptimize()}
        loading={loading}
      />

      {/* Main Content Shell */}
      <div
        className={`relative z-10 transition-all duration-300 pb-24 sm:pb-10 ${
          railCollapsed ? 'sm:pl-24' : 'sm:pl-24 lg:pl-60'
        }`}
      >
        {/* Floating Command-Style Quick Bar */}
        <header className="sticky top-3 z-20 px-4 pt-3">
          <div className="max-w-5xl mx-auto glass-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/10 rounded-xl px-2.5 py-1.5">
                <MapPin className="w-4 h-4 text-teal-300 shrink-0" />
                <select
                  aria-label="Select city"
                  value={city}
                  onChange={(e) => loadSample(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-white focus:outline-none cursor-pointer"
                >
                  <option value="Chennai" className="bg-slate-900">Chennai</option>
                  <option value="Delhi" className="bg-slate-900">Delhi</option>
                  <option value="Lucknow" className="bg-slate-900">Lucknow</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/10 rounded-xl px-2.5 py-1.5 text-sm">
                <Clock className="w-4 h-4 text-violet-300 shrink-0" />
                <input
                  type="time"
                  aria-label="Route start time"
                  value={startTime.slice(11, 16)}
                  onChange={(e) =>
                    setStartTime(`${startTime.slice(0, 11)}${e.target.value}:00+05:30`)
                  }
                  className="bg-transparent text-white font-medium focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setSimulateFog((f) => !f)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition ${
                  simulateFog
                    ? 'bg-amber-400/15 border-amber-300/40 text-amber-200'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:text-white'
                }`}
                title="Overlay realistic winter-morning fog curve (<200m at 06:00)"
              >
                <CloudFog className="w-4 h-4" />
                {simulateFog ? 'Demo fog scenario (Simulated)' : 'Live Open-Meteo'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-900/80 border border-white/10 rounded-xl p-0.5">
                <Globe className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
                <button
                  type="button"
                  onClick={() => handleLanguageSwitch('en')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    language === 'en' ? 'bg-teal-300 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageSwitch('ta')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    language === 'ta' ? 'bg-teal-300 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  தமிழ்
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleOptimize()}
                disabled={loading}
                className="hidden sm:inline-flex items-center gap-1.5 aurora-btn px-4 py-1.5 rounded-xl text-sm font-bold shadow-lg shadow-teal-500/20 disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                {loading ? 'Optimizing...' : 'Optimize'}
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-8">
          {/* SECTION 1: PLAN */}
          <section id="plan" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
                  Winter Last-Mile Dispatch
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                  <span className="aurora-gradient-text">Kohra Run</span> Route Planner
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadSample(city)}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold text-teal-200 transition"
                >
                  Load {city} sample
                </button>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
              {/* Search + Shortcut hint */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={stopQuery}
                    onChange={(e) => setStopQuery(e.target.value)}
                    placeholder='Filter stops... (press "/" to focus)'
                    aria-label="Filter stops"
                    className="w-full bg-slate-950/70 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                <span className="text-xs text-slate-400 hidden md:inline">
                  Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">/</kbd> search &middot;{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">O</kbd> optimize
                </span>
              </div>

              {/* Stop Editor List */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredStops.map((stop) => (
                  <div
                    key={stop.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-950/60 border border-white/5 hover:border-white/15 rounded-xl p-2.5 transition"
                  >
                    <div className="sm:col-span-5 flex items-center gap-2.5">
                      <span className="text-xs font-bold text-teal-300 w-6 text-center shrink-0">
                        #{stop._idx + 1}
                      </span>
                      <input
                        type="text"
                        value={stop.name}
                        onChange={(e) => updateStop(stop._idx, 'name', e.target.value)}
                        aria-label={`Stop ${stop._idx + 1} name`}
                        className="w-full bg-slate-900/90 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={stop.roadType}
                        onChange={(e) => updateStop(stop._idx, 'roadType', e.target.value)}
                        aria-label={`Stop ${stop._idx + 1} road type`}
                        className="w-full bg-slate-900/90 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-slate-100"
                      >
                        <option value="dense_cluster">Dense Cluster</option>
                        <option value="open_road">Open Road</option>
                        <option value="highway">Highway</option>
                      </select>
                    </div>
                    <div className="sm:col-span-4 flex items-center gap-1.5 text-sm">
                      <input
                        type="time"
                        value={stop.windowStart}
                        onChange={(e) => updateStop(stop._idx, 'windowStart', e.target.value)}
                        aria-label={`Stop ${stop._idx + 1} window start`}
                        className="w-full bg-slate-900/90 border border-white/10 rounded-lg px-2 py-1.5 text-slate-100"
                      />
                      <span className="text-slate-500">-</span>
                      <input
                        type="time"
                        value={stop.windowEnd}
                        onChange={(e) => updateStop(stop._idx, 'windowEnd', e.target.value)}
                        aria-label={`Stop ${stop._idx + 1} window end`}
                        className="w-full bg-slate-900/90 border border-white/10 rounded-lg px-2 py-1.5 text-slate-100"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs sm:text-sm text-slate-400">
                  {stops.length} stops &middot; Departure {startTime.slice(11, 16)} IST
                </span>
                <button
                  type="button"
                  onClick={() => handleOptimize()}
                  disabled={loading}
                  className="w-full sm:w-auto aurora-btn px-6 py-3 rounded-xl font-display font-bold text-sm sm:text-base shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {loading ? 'Optimizing Fog Exposure...' : 'Optimize Route'}
                </button>
              </div>
            </div>
          </section>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="glass-card border-rose-400/40 bg-rose-950/50 rounded-2xl p-4 text-sm text-rose-100"
            >
              <strong>Could not compute plan:</strong> {error}
            </div>
          )}

          {/* Skeleton Loader */}
          {loading && (
            <div className="space-y-4 animate-pulse" aria-busy="true">
              <div className="h-32 glass-card rounded-2xl" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-56 glass-card rounded-2xl" />
                <div className="h-56 glass-card rounded-2xl" />
              </div>
            </div>
          )}

          {/* RESULTS SECTIONS */}
          {result && !loading && (
            <>
              {/* SECTION 2: HERO COMPARE */}
              <section id="compare" className="scroll-mt-24 space-y-4">
                <div className="glass-card rounded-2xl p-5 sm:p-6 border border-teal-300/25 shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
                          Fog Exposure Impact &middot; {result.city}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-slate-200">
                          {result.weatherSource === 'simulated'
                            ? 'Simulated winter fog'
                            : 'Live Open-Meteo'}
                        </span>
                      </div>
                      <div className="font-display text-2xl sm:text-4xl font-extrabold text-white flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span>
                          Original:{' '}
                          <span className="text-rose-400">{origDangerAnim} in danger</span>
                        </span>
                        <span className="text-slate-500">&rarr;</span>
                        <span>
                          Optimized:{' '}
                          <span className="text-emerald-400">{optDangerAnim}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {origDanger > 0 && (
                        <div className="px-3.5 py-2 rounded-xl bg-emerald-400/15 border border-emerald-400/30 flex items-center gap-2">
                          <TrendingDown className="w-5 h-5 text-emerald-300" />
                          <div>
                            <div className="font-display text-lg font-extrabold text-emerald-300 leading-none">
                              {reductionPct}%
                            </div>
                            <div className="text-[11px] text-emerald-200/80">fog risk drop</div>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSendNudge}
                        disabled={nudgeLoading}
                        className="px-4 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 font-semibold text-sm flex items-center gap-2 transition min-h-[44px]"
                      >
                        <Bell className="w-4 h-4" />
                        {nudgeLoading ? 'Preparing...' : 'Send dispatcher alert'}
                      </button>
                    </div>
                  </div>

                  {nudgePreview && (
                    <div className="mt-4 rounded-xl bg-slate-950/80 border border-amber-300/30 p-3.5 text-xs sm:text-sm space-y-1">
                      <div className="flex items-center justify-between text-amber-200 font-semibold">
                        <span>{nudgePreview.preview?.channel || 'Alert Preview'}</span>
                        <span className="text-[11px] text-slate-400">{nudgePreview.reason}</span>
                      </div>
                      <div className="text-white font-medium">{nudgePreview.preview?.subject}</div>
                      <p className="text-slate-300 whitespace-pre-line">{nudgePreview.preview?.body}</p>
                    </div>
                  )}
                </div>

                {/* Side-by-side Route Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-card rounded-2xl p-4 border-rose-400/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold text-white">Original Route</h2>
                      <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold text-xs sm:text-sm">
                        {result.original.stopsInDanger} in danger
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 flex gap-4">
                      <span>
                        Risk Score: <strong className="text-white">{result.original.totalRisk}</strong>
                      </span>
                      <span>
                        Duration:{' '}
                        <strong className="text-white">{result.original.totalDurationMinutes} min</strong>
                      </span>
                    </div>
                    <ol className="space-y-1.5 text-xs sm:text-sm">
                      {result.original.stopDetails.map((s, i) => (
                        <li
                          key={s.stopId}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl ${
                            s.inDanger
                              ? 'bg-rose-500/15 border border-rose-400/35 text-rose-100'
                              : 'bg-slate-950/60 text-slate-200'
                          }`}
                        >
                          <span className="truncate pr-2">
                            {i + 1}. {s.name}{' '}
                            <span className="text-[11px] text-slate-400">
                              ({ROAD_LABELS[s.roadType]})
                            </span>
                          </span>
                          <span className="font-mono text-xs shrink-0">
                            {s.eta} &middot; {s.visibilityM}m
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="glass-card rounded-2xl p-4 border-emerald-400/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold text-white">Optimized Route</h2>
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs sm:text-sm">
                        {result.optimized.stopsInDanger} in danger
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 flex gap-4">
                      <span>
                        Risk Score: <strong className="text-white">{result.optimized.totalRisk}</strong>
                      </span>
                      <span>
                        Duration:{' '}
                        <strong className="text-white">{result.optimized.totalDurationMinutes} min</strong>
                      </span>
                    </div>
                    <ol className="space-y-1.5 text-xs sm:text-sm">
                      {result.optimized.stopDetails.map((s, i) => (
                        <li
                          key={s.stopId}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl ${
                            s.inDanger
                              ? 'bg-rose-500/15 border border-rose-400/35 text-rose-100'
                              : 'bg-slate-950/60 text-slate-200'
                          }`}
                        >
                          <span className="truncate pr-2">
                            {i + 1}. {s.name}{' '}
                            <span className="text-[11px] text-slate-400">
                              ({ROAD_LABELS[s.roadType]})
                            </span>
                          </span>
                          <span className="font-mono text-xs shrink-0">
                            {s.eta} &middot; {s.visibilityM}m
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>

              {/* SECTION 3: MAP */}
              <section id="map" className="scroll-mt-24 space-y-3">
                <div className="flex items-center justify-end gap-1.5">
                  {['both', 'original', 'optimized'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setMapMode(mode)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                        mapMode === mode
                          ? 'bg-teal-300 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <RouteMap
                  depot={result.depot}
                  stops={result.stops}
                  originalOrder={result.original.order}
                  optimizedOrder={result.optimized.order}
                  flags={result.flags}
                  originalFlags={result.original.flags}
                  viewMode={mapMode}
                />
              </section>

              {/* SECTION 4: FORECAST */}
              <section id="forecast" className="scroll-mt-24">
                <VisibilityChart
                  forecast={result.hourlyForecast}
                  stopDetails={result.optimized.stopDetails}
                />
              </section>

              {/* SECTION 5: RIDER BRIEF */}
              <section id="brief" className="scroll-mt-24 space-y-4">
                <div className="glass-card rounded-2xl p-5 space-y-3 border-teal-300/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-white">
                      Plain-Language Rider Brief
                    </h3>
                    <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-teal-200 border border-white/10">
                      Provider: {result.briefSource}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-slate-100 whitespace-pre-line leading-relaxed">
                    {result.brief}
                  </p>
                </div>

                {(result.warmBreak || result.optimized.timeWindowViolations?.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.warmBreak && (
                      <div className="glass-card rounded-2xl p-4 border-teal-400/30 text-sm text-teal-100 flex gap-3">
                        <ThermometerSnowflake className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
                        <div>
                          <strong className="block text-teal-200 mb-0.5">
                            Warm Break Recommended
                          </strong>
                          {result.warmBreak.reason} (After {result.warmBreak.afterStopName} at{' '}
                          {result.warmBreak.atTime})
                        </div>
                      </div>
                    )}
                    {result.optimized.timeWindowViolations?.length > 0 && (
                      <div className="glass-card rounded-2xl p-4 border-amber-400/30 text-sm text-amber-100">
                        <strong className="block text-amber-200 mb-1">Time Window Alerts</strong>
                        {result.optimized.timeWindowViolations.map((v) => (
                          <div key={v.stopId}>
                            {v.stopName}: ETA {v.eta} (window ended {v.windowEnd}, +{v.lateMinutes}m)
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* Footer Disclaimers */}
          <footer className="pt-4 pb-6 border-t border-white/10 text-center text-xs text-slate-400 space-y-1">
            <p>
              Decision aid only, not a safety guarantee. Orders are simulated. Not affiliated with
              Amazon.
            </p>
          </footer>
        </main>
      </div>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}
