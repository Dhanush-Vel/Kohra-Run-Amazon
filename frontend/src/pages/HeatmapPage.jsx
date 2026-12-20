import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { api } from '../api/client'
import { CITY_SAMPLES } from '../data/samples'

export default function HeatmapPage() {
  const [city, setCity] = useState('Delhi')
  const [hourOffset, setHourOffset] = useState(0)
  const [citiesData, setCitiesData] = useState([])

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  useEffect(() => {
    api
      .citiesWeather(8)
      .then((res) => setCitiesData(res.cities || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return
    const base = CITY_SAMPLES[city] || CITY_SAMPLES.Delhi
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
    if (!map || !group) return
    group.clearLayers()

    const base = CITY_SAMPLES[city] || CITY_SAMPLES.Delhi
    map.setView([base.depot.lat, base.depot.lng], 11)

    // Simulated interpolated grid around depot
    const baseVis = [140, 220, 480, 950, 1600, 2400][hourOffset] ?? 1000
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const lat = base.depot.lat + dx * 0.025
        const lng = base.depot.lng + dy * 0.025
        const localVis = Math.max(80, baseVis + (dx + dy) * 35)
        const color =
          localVis < 200 ? '#fb7185' : localVis < 500 ? '#fbbf24' : '#34d399'
        L.circle([lat, lng], {
          radius: 1500,
          color: 'transparent',
          fillColor: color,
          fillOpacity: 0.28,
        })
          .bindPopup(`Approximate visibility: ~${localVis} m`)
          .addTo(group)
      }
    }
  }, [city, hourOffset])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs uppercase tracking-widest text-teal-300 font-semibold">
            Approximate Interpolated Grid
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Fog Risk Heatmap
          </h1>
        </div>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white"
        >
          {Object.keys(CITY_SAMPLES).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-300">
            Selected Hour: <strong className="text-teal-200">{String(6 + hourOffset).padStart(2, '0')}:00 IST</strong>
          </span>
          <div className="flex gap-3 text-xs">
            <span className="text-rose-300">● &lt;200m Danger</span>
            <span className="text-amber-300">● 200–500m Moderate</span>
            <span className="text-emerald-300">● &gt;500m Clear</span>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={5}
          value={hourOffset}
          onChange={(e) => setHourOffset(Number(e.target.value))}
          aria-label="Heatmap hour slider"
          className="w-full accent-teal-300"
        />
        <div ref={mapContainerRef} className="w-full h-72 sm:h-80 rounded-xl overflow-hidden" />
      </div>

      <div className="glass-card rounded-2xl p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-white">
          Multi-City Morning Visibility Comparison (Open-Meteo)
        </h2>
        <div className="space-y-2">
          {citiesData.map((c) => {
            const pct = Math.min(100, Math.round(((c.minVisibilityM || 0) / 3000) * 100))
            return (
              <div key={c.city} className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span className="font-semibold text-white">{c.city}</span>
                  <span>{c.minVisibilityM != null ? `${c.minVisibilityM} m` : 'Offline'}</span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-300 to-violet-400"
                    style={{ width: `${Math.max(6, pct)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
