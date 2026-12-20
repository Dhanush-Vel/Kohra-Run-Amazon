import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import { useTheme } from '../context/ThemeContext'

function hhmmToMin(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function minToHhmm(total) {
  const h = Math.floor(total / 60) % 24
  const m = Math.floor(total % 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export default function TimeMachinePage() {
  const { theme } = useTheme()
  const [plan, setPlan] = useState(() => {
    try {
      const saved = localStorage.getItem('kohra_last_plan')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [minuteOfDay, setMinuteOfDay] = useState(360)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [depData, setDepData] = useState(null)
  const [whatIfHour, setWhatIfHour] = useState('06:00')

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const tileRef = useRef(null)
  const layerRef = useRef(null)

  useEffect(() => {
    if (!plan) {
      const s = CITY_SAMPLES.Chennai
      api
        .createPlan({ ...s, language: 'en', simulateFog: true })
        .then((res) => {
          setPlan(res)
          localStorage.setItem('kohra_last_plan', JSON.stringify(res))
        })
        .catch(() => {})
    }
  }, [plan])

  useEffect(() => {
    if (!plan) return
    api
      .departureFinder({
        stops: plan.stops,
        depot: plan.depot,
        startTime: plan.startTime,
        simulateFog: plan.weatherSource === 'simulated',
      })
      .then(setDepData)
      .catch(() => {})
  }, [plan])

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      setMinuteOfDay((m) => (m >= 720 ? 360 : m + 5 * speed))
    }, 350)
    return () => clearInterval(timer)
  }, [playing, speed])

  const currentVisibility = useMemo(() => {
    if (!plan?.hourlyForecast?.length) return 1000
    const curH = Math.floor(minuteOfDay / 60)
    const match = plan.hourlyForecast.find(
      (h) => parseInt(h.hour.split(':')[0], 10) === curH,
    )
    return match?.visibilityM ?? 1000
  }, [plan, minuteOfDay])

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current || !plan) return
    const map = L.map(mapContainerRef.current, {
      center: [plan.depot.lat, plan.depot.lng],
      zoom: 12,
    })
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [plan])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileRef.current) map.removeLayer(tileRef.current)
    const style = theme === 'dark' ? 'dark_all' : 'light_all'
    tileRef.current = L.tileLayer(
      `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`,
      { attribution: '&copy; OpenStreetMap contributors &copy; CARTO' },
    ).addTo(map)
  }, [theme, plan])

  useEffect(() => {
    const map = mapRef.current
    const group = layerRef.current
    if (!map || !group || !plan) return
    group.clearLayers()

    const stopById = Object.fromEntries(plan.stops.map((s) => [s.id, s]))
    const details = plan.optimized.stopDetails || []
    const coords = [
      [plan.depot.lat, plan.depot.lng],
      ...details.map((d) => [stopById[d.stopId].lat, stopById[d.stopId].lng]),
    ]
    L.polyline(coords, {
      color: theme === 'dark' ? '#f38c2b' : '#1b274a',
      weight: 3.5,
      opacity: 0.9,
    }).addTo(group)

    let riderPos = [plan.depot.lat, plan.depot.lng]
    const startMin = hhmmToMin(plan.startTime.slice(11, 16))
    for (let i = 0; i < details.length; i++) {
      const d = details[i]
      const etaMin = hhmmToMin(d.eta)
      const prevMin = i === 0 ? startMin : hhmmToMin(details[i - 1].eta)
      const prevPt =
        i === 0
          ? [plan.depot.lat, plan.depot.lng]
          : [stopById[details[i - 1].stopId].lat, stopById[details[i - 1].stopId].lng]
      const curPt = [stopById[d.stopId].lat, stopById[d.stopId].lng]
      if (minuteOfDay <= etaMin) {
        const t = Math.max(0, Math.min(1, (minuteOfDay - prevMin) / Math.max(1, etaMin - prevMin)))
        riderPos = [prevPt[0] + (curPt[0] - prevPt[0]) * t, prevPt[1] + (curPt[1] - prevPt[1]) * t]
        break
      }
      riderPos = curPt
    }

    details.forEach((d, idx) => {
      const s = stopById[d.stopId]
      const etaMin = hhmmToMin(d.eta)
      const served = minuteOfDay >= etaMin
      const bg = served ? (d.inDanger ? '#c0392b' : '#1e8e6e') : '#5a6584'
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${bg};color:#fff;border:2px solid #fff;border-radius:9999px;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">${idx + 1}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      })
      L.marker([s.lat, s.lng], { icon }).addTo(group)
    })

    const riderIcon = L.divIcon({
      className: '',
      html: `<div style="background:#f38c2b;border:3px solid #1b274a;border-radius:9999px;width:20px;height:20px;box-shadow:0 0 12px rgba(243,140,43,0.7);"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    })
    L.marker(riderPos, { icon: riderIcon }).addTo(group)
  }, [plan, minuteOfDay, theme])

  const fogOpacity = Math.max(0, Math.min(0.42, (600 - currentVisibility) / 900))
  const whatIfPoint = depData?.points?.find((p) => p.startTime === whatIfHour)

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
          Temporal Simulation
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Route Time Machine &amp; Safe Departure Finder
        </h1>
      </div>

      <div className="glass-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="aurora-btn px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false)
                setMinuteOfDay(360)
              }}
              className="kr-btn-secondary p-2 rounded-xl"
              aria-label="Reset timeline"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  speed === s
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--muted)]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <div className="text-sm font-mono text-[var(--text)]">
            Time: <strong>{minToHhmm(minuteOfDay)}</strong> &middot; Visibility:{' '}
            <strong className={currentVisibility < 200 ? 'text-[var(--danger)]' : 'text-[var(--safe)]'}>
              {currentVisibility} m
            </strong>
          </div>
        </div>

        <input
          type="range"
          min={360}
          max={720}
          step={5}
          value={minuteOfDay}
          onChange={(e) => setMinuteOfDay(Number(e.target.value))}
          aria-label="Time of day slider"
          className="w-full accent-[var(--accent)]"
        />

        <div className="relative rounded-xl overflow-hidden border border-[var(--border)]">
          <div ref={mapContainerRef} className="w-full h-72 sm:h-80" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#E7D7BA] transition-opacity duration-300"
            style={{ opacity: fogOpacity }}
          />
        </div>
      </div>

      {depData && (
        <div className="glass-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" /> Safe Departure Finder (04:00–12:00)
              </h2>
              <p className="text-sm text-[var(--safe)] font-medium mt-0.5">
                {depData.recommended.explanation}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="whatif-sel" className="text-[var(--muted)]">
                What-if start:
              </label>
              <select
                id="whatif-sel"
                value={whatIfHour}
                onChange={(e) => setWhatIfHour(e.target.value)}
                className="kr-input rounded-lg px-2.5 py-1.5"
              >
                {depData.points.map((p) => (
                  <option key={p.startTime} value={p.startTime}>
                    {p.startTime}
                  </option>
                ))}
              </select>
              {whatIfPoint && (
                <span className="px-2.5 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-semibold">
                  {whatIfPoint.stopsInDanger} in danger &middot; Risk {whatIfPoint.totalRisk}
                </span>
              )}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 660 130" className="w-full min-w-[420px] h-32">
              {depData.points.map((pt, i) => {
                const maxD = Math.max(3, ...depData.points.map((x) => x.stopsInDanger))
                const barH = Math.max(6, (pt.stopsInDanger / maxD) * 84)
                const x = 16 + i * 19
                const y = 96 - barH
                const fill =
                  pt.stopsInDanger === 0
                    ? 'var(--safe)'
                    : pt.stopsInDanger >= 3
                    ? 'var(--danger)'
                    : 'var(--accent)'
                return (
                  <g key={pt.startTime}>
                    <rect x={x} y={y} width="12" height={barH} rx="3" fill={fill}>
                      <title>{`${pt.startTime}: ${pt.stopsInDanger} stops in danger (risk ${pt.totalRisk})`}</title>
                    </rect>
                    {i % 4 === 0 && (
                      <text x={x + 6} y={116} textAnchor="middle" fill="var(--faint)" fontSize="9">
                        {pt.startTime}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}
