import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'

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
  const [plan, setPlan] = useState(() => {
    try {
      const saved = localStorage.getItem('kohra_last_plan')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const [minuteOfDay, setMinuteOfDay] = useState(360) // 06:00
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [depData, setDepData] = useState(null)
  const [whatIfHour, setWhatIfHour] = useState('06:00')

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  // Auto-load Chennai demo plan if none in localStorage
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
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [plan])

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
    L.polyline(coords, { color: '#5eead4', weight: 3.5, opacity: 0.85 }).addTo(group)

    // Rider interpolated position
    let riderPos = [plan.depot.lat, plan.depot.lng]
    const startMin = hhmmToMin(plan.startTime.slice(11, 16))
    for (let i = 0; i < details.length; i++) {
      const d = details[i]
      const etaMin = hhmmToMin(d.eta)
      const prevMin = i === 0 ? startMin : hhmmToMin(details[i - 1].eta)
      const prevPt = i === 0 ? [plan.depot.lat, plan.depot.lng] : [stopById[details[i - 1].stopId].lat, stopById[details[i - 1].stopId].lng]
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
      const bg = served ? (d.inDanger ? '#fb7185' : '#34d399') : '#334155'
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:${bg};color:#070b14;border:2px solid #fff;border-radius:9999px;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">${idx + 1}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      })
      L.marker([s.lat, s.lng], { icon }).addTo(group)
    })

    const riderIcon = L.divIcon({
      className: '',
      html: `<div style="background:#a78bfa;color:#070b14;border:3px solid #5eead4;border-radius:9999px;width:20px;height:20px;box-shadow:0 0 16px #5eead4;"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    })
    L.marker(riderPos, { icon: riderIcon }).addTo(group)
  }, [plan, minuteOfDay])

  const fogOpacity = Math.max(0, Math.min(0.65, (600 - currentVisibility) / 700))
  const whatIfPoint = depData?.points?.find((p) => p.startTime === whatIfHour)

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
          Temporal Simulation
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          Route Time Machine &amp; Safe Departure Finder
        </h1>
      </div>

      {/* Time Machine Controls & Map */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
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
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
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
                  speed === s ? 'bg-teal-300 text-slate-950' : 'bg-white/5 text-slate-300'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <div className="text-sm font-mono text-teal-200">
            Time: <strong>{minToHhmm(minuteOfDay)}</strong> &middot; Visibility:{' '}
            <strong className={currentVisibility < 200 ? 'text-rose-400' : 'text-emerald-300'}>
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
          className="w-full accent-teal-300"
        />

        <div className="relative rounded-xl overflow-hidden border border-white/10">
          <div ref={mapContainerRef} className="w-full h-72 sm:h-80" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-slate-200 transition-opacity duration-300"
            style={{ opacity: fogOpacity }}
          />
        </div>
      </div>

      {/* Safe Departure Finder */}
      {depData && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-300" /> Safe Departure Finder (04:00–12:00)
              </h2>
              <p className="text-sm text-emerald-300 mt-0.5">
                {depData.recommended.explanation}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="whatif-sel" className="text-slate-300">
                What-if start:
              </label>
              <select
                id="whatif-sel"
                value={whatIfHour}
                onChange={(e) => setWhatIfHour(e.target.value)}
                className="bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
              >
                {depData.points.map((p) => (
                  <option key={p.startTime} value={p.startTime}>
                    {p.startTime}
                  </option>
                ))}
              </select>
              {whatIfPoint && (
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-teal-200">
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
                  pt.stopsInDanger === 0 ? '#34d399' : pt.stopsInDanger >= 3 ? '#fb7185' : '#fbbf24'
                return (
                  <g key={pt.startTime}>
                    <rect x={x} y={y} width="12" height={barH} rx="3" fill={fill}>
                      <title>{`${pt.startTime}: ${pt.stopsInDanger} stops in danger (risk ${pt.totalRisk})`}</title>
                    </rect>
                    {i % 4 === 0 && (
                      <text x={x + 6} y={116} textAnchor="middle" fill="#94a3b8" fontSize="9">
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
