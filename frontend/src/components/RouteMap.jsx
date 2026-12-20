import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import { useTheme } from '../context/ThemeContext'

export default function RouteMap({
  depot,
  stops,
  originalOrder,
  optimizedOrder,
  flags = [],
  originalFlags = [],
  viewMode = 'both',
}) {
  const { theme } = useTheme()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const tileLayerRef = useRef(null)
  const layerGroupRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [depot.lat, depot.lng],
      zoom: 12,
      zoomControl: true,
    })
    layerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }
    const style = theme === 'dark' ? 'dark_all' : 'light_all'
    tileLayerRef.current = L.tileLayer(
      `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`,
      {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      },
    ).addTo(map)
  }, [theme])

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

    const dangerColor = theme === 'dark' ? '#fb7185' : '#c0392b'
    const optLineColor = theme === 'dark' ? '#f38c2b' : '#1b274a'
    const safeColor = theme === 'dark' ? '#34d399' : '#1e8e6e'

    if ((viewMode === 'both' || viewMode === 'original') && origCoords.length > 1) {
      L.polyline(origCoords, {
        color: dangerColor,
        weight: 3,
        dashArray: '6, 8',
        opacity: 0.8,
      }).addTo(group)
    }

    if ((viewMode === 'both' || viewMode === 'optimized') && optCoords.length > 1) {
      L.polyline(optCoords, {
        color: optLineColor,
        weight: 4,
        opacity: 0.95,
      }).addTo(group)
    }

    const depotIcon = L.divIcon({
      className: '',
      html: `<div style="background:#1b274a;color:#ffffff;border:2px solid #f38c2b;border-radius:9999px;padding:2px 8px;font-weight:700;font-size:11px;white-space:nowrap;box-shadow:0 2px 8px rgba(27,39,74,0.28);">HUB</div>`,
    })
    L.marker([depot.lat, depot.lng], { icon: depotIcon })
      .bindPopup('<div style="color:#1b274a;"><strong>Dispatch Hub</strong></div>')
      .addTo(group)

    const activeOrder = viewMode === 'original' ? originalOrder : optimizedOrder
    const activeDangerSet = viewMode === 'original' ? origDangerIds : optDangerIds

    ;(activeOrder || []).forEach((id, idx) => {
      const s = stopById[id]
      if (!s) return
      const isDanger = activeDangerSet.has(id)
      const wasDanger = origDangerIds.has(id)
      const bg = isDanger ? dangerColor : wasDanger && viewMode !== 'original' ? safeColor : '#3b7cb8'
      const pulseClass = isDanger ? 'danger-marker-pulse' : ''
      const origNum = (originalOrder || []).indexOf(id) + 1
      const optNum = (optimizedOrder || []).indexOf(id) + 1

      const icon = L.divIcon({
        className: '',
        html: `<div class="${pulseClass}" style="background:${bg};color:#ffffff;border:2px solid #ffffff;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 2px 8px rgba(27,39,74,0.35);">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })

      L.marker([s.lat, s.lng], { icon })
        .bindPopup(
          `<div style="color:#1b274a;font-family:Inter,sans-serif;min-width:150px;">
            <strong>${s.name}</strong><br/>
            <span style="font-size:12px;">Original: #${origNum} &rarr; Optimized: #${optNum}</span><br/>
            <span style="font-size:12px;">Road: ${s.roadType}</span>
            ${isDanger ? '<br/><span style="color:#c0392b;font-weight:700;font-size:12px;">Danger: &lt;200m fog</span>' : ''}
            ${!isDanger && wasDanger ? '<br/><span style="color:#1e8e6e;font-weight:700;font-size:12px;">Cleared from fog</span>' : ''}
          </div>`,
        )
        .addTo(group)
    })

    const allPoints = [[depot.lat, depot.lng], ...stops.map((s) => [s.lat, s.lng])]
    map.fitBounds(L.latLngBounds(allPoints), { padding: [34, 34] })
  }, [depot, stops, originalOrder, optimizedOrder, flags, originalFlags, viewMode, theme])

  return (
    <div className="glass-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[var(--text)]">
            Route Comparison Map
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Red pulsing markers indicate &lt;200 m visibility; green markers indicate cleared stops
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-[var(--danger)]">
            <span className="inline-block w-4 h-0.5 border-b-2 border-dashed border-[var(--danger)]" /> Original
          </span>
          <span className="flex items-center gap-1.5 text-[var(--text)]">
            <span className="inline-block w-4 h-1 rounded bg-[var(--primary)]" /> Optimized
          </span>
        </div>
      </div>
      <div ref={containerRef} className="w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-[var(--border)]" />
    </div>
  )
}
