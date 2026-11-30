import React, { useId } from 'react'
import GlassCard from './GlassCard'

/**
 * Shared <KpiCard /> Component
 *
 * Typography Rules:
 * - Top row: label style at 65% white (12px uppercase, letter-spacing 0.08em) and icon
 * - Value row below it with 12px gap: metric style (font-heading clamp(2rem, 3vw, 2.5rem), 700),
 *   unit as a separate small span at 14px weight 500, baseline-aligned, 70% opacity.
 * - Sparkline row at bottom: full width, 32px tall, rose #ff4d6a.
 */
export default function KpiCard({
  label,
  value,
  unit,
  icon: Icon,
  trend = [],
  className = '',
  statusColor,
}) {
  const gradientId = useId()

  const sparklineData = trend.length ? trend : [10, 15, 12, 18, 22, 28, 24, 32]
  const minVal = Math.min(...sparklineData)
  const maxVal = Math.max(...sparklineData)
  const range = maxVal - minVal || 1
  const width = 200
  const height = 32
  const paddingY = 4

  const points = sparklineData.map((val, idx) => {
    const x = (idx / (sparklineData.length - 1)) * width
    const y = height - paddingY - ((val - minVal) / range) * (height - paddingY * 2)
    return [x, y]
  })

  const linePath = points.reduce(
    (acc, [x, y], i) => (i === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`),
    ''
  )

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`

  return (
    <GlassCard
      className={`h-full flex flex-col justify-between p-5 select-none relative overflow-hidden ${className}`}
      hoverable
    >
      <div>
        {/* 1. Top Row: Label and Icon */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="font-body text-xs font-semibold uppercase tracking-[0.08em] text-text-muted truncate">
            {label}
          </span>
          {Icon && (
            <span className="shrink-0 p-1.5 rounded-lg bg-accent-soft border border-accent/20 text-accent">
              <Icon className="w-4 h-4" />
            </span>
          )}
        </div>

        {/* 2. Value Row: Big number in text-text (or statusColor) + Unit */}
        <div className="flex items-baseline gap-1.5 whitespace-nowrap mb-4">
          <span
            className="font-heading text-2xl sm:text-3xl font-bold tabular-nums tracking-normal text-text"
            style={statusColor ? { color: statusColor } : undefined}
          >
            {value}
          </span>
          {unit && (
            <span className="font-body text-xs font-medium text-text-muted select-none align-baseline">
              {unit}
            </span>
          )}
        </div>
      </div>

      {/* 3. Sparkline Row */}
      <div className="w-full h-[32px] mt-auto pt-1 overflow-hidden pointer-events-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#e11d48" stopOpacity="0.00" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke="#e11d48"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* 4. Colored bottom bar for prominent visual anchoring */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-accent via-accent/80 to-accent/40" />
    </GlassCard>
  )
}
