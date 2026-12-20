import React, { useState } from 'react'

export default function VisibilityChart({ forecast = [], stopDetails = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  if (!forecast.length) return null

  const maxVis = Math.max(2400, ...forecast.map((d) => d.visibilityM || 0))
  const width = 560
  const height = 190
  const padL = 46
  const padR = 16
  const padT = 18
  const padB = 34
  const chartW = width - padL - padR
  const chartH = height - padT - padB

  const xAt = (idx) =>
    forecast.length === 1
      ? padL + chartW / 2
      : padL + (idx / (forecast.length - 1)) * chartW
  const yAt = (vis) => padT + chartH - (Math.min(vis, maxVis) / maxVis) * chartH
  const dangerY = yAt(200)

  const points = forecast.map((d, i) => ({
    x: xAt(i),
    y: yAt(d.visibilityM ?? 0),
    ...d,
  }))

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padT + chartH} L ${points[0].x} ${padT + chartH} Z`

  // Map stop ETAs onto the timeline
  const startHour = parseInt(forecast[0].hour.split(':')[0], 10)
  const etaDots = stopDetails
    .map((stop) => {
      const [hh, mm] = stop.eta.split(':').map(Number)
      const relHour = hh - startHour + mm / 60
      if (relHour < 0 || relHour > forecast.length - 1) return null
      const x = padL + (relHour / Math.max(1, forecast.length - 1)) * chartW
      const y = yAt(stop.visibilityM ?? 0)
      return { ...stop, x, y }
    })
    .filter(Boolean)

  return (
    <div className="glass-card rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold text-white">
            Hourly Visibility &amp; Stop ETAs
          </h3>
          <p className="text-xs text-slate-400">
            Shaded red band marks dangerous fog (&lt;200 m). Dots show optimized stop ETAs.
          </p>
        </div>
        {hoveredIdx !== null && forecast[hoveredIdx] && (
          <div className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-white/10 text-xs text-teal-200">
            {forecast[hoveredIdx].hour}: <strong>{forecast[hoveredIdx].visibilityM} m</strong> &middot;{' '}
            {forecast[hoveredIdx].tempC}°C
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[340px] h-48 select-none"
          role="img"
          aria-label="Hourly visibility area chart with 200 meter danger threshold"
        >
          <defs>
            <linearGradient id="visAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5eead4" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.03" />
            </linearGradient>
            <linearGradient id="visLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>

          {/* Danger zone band (<200m) */}
          <rect
            x={padL}
            y={dangerY}
            width={chartW}
            height={padT + chartH - dangerY}
            fill="rgba(251, 113, 133, 0.16)"
          />
          <line
            x1={padL}
            y1={dangerY}
            x2={width - padR}
            y2={dangerY}
            stroke="#fb7185"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <text x={6} y={dangerY + 4} fill="#fda4af" fontSize="10" fontWeight="600">
            200m
          </text>

          {/* Area & Line */}
          <path d={areaPath} fill="url(#visAreaGrad)" />
          <path d={linePath} fill="none" stroke="url(#visLineGrad)" strokeWidth="2.5" />

          {/* Hour points + X-axis labels */}
          {points.map((p, idx) => (
            <g
              key={p.hour}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredIdx === idx ? 5 : 3}
                fill={p.visibilityM < 200 ? '#fb7185' : '#5eead4'}
              />
              <text
                x={p.x}
                y={height - 10}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
              >
                {p.hour}
              </text>
            </g>
          ))}

          {/* Stop ETA dots */}
          {etaDots.map((dot) => (
            <g key={dot.stopId}>
              <circle
                cx={dot.x}
                cy={dot.y}
                r="4.5"
                fill={dot.inDanger ? '#fb7185' : '#34d399'}
                stroke="#070b14"
                strokeWidth="1.5"
              >
                <title>{`${dot.name} @ ${dot.eta} (${dot.visibilityM} m)`}</title>
              </circle>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
