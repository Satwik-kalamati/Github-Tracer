import React from 'react'

/**
 * Shared <ProgressBar /> Component
 *
 * Specifications:
 * - Bar track: rgba(255, 255, 255, 0.12)
 * - Fill: gradient #c8102e to #ff4d6a
 * - Height: 8px
 * - Radius: 999px (fully rounded)
 * - Percentage: white (NOT green), right-aligned, weight 600
 */
export default function ProgressBar({
  progress = 0,
  label,
  showPercentage = true,
  className = '',
}) {
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)))

  return (
    <div className={`w-full font-sans select-none ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          {label && (
            <span className="font-semibold uppercase tracking-wider text-white/70">
              {label}
            </span>
          )}
          {showPercentage && (
            <span className="font-semibold text-white ml-auto tabular-nums">
              {clampedProgress}%
            </span>
          )}
        </div>
      )}

      {/* Track: 8px tall, radius 999px, rgba(255,255,255,0.12) */}
      <div className="w-full bg-white/[0.12] rounded-full h-[8px] overflow-hidden">
        {/* Fill: gradient #c8102e to #ff4d6a */}
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] transition-all duration-300 ease-out"
          style={{ width: `${clampedProgress}%` }}
          role="progressbar"
          aria-valuenow={clampedProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  )
}
