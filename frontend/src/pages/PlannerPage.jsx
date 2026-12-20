import React, { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Clock,
  CloudFog,
  Globe,
  GripVertical,
  MapPin,
  Plus,
  Search,
  Sparkles,
  ThermometerSnowflake,
  Trash2,
  TrendingDown,
  Volume2,
  ShieldAlert,
  CheckSquare,
} from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import { useToast } from '../context/ToastContext'
import RouteMap from '../components/RouteMap'
import VisibilityChart from '../components/VisibilityChart'

const ROAD_LABELS = {
  highway: 'Highway',
  open_road: 'Open Road',
  dense_cluster: 'Dense Cluster',
}

function useAnimatedNumber(target, duration = 500) {
  const [val, setVal] = useState(target)
  useEffect(() => {
    if (typeof target !== 'number') return
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setVal(target)
      return
    }
    let start = null
    let rafId = null
    const step = (ts) => {
      if (!start) start = ts
      const p = Math.min(1, (ts - start) / duration)
      setVal(Math.round(target * p))
      if (p < 1) rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => rafId && cancelAnimationFrame(rafId)
  }, [target, duration])
  return val
}

export default function PlannerPage() {
  const { pushToast } = useToast()
  const [city, setCity] = useState('Chennai')
  const [language, setLanguage] = useState('en')
  const [simulateFog, setSimulateFog] = useState(true)
  const [depot, setDepot] = useState(CITY_SAMPLES.Chennai.depot)
  const [startTime, setStartTime] = useState(CITY_SAMPLES.Chennai.startTime)
  const [stops, setStops] = useState(CITY_SAMPLES.Chennai.stops)
  const [stopQuery, setStopQuery] = useState('')

  const [geoQuery, setGeoQuery] = useState('')
  const [geoResults, setGeoResults] = useState([])
  const [dragIdx, setDragIdx] = useState(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [mapMode, setMapMode] = useState('both')
  const [nudgeLoading, setNudgeLoading] = useState(false)
  const [nudgePreview, setNudgePreview] = useState(null)
  const [gearChecks, setGearChecks] = useState({
    vest: true,
    fogLamps: true,
    visor: false,
    thermals: false,
  })
  const [checkinStatus, setCheckinStatus] = useState('ok')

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
    setStops((prev) => prev.map((s, idx) => (idx === index ? { ...s, [field]: value } : s)))
  }

  const addStop = () => {
    if (stops.length >= 12) {
      pushToast('Maximum 12 stops allowed per route', 'error')
      return
    }
    const n = stops.length + 1
    setStops((prev) => [
      ...prev,
      {
        id: `s${Date.now()}`,
        name: `Custom Stop ${n}`,
        lat: Number((depot.lat + (Math.random() - 0.5) * 0.06).toFixed(4)),
        lng: Number((depot.lng + (Math.random() - 0.5) * 0.06).toFixed(4)),
        roadType: 'open_road',
        windowStart: '07:00',
        windowEnd: '11:30',
        serviceMinutes: 5,
      },
    ])
  }

  const removeStop = (idx) => {
    if (stops.length <= 1) return
    setStops((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleDrop = (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return
    setStops((prev) => {
      const next = [...prev]
      const [moved] = next.splice(dragIdx, 1)
      next.splice(targetIdx, 0, moved)
      return next
    })
    setDragIdx(null)
  }

  const handleGeocodeSearch = async (val) => {
    setGeoQuery(val)
    if (val.trim().length < 2) {
      setGeoResults([])
      return
    }
    try {
      const res = await api.geocode(val)
      setGeoResults(res.results || [])
    } catch {
      setGeoResults([])
    }
  }

  const selectGeocodedCity = (item) => {
    setCity(item.name)
    setDepot({ lat: item.lat, lng: item.lng })
    setGeoQuery('')
    setGeoResults([])
    setStops((prev) =>
      prev.map((s, i) => ({
        ...s,
        lat: Number((item.lat + (i - 3) * 0.012).toFixed(4)),
        lng: Number((item.lng + ((i % 3) - 1) * 0.014).toFixed(4)),
      })),
    )
    pushToast(`Centered route on ${item.name}`, 'success')
  }

  const handleOptimize = async (overrideLang) => {
    const langToUse = typeof overrideLang === 'string' ? overrideLang : language
    setLoading(true)
    setError('')
    setNudgePreview(null)
    try {
      const data = await api.createPlan({
        city,
        startTime,
        language: langToUse,
        depot,
        stops,
        simulateFog,
      })
      setResult(data)
      localStorage.setItem('kohra_last_plan', JSON.stringify(data))
      pushToast(
        `Optimized: ${data.original.stopsInDanger} -> ${data.optimized.stopsInDanger} stops in fog`,
        'success',
      )
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleLanguageSwitch = (newLang) => {
    setLanguage(newLang)
    if (result) handleOptimize(newLang)
  }

  const handleSendNudge = async () => {
    if (!result?.planId) return
    setNudgeLoading(true)
    try {
      const data = await api.triggerNudge(result.planId)
      setNudgePreview(data)
      pushToast('Dispatcher alert preview generated', 'info')
    } catch (err) {
      pushToast(err.message, 'error')
    } finally {
      setNudgeLoading(false)
    }
  }

  const handleVoiceBrief = () => {
    if (!result?.brief || !('speechSynthesis' in window)) {
      pushToast('Browser speech synthesis unavailable on this device', 'error')
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(result.brief)
    const langMap = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN' }
    utter.lang = langMap[language] || 'en-IN'
    const voices = window.speechSynthesis.getVoices()
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(language))
    if (match) utter.voice = match
    window.speechSynthesis.speak(utter)
    pushToast(
      match
        ? `Reading brief (${match.lang})`
        : `Reading brief (default voice; ${language} voice not installed)`,
      'info',
    )
  }

  const handleSafetyCheckin = async (status) => {
    setCheckinStatus(status)
    try {
      const res = await api.postCheckin({
        riderName: 'Guest Rider',
        planId: result?.planId,
        city,
        status,
      })
      if (status === 'sos') {
        pushToast('SIMULATED SOS alert logged in Alerts Center (not real emergency dispatch)', 'error')
      } else if (status === 'missed') {
        pushToast('Simulated missed check-in alert created', 'info')
      } else {
        pushToast('Rider check-in recorded!', 'success')
      }
      if (res.alert) {
        setNudgePreview({
          simulated: true,
          reason: 'Simulated Rider Safety Alert',
          preview: {
            subject: res.alert.title,
            body: res.alert.message,
            channel: res.alert.channel,
          },
        })
      }
    } catch (err) {
      pushToast(err.message, 'error')
    }
  }

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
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

  const filteredStops = stops
    .map((s, idx) => ({ ...s, _idx: idx }))
    .filter((s) => s.name.toLowerCase().includes(stopQuery.toLowerCase()))

  const origDanger = result?.original?.stopsInDanger ?? 0
  const optDanger = result?.optimized?.stopsInDanger ?? 0
  const reductionPct =
    origDanger > 0 ? Math.round(((origDanger - optDanger) / origDanger) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 kr-input rounded-xl px-2.5 py-1.5">
            <MapPin className="w-4 h-4 text-[var(--accent)]" />
            <select
              aria-label="Select city"
              value={city in CITY_SAMPLES ? city : 'Chennai'}
              onChange={(e) => loadSample(e.target.value)}
              className="bg-transparent text-sm font-semibold text-[var(--text)] focus:outline-none"
            >
              {Object.keys(CITY_SAMPLES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <input
              type="text"
              value={geoQuery}
              onChange={(e) => handleGeocodeSearch(e.target.value)}
              placeholder="Search any city (Open-Meteo)..."
              aria-label="Search any city"
              className="kr-input rounded-xl px-3 py-1.5 text-sm w-48"
            />
            {geoResults.length > 0 && (
              <div className="absolute left-0 top-10 z-30 w-64 glass-card p-1.5 space-y-1">
                {geoResults.map((g, i) => (
                  <button
                    key={`${g.name}-${i}`}
                    type="button"
                    onClick={() => selectGeocodedCity(g)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    <strong>{g.name}</strong> {g.admin1 ? `(${g.admin1})` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 kr-input rounded-xl px-2.5 py-1.5 text-sm">
            <Clock className="w-4 h-4 text-[var(--primary)]" />
            <input
              type="time"
              aria-label="Start time"
              value={startTime.slice(11, 16)}
              onChange={(e) =>
                setStartTime(`${startTime.slice(0, 11)}${e.target.value}:00+05:30`)
              }
              className="bg-transparent text-[var(--text)] font-medium focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setSimulateFog((f) => !f)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              simulateFog
                ? 'bg-[var(--warn-soft)] border-[var(--warn)]/30 text-[var(--warn)]'
                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]'
            }`}
          >
            <CloudFog className="w-4 h-4" />
            {simulateFog ? 'Demo fog scenario (Simulated)' : 'Live Open-Meteo'}
          </button>
        </div>

        <div className="flex items-center bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-0.5">
          <Globe className="w-3.5 h-3.5 text-[var(--muted)] ml-2 mr-1" />
          {[
            ['en', 'EN'],
            ['ta', 'தமிழ்'],
            ['hi', 'हिन्दी'],
          ].map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => handleLanguageSwitch(code)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                language === code
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Stop Editor */}
      <div className="glass-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--faint)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={stopQuery}
              onChange={(e) => setStopQuery(e.target.value)}
              placeholder='Filter stops... (press "/" to focus, drag rows to reorder)'
              className="w-full kr-input rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addStop}
              className="kr-btn-secondary px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stop
            </button>
            <button
              type="button"
              onClick={() => handleOptimize()}
              disabled={loading}
              className="aurora-btn px-5 py-2 rounded-xl font-display font-bold text-sm flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Optimizing...' : 'Optimize Route'}
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {filteredStops.map((stop) => (
            <div
              key={stop.id}
              draggable
              onDragStart={() => setDragIdx(stop._idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stop._idx)}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-2.5 cursor-grab"
            >
              <div className="sm:col-span-5 flex items-center gap-2">
                <GripVertical className="w-4 h-4 text-[var(--faint)] shrink-0" />
                <span className="text-xs font-bold text-[var(--primary)] w-5">{stop._idx + 1}</span>
                <input
                  type="text"
                  value={stop.name}
                  onChange={(e) => updateStop(stop._idx, 'name', e.target.value)}
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-sm text-[var(--text)]"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={stop.roadType}
                  onChange={(e) => updateStop(stop._idx, 'roadType', e.target.value)}
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-sm text-[var(--text)]"
                >
                  <option value="dense_cluster">Dense Cluster</option>
                  <option value="open_road">Open Road</option>
                  <option value="highway">Highway</option>
                </select>
              </div>
              <div className="sm:col-span-3 flex items-center gap-1 text-sm">
                <input
                  type="time"
                  value={stop.windowStart}
                  onChange={(e) => updateStop(stop._idx, 'windowStart', e.target.value)}
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[var(--text)]"
                />
                <span className="text-[var(--faint)]">-</span>
                <input
                  type="time"
                  value={stop.windowEnd}
                  onChange={(e) => updateStop(stop._idx, 'windowEnd', e.target.value)}
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[var(--text)]"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeStop(stop._idx)}
                  aria-label={`Remove ${stop.name}`}
                  className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="glass-card border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)] font-semibold">
          {error}
        </div>
      )}

      {result && !loading && (
        <div className="space-y-6">
          {/* Hero Compare */}
          <div className="glass-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
                  {result.city} &middot;{' '}
                  {result.weatherSource === 'simulated' ? 'Simulated Fog Curve' : 'Live Open-Meteo'}
                </span>
                <div className="font-display text-2xl sm:text-4xl font-extrabold text-[var(--text)] mt-1 flex flex-wrap items-baseline gap-x-3">
                  <span>
                    Original: <span className="text-[var(--danger)]">{origDangerAnim} in danger</span>
                  </span>
                  <span className="text-[var(--faint)]">&rarr;</span>
                  <span>
                    Optimized: <span className="text-[var(--safe)]">{optDangerAnim}</span>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {origDanger > 0 && (
                  <div className="px-3.5 py-2 rounded-xl bg-[var(--safe-soft)] flex items-center gap-2">
                    <TrendingDown className="w-5 h-5 text-[var(--safe)]" />
                    <span className="font-display text-lg font-extrabold text-[var(--safe)]">
                      {reductionPct}% drop
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSendNudge}
                  disabled={nudgeLoading}
                  className="kr-btn-secondary px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2"
                >
                  <Bell className="w-4 h-4 text-[var(--accent)]" />
                  {nudgeLoading ? 'Preparing...' : 'Send dispatcher alert'}
                </button>
              </div>
            </div>

            {nudgePreview && (
              <div className="mt-4 rounded-xl bg-[var(--warn-soft)] border border-[var(--border)] p-3.5 text-xs sm:text-sm space-y-1 text-[var(--text)]">
                <div className="font-bold text-[var(--warn)]">
                  {nudgePreview.preview?.channel} — {nudgePreview.reason}
                </div>
                <div className="font-semibold">{nudgePreview.preview?.subject}</div>
                <p className="text-[var(--muted)] whitespace-pre-line">{nudgePreview.preview?.body}</p>
              </div>
            )}
          </div>

          {/* Side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['Original Route', result.original, 'bg-[var(--danger-soft)] text-[var(--danger)]'],
              ['Optimized Route', result.optimized, 'bg-[var(--safe-soft)] text-[var(--safe)]'],
            ].map(([title, route, badgeCls]) => (
              <div key={title} className="glass-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[var(--text)]">{title}</h2>
                  <span className={`px-3 py-1 rounded-full font-bold text-xs ${badgeCls}`}>
                    {route.stopsInDanger} in danger
                  </span>
                </div>
                <div className="text-xs text-[var(--muted)] flex gap-4">
                  <span>
                    Risk: <strong className="text-[var(--text)]">{route.totalRisk}</strong>
                  </span>
                  <span>
                    Duration:{' '}
                    <strong className="text-[var(--text)]">{route.totalDurationMinutes} min</strong>
                  </span>
                </div>
                <ol className="space-y-1.5 text-xs sm:text-sm">
                  {route.stopDetails.map((s, i) => (
                    <li
                      key={s.stopId}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                        s.inDanger
                          ? 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)] font-medium'
                          : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      <span className="truncate pr-2">
                        {i + 1}. {s.name}{' '}
                        <span className="text-[11px] opacity-75">({ROAD_LABELS[s.roadType]})</span>
                      </span>
                      <span className="font-mono text-xs shrink-0">
                        {s.eta} &middot; {s.visibilityM}m
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          {/* Map & Chart */}
          <div className="space-y-3">
            <div className="flex justify-end gap-1.5">
              {['both', 'original', 'optimized'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMapMode(mode)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                    mapMode === mode
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <RouteMap
                depot={result.depot}
                stops={result.stops}
                originalOrder={result.original.order}
                optimizedOrder={result.optimized.order}
                flags={result.flags}
                originalFlags={result.original.flags}
                viewMode={mapMode}
              />
              <div className="space-y-4">
                <VisibilityChart
                  forecast={result.hourlyForecast}
                  stopDetails={result.optimized.stopDetails}
                />
                <div className="glass-card p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[var(--text)]">
                      Rider Brief
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleVoiceBrief}
                        className="aurora-btn px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Listen
                      </button>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)] font-semibold">
                        {result.briefSource}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text)] whitespace-pre-line leading-relaxed">
                    {result.brief}
                  </p>
                </div>

                {/* Rider Safety Center */}
                <div className="glass-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[var(--text)] flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-[var(--accent)]" /> Rider Safety Center (Simulated)
                    </h3>
                    <span className="text-[11px] font-semibold text-[var(--muted)]">
                      Cold stress: {result.hourlyForecast?.[0]?.tempC < 10 ? 'High' : 'Moderate'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      ['vest', 'High-visibility vest'],
                      ['fogLamps', 'Dipped fog lamps'],
                      ['visor', 'Anti-fog visor'],
                      ['thermals', 'Thermal layer'],
                    ].map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-2 text-[var(--muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gearChecks[k]}
                          onChange={(e) => setGearChecks((g) => ({ ...g, [k]: e.target.checked }))}
                          className="accent-[var(--accent)]"
                        />
                        {lbl}
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSafetyCheckin('ok')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        checkinStatus === 'ok'
                          ? 'bg-[var(--safe-soft)] text-[var(--safe)]'
                          : 'bg-[var(--surface-2)] text-[var(--muted)]'
                      }`}
                    >
                      Check In OK
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSafetyCheckin('missed')}
                      className="px-3 py-1.5 rounded-xl bg-[var(--warn-soft)] text-[var(--warn)] text-xs font-semibold"
                    >
                      Simulate Missed Check-In
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSafetyCheckin('sos')}
                      className="px-3 py-1.5 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-bold flex items-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Simulated SOS
                    </button>
                  </div>
                </div>

                {result.warmBreak && (
                  <div className="glass-card p-4 bg-[var(--surface-2)] text-sm text-[var(--text)] flex gap-3">
                    <ThermometerSnowflake className="w-5 h-5 text-[var(--accent)] shrink-0" />
                    <div>
                      <strong>Warm Break:</strong> {result.warmBreak.reason}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
