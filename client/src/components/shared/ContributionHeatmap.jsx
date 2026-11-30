import React, { useMemo, useState, useRef } from 'react'

const DAY_MS = 86_400_000

export const formatDateFull = (dateStr) => {
  const d = new Date(`${dateStr}T00:00:00`)
  const weekday = d.toLocaleDateString(undefined, { weekday: 'short' })
  const day = d.getDate()
  const month = d.toLocaleDateString(undefined, { month: 'short' })
  const year = d.getFullYear()
  return `${weekday}, ${day} ${month} ${year}`
}

/**
 * Shared <ContributionHeatmap /> Component
 *
 * Specifications:
 * - 52-week grid (7 rows x ~53 columns)
 * - Cells: 12x12px, radius 3px, gap 3px, NO border
 * - 5 clearly distinct levels:
 *   0: rgba(255,255,255,0.07)
 *   1: #6b1224
 *   2: #a3162f
 *   3: #d91e3f
 *   4: #ff4d6a (soft glow: 0 0 6px rgba(255, 77, 106, 0.6))
 * - Month labels along top: "Jan, Feb, Mar..." above the first week of each month, 12px, 60% white
 * - Day labels on left: Mon, Wed, Fri
 * - Legend at bottom right: "Less [5 swatches] More"
 * - Hover tooltip: glass style, "N contributions on Mon, 14 Oct 2026"
 * - Responsive: grid-auto-flow: column, horizontal scroll on small viewports
 */
export default function ContributionHeatmap({
  data = [], // [{ date: 'YYYY-MM-DD', count: number, level: 0-4 }]
  year,
  className = '',
}) {
  const [tooltip, setTooltip] = useState(null)
  const containerRef = useRef(null)

  // Map incoming activity by date string
  const activityMap = useMemo(() => {
    const map = new Map()
    if (Array.isArray(data)) {
      data.forEach((entry) => {
        if (entry && entry.date) {
          map.set(entry.date, {
            count: entry.count ?? entry.commits ?? 0,
            level: entry.level ?? (entry.count > 0 ? Math.min(4, Math.ceil(entry.count / 3)) : 0),
          })
        }
      })
    }
    return map
  }, [data])

  // Build full 52-week calendar grid ending today or end of selected year
  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date()
    let endDate = new Date()
    if (year && /^\d{4}$/.test(String(year))) {
      endDate = new Date(`${year}-12-31T23:59:59`)
    }

    // Align endDate to the upcoming Saturday so weeks end on Saturday
    const endDay = endDate.getDay() // 0 = Sun, 6 = Sat
    const daysToSaturday = (6 - endDay + 7) % 7
    const adjustedEnd = new Date(endDate.getTime() + daysToSaturday * DAY_MS)

    // 53 weeks * 7 days = 371 days total
    const totalDays = 53 * 7
    const startDate = new Date(adjustedEnd.getTime() - (totalDays - 1) * DAY_MS)

    const computedWeeks = []
    const computedMonths = []
    let lastMonth = -1

    for (let w = 0; w < 53; w++) {
      const weekDays = []
      for (let d = 0; d < 7; d++) {
        const currentDate = new Date(startDate.getTime() + (w * 7 + d) * DAY_MS)
        const dateStr = currentDate.toISOString().slice(0, 10)
        const currentMonth = currentDate.getMonth()

        // Detect first occurrence of a month in a week
        if (d === 0 && currentMonth !== lastMonth) {
          const monthName = currentDate.toLocaleDateString(undefined, { month: 'short' })
          computedMonths.push({
            weekIndex: w,
            name: monthName,
          })
          lastMonth = currentMonth
        }

        const activity = activityMap.get(dateStr) || { count: 0, level: 0 }
        weekDays.push({
          date: dateStr,
          count: activity.count,
          level: activity.level,
          dayOfWeek: d,
        })
      }
      computedWeeks.push(weekDays)
    }

    return { weeks: computedWeeks, monthLabels: computedMonths }
  }, [activityMap, year])

  // Cell color classes / styles corresponding strictly to the 5 levels
  const getCellStyles = (level) => {
    switch (level) {
      case 1:
        return { backgroundColor: '#6b1224' }
      case 2:
        return { backgroundColor: '#a3162f' }
      case 3:
        return { backgroundColor: '#d91e3f' }
      case 4:
        return {
          backgroundColor: '#ff4d6a',
          boxShadow: '0 0 6px rgba(255, 77, 106, 0.60)',
        }
      case 0:
      default:
        return { backgroundColor: 'rgba(255, 255, 255, 0.07)' }
    }
  }

  const handleMouseEnter = (day, e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setTooltip({
      date: day.date,
      count: day.count,
      x: rect.left + rect.width / 2,
      y: rect.top,
    })
  }

  const handleMouseLeave = () => {
    setTooltip(null)
  }

  return (
    <div className={`relative select-none font-sans ${className}`} ref={containerRef}>
      {/* Scrollable Container with minimal scrollbar */}
      <div className="overflow-x-auto pb-3 pt-1">
        <div className="inline-block min-w-full">
          {/* 1. Month Labels along the top: 12px, 60% white */}
          <div className="relative h-5 mb-1.5 ml-[34px] text-[12px] font-medium text-white/60">
            {monthLabels.map((m, idx) => (
              <span
                key={`${m.name}-${idx}`}
                className="absolute transform -translate-x-1"
                style={{
                  left: `${m.weekIndex * 15}px`, // 12px cell + 3px gap = 15px per column
                }}
              >
                {m.name}
              </span>
            ))}
          </div>

          {/* 2. Grid Area: Day Labels on left + 53 Week Columns */}
          <div className="flex items-start gap-2">
            {/* Day Labels on left: Mon, Wed, Fri (Sunday = 0, Mon = 1, Wed = 3, Fri = 5) */}
            <div className="flex flex-col justify-between h-[102px] text-caption text-white/50 font-mono pr-1 select-none py-[2px]">
              <span className="h-[12px] leading-[12px] opacity-0">Sun</span>
              <span className="h-[12px] leading-[12px]">Mon</span>
              <span className="h-[12px] leading-[12px] opacity-0">Tue</span>
              <span className="h-[12px] leading-[12px]">Wed</span>
              <span className="h-[12px] leading-[12px] opacity-0">Thu</span>
              <span className="h-[12px] leading-[12px]">Fri</span>
              <span className="h-[12px] leading-[12px] opacity-0">Sat</span>
            </div>

            {/* 53-week CSS grid with grid-auto-flow: column, 7 rows of 12px cells, gap 3px, NO border */}
            <div
              className="grid grid-flow-col gap-[3px] select-none"
              style={{
                gridTemplateRows: 'repeat(7, 12px)',
              }}
            >
              {weeks.map((week, wIdx) =>
                week.map((day, dIdx) => (
                  <div
                    key={`${wIdx}-${dIdx}`}
                    onMouseEnter={(e) => handleMouseEnter(day, e)}
                    onMouseLeave={handleMouseLeave}
                    className="w-[12px] h-[12px] rounded-[3px] transition-transform duration-100 hover:scale-125 hover:z-20 cursor-pointer"
                    style={{
                      ...getCellStyles(day.level),
                      border: 'none',
                    }}
                    role="gridcell"
                    aria-label={`${day.count} contributions on ${day.date}`}
                  />
                ))
              )}
            </div>
          </div>

          {/* 3. Bottom Legend: Less [5 swatches] More */}
          <div className="flex items-center justify-end gap-2 text-xs text-white/60 mt-4 pt-3 border-t border-white/10">
            <span className="text-[12px]">Less</span>
            <div className="flex items-center gap-[3px]">
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className="w-[12px] h-[12px] rounded-[3px] inline-block"
                  style={{
                    ...getCellStyles(level),
                    border: 'none',
                  }}
                />
              ))}
            </div>
            <span className="text-[12px]">More</span>
          </div>
        </div>
      </div>

      {/* 4. Glass-style Hover Tooltip: "N contributions on Mon, 14 Oct 2026" */}
      {tooltip && (
        <div
          className="fixed pointer-events-none z-50 px-3 py-1.5 rounded-[8px] bg-[#1a0208]/95 border border-white/20 text-white text-xs font-sans shadow-2xl backdrop-blur-xl -translate-x-1/2 -translate-y-full mb-2 whitespace-nowrap"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y - 6}px`,
          }}
        >
          <span className="font-bold text-white">
            {tooltip.count} contribution{tooltip.count === 1 ? '' : 's'}
          </span>
          <span className="text-white/60 ml-1">
            on {formatDateFull(tooltip.date)}
          </span>
        </div>
      )}
    </div>
  )
}
