import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { Trophy, Users } from 'lucide-react'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'
import { useToast } from '../context/ToastContext'

const RIDER_COLORS = ['#5eead4', '#a78bfa', '#34d399', '#fbbf24', '#38bdf8', '#f472b6']

export default function FleetPage() {
  const { pushToast } = useToast()
  const [city, setCity] = useState('Chennai')
  const [numRiders, setNumRiders] = useState(3)
  const [fleet, setFleet] = useState(null)
  const [poolStops, setPoolStops] = useState([])
  const [assignments, setAssignments] = useState(null)
  const [dragStop, setDragStop] = useState(null)

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  const buildPool = (cName) => {
    const base = CITY_SAMPLES[cName] || CITY_SAMPLES.Chennai
    // Create 16 stops by combining base stops + slight offsets
    const extra = base.stops.slice(0, 7).map((s, i) => ({
      ...s,
      id: `f_${s.id}`,
      name: `${s.name} North`,
      lat: Number((s.lat + 0.012 * ((i % 2) + 1)).toFixed(4)),
      lng: Number((s.lng - 0.011).toFixed(4)),
    }))
    return [...base.stops, ...extra]
  }

  const runDispatch = async (stopsPool, ridersCount, customAssign = null) => {
    const base = CITY_SAMPLES[city] || CITY_SAMPLES.Chennai
    try {
      const res = await api.fleetDispatch({
        stops: stopsPool,
        depot: base.depot,
        startTime: base.startTime,
        numRiders: ridersCount,
        simulateFog: true,
        assignments: customAssign,
      })
      setFleet(res)
      const mapAssign = {}
      res.riders.forEach((r) => {
        mapAssign[r.riderId] = r.order
      })
      setAssignments(mapAssign)
    } catch (err) {
      pushToast(err.message, 'error')
    }
  }

  useEffect(() => {
    const pool = buildPool(city)
    setPoolStops(pool)
    runDispatch(pool, numRiders)
  }, [city, numRiders])

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return
    const base = CITY_SAMPLES[city] || CITY_SAMPLES.Chennai
    const map = L.map(mapContainerRef.current, { center: [base.depot.lat, base.depot.lng], zoom: 11 })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const group = layerRef.current
    if (!map || !group || !fleet || !poolStops.length) return
    group.clearLayers()

    const base = CITY_SAMPLES[city] || CITY_SAMPLES.Chennai
    const stopById = Object.fromEntries(poolStops.map((s) => [s.id, s]))

    fleet.riders.forEach((r, idx) => {
      const color = RIDER_COLORS[idx % RIDER_COLORS.length]
      const coords = [
        [base.depot.lat, base.depot.lng],
        ...r.order.map((id) => stopById[id]).filter(Boolean).map((s) => [s.lat, s.lng]),
      ]
      if (coords.length > 1) {
        L.polyline(coords, { color, weight: 3.5, opacity: 0.9 }).addTo(group)
      }
      r.order.forEach((id) => {
        const s = stopById[id]
        if (!s) return
        L.circleMarker([s.lat, s.lng], {
          radius: 6,
          fillColor: color,
          color: '#070b14',
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(`<strong>${r.riderName}</strong>: ${s.name}`)
          .addTo(group)
      })
    })
    map.fitBounds(
      L.latLngBounds([[base.depot.lat, base.depot.lng], ...poolStops.map((s) => [s.lat, s.lng])]),
      { padding: [24, 24] },
    )
  }, [fleet, poolStops, city])

  const handleDropToRider = (targetRiderId) => {
    if (!dragStop || !assignments || dragStop.fromRider === targetRiderId) return
    const next = { ...assignments }
    next[dragStop.fromRider] = next[dragStop.fromRider].filter((id) => id !== dragStop.stopId)
    next[targetRiderId] = [...(next[targetRiderId] || []), dragStop.stopId]
    setDragStop(null)
    runDispatch(poolStops, numRiders, next)
    pushToast(`Reassigned stop to ${targetRiderId} & re-optimized`, 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
            Multi-Rider Optimization
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Fleet Dispatch ({poolStops.length} Simulated Stops)
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white"
          >
            {Object.keys(CITY_SAMPLES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={numRiders}
            onChange={(e) => setNumRiders(Number(e.target.value))}
            className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white"
          >
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} Riders</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass-card rounded-2xl p-3">
          <div ref={mapContainerRef} className="w-full h-72 sm:h-80 rounded-xl overflow-hidden" />
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-300" /> Lowest Fog Exposure Leaderboard
          </h2>
          <div className="space-y-2">
            {(fleet?.leaderboard || []).map((r, i) => (
              <div
                key={r.riderId}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 text-sm"
              >
                <span className="font-semibold text-white">
                  #{i + 1} {r.riderName} ({r.stopCount} stops)
                </span>
                <span className="text-xs text-emerald-300 font-semibold">
                  {r.stopsInDanger} danger &middot; Risk {r.totalRisk}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            Drag any stop pill below onto another rider card to reassign and re-optimize live.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(fleet?.riders || []).map((r, idx) => (
          <div
            key={r.riderId}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDropToRider(r.riderId)}
            className="glass-card rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-white">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ background: RIDER_COLORS[idx % RIDER_COLORS.length] }}
                />
                <Users className="w-4 h-4 text-slate-400" />
                {r.riderName}
              </div>
              <span className="text-xs text-teal-200">{r.durationMinutes} min</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {r.stopDetails.map((s) => (
                <span
                  key={s.stopId}
                  draggable
                  onDragStart={() => setDragStop({ stopId: s.stopId, fromRider: r.riderId })}
                  className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-xs text-slate-200 cursor-grab hover:border-teal-300/40"
                >
                  {s.name} ({s.eta})
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
