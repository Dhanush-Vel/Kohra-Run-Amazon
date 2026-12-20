import React, { useEffect, useRef } from 'react'
import L from 'leaflet'

export default function RouteMap({
  depot,
  stops,
  originalOrder,
  optimizedOrder,
  flags = [],
  originalFlags = [],
  viewMode = 'both',
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerGroupRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [depot.lat, depot.lng],
      zoom: 12,
      zoomControl: true,
    })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map)
    layerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const group = layerGroupRef.current
    if (!map || !group || !stops.length) return

    group.clearLayers()

    const stopById = Object.fromEntries(stops.map((s) => [s.id, s]))
    const optDangerIds = new Set(flags.map((f) => f.stopId))
    const origDangerIds = new Set(originalFlags.map((f) => f.stopId))

    const toCoords = (order) => [
      [depot.lat, depot.lng],
      ...order.map((id) => stopById[id]).filter(Boolean).map((s) => [s.lat, s.lng]),
    ]

    const origCoords = toCoords(originalOrder || [])
    const optCoords = toCoords(optimizedOrder || [])

    if ((viewMode === 'both' || viewMode === 'original') && origCoords.length > 1) {
      L.polyline(origCoords, {
        color: '#fb7185',
        weight: 3,
        dashArray: '6, 8',
        opacity: 0.78,
      }).addTo(group)
    }

    if ((viewMode === 'both' || viewMode === 'optimized') && optCoords.length > 1) {
      // Soft outer glow + crisp cyan-violet core
      L.polyline(optCoords, {
        color: '#a78bfa',
        weight: 6,
        opacity: 0.28,
      }).addTo(group)
      L.polyline(optCoords, {
        color: '#5eead4',
        weight: 3.5,
        opacity: 0.95,
      }).addTo(group)
    }

    // Depot hub marker
    const depotIcon = L.divIcon({
      className: '',
      html: `<div style="background:#0f172a;color:#5eead4;border:2px solid #5eead4;border-radius:9999px;padding:2px 8px;font-weight:700;font-size:11px;white-space:nowrap;box-shadow:0 0 12px rgba(94,234,212,0.4);">HUB</div>`,
    })
    L.marker([depot.lat, depot.lng], { icon: depotIcon })
      .bindPopup('<div style="color:#0f172a;"><strong>Dispatch Hub</strong></div>')
      .addTo(group)

    const activeOrder = viewMode === 'original' ? originalOrder : optimizedOrder
    const activeDangerSet = viewMode === 'original' ? origDangerIds : optDangerIds

    ;(activeOrder || []).forEach((id, idx) => {
      const s = stopById[id]
      if (!s) return
      const isDanger = activeDangerSet.has(id)
      const wasDanger = origDangerIds.has(id)
      const bg = isDanger ? '#fb7185' : wasDanger && viewMode !== 'original' ? '#34d399' : '#0ea5e9'
      const pulseClass = isDanger ? 'danger-marker-pulse' : ''
      const origNum = (originalOrder || []).indexOf(id) + 1
      const optNum = (optimizedOrder || []).indexOf(id) + 1

      const icon = L.divIcon({
        className: '',
        html: `<div class="${pulseClass}" style="background:${bg};color:#070b14;border:2px solid #f8fafc;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 2px 10px rgba(0,0,0,0.55);">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })

      L.marker([s.lat, s.lng], { icon })
        .bindPopup(
          `<div style="color:#0f172a;font-family:Inter,sans-serif;min-width:150px;">
            <strong>${s.name}</strong><br/>
            <span style="font-size:12px;">Original: #${origNum} &rarr; Optimized: #${optNum}</span><br/>
            <span style="font-size:12px;">Road: ${s.roadType}</span>
            ${isDanger ? '<br/><span style="color:#e11d48;font-weight:700;font-size:12px;">Danger: &lt;200m fog</span>' : ''}
            ${!isDanger && wasDanger ? '<br/><span style="color:#059669;font-weight:700;font-size:12px;">Cleared from fog</span>' : ''}
          </div>`,
        )
        .addTo(group)
    })

    const allPoints = [[depot.lat, depot.lng], ...stops.map((s) => [s.lat, s.lng])]
    map.fitBounds(L.latLngBounds(allPoints), { padding: [34, 34] })
  }, [depot, stops, originalOrder, optimizedOrder, flags, originalFlags, viewMode])

  return (
    <div className="glass-card rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold text-white">
            Dark-Mode Route Topology
          </h3>
          <p className="text-xs text-slate-400">
            Red pulsing markers indicate &lt;200 m visibility; mint markers indicate cleared stops
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-rose-300">
            <span className="inline-block w-4 h-0.5 border-b-2 border-dashed border-rose-400" /> Original
          </span>
          <span className="flex items-center gap-1.5 text-teal-300">
            <span className="inline-block w-4 h-1 rounded bg-gradient-to-r from-teal-300 to-violet-400" /> Optimized
          </span>
        </div>
      </div>
      <div ref={containerRef} className="w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-white/10" />
    </div>
  )
}
