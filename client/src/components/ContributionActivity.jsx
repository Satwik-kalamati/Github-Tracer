import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Calendar,
  Flame,
  Clock,
  Code2,
  TrendingUp,
  Activity as ActivityIcon,
  HelpCircle,
  X,
  Trophy,
} from 'lucide-react'
import { useCohortContributions, useStudentContributions } from '../hooks/useCampusData'
import GlassCard from './shared/GlassCard'
import Badge from './shared/Badge'
import Button from './shared/Button'
import { useSession } from './layout/AppLayout'

const DAY = 86_400_000

export const formatDate = (value, options = {}) => {
  if (!value) return ''
  const dateStr = String(value).includes('T') ? String(value) : `${value}T00:00:00`
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return String(value)
  const weekday = date.toLocaleDateString(undefined, { weekday: options.weekday || 'short' })
  const day = date.toLocaleDateString(undefined, { day: options.day || 'numeric' })
  const month = date.toLocaleDateString(undefined, { month: options.month || 'short' })
  const year = options.year ? ` ${date.toLocaleDateString(undefined, { year: 'numeric' })}` : ''
  return `${weekday}, ${day} ${month}${year}`
}

const addDays = (value, amount) =>
  new Date(new Date(`${value}T00:00:00Z`).getTime() + amount * DAY).toISOString().slice(0, 10)
const today = () => new Date().toISOString().slice(0, 10)

function getRange(searchParams) {
  const year = searchParams.get('year')
  if (year && /^\d{4}$/.test(year)) return { from: `${year}-01-01`, to: `${year}-12-31` }
  const end = today()
  return { from: addDays(end, -364), to: end }
}

function levelFor(total, max) {
  if (!total) return 0
  return Math.min(4, Math.max(1, Math.ceil((total / Math.max(1, max)) * 4)))
}

/**
 * 52-Week Crimson GitHub-style Contribution Heatmap
 * Five clearly distinct levels (no cell borders):
 * Level 0: rgba(255, 255, 255, 0.07)
 * Level 1: #6b1224
 * Level 2: #a3162f
 * Level 3: #d91e3f
 * Level 4: #ff4d6a (soft glow)
 */
export function ContributionHeatmap({
  days = [],
  onSelectDay,
  compact = false,
  label = 'Contribution activity',
}) {
  const [hoveredDay, setHoveredDay] = useState(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  const visibleDays = compact ? days.slice(-84) : days.slice(-364)
  const weeks = Array.from({ length: Math.ceil(visibleDays.length / 7) }, (_, index) =>
    visibleDays.slice(index * 7, index * 7 + 7)
  )
  const max = Math.max(1, ...visibleDays.map((day) => day?.total || 0))

  // Map month labels placed above the first week of each month
  const monthLabels = useMemo(() => {
    const list = []
    let lastMonth = -1
    weeks.forEach((week, wIdx) => {
      const firstValidDay = week.find(Boolean)
      if (firstValidDay?.date) {
        const dateStr = firstValidDay.date.includes('T') ? firstValidDay.date : `${firstValidDay.date}T00:00:00`
        const d = new Date(dateStr)
        if (!isNaN(d.getTime())) {
          const m = d.getMonth()
          if (m !== lastMonth) {
            list.push({
              weekIndex: wIdx,
              label: d.toLocaleDateString(undefined, { month: 'short' }),
            })
            lastMonth = m
          }
        }
      }
    })
    return list
  }, [weeks])

  const getLevelStyle = (lvl) => {
    switch (lvl) {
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

  const handleMouseMove = (e, day) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setMousePos({ x: rect.left + rect.width / 2, y: rect.top })
    setHoveredDay(day)
  }

  return (
    <div className="relative select-none font-sans overflow-x-auto pb-2">
      {/* 1. Month Labels along the top: 12px, 60% white */}
      {!compact && (
        <div className="relative h-5 mb-1.5 ml-8 text-[12px] font-medium text-text-muted">
          {monthLabels.map((m, index) => (
            <span
              key={`${m.label}-${index}`}
              className="absolute transform -translate-x-1"
              style={{ left: `${m.weekIndex * 15}px` }} // 12px cell + 3px gap = 15px
            >
              {m.label}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-start gap-2">
        {/* 2. Day Labels on left: Mon, Wed, Fri */}
        {!compact && (
          <div className="flex flex-col justify-between h-[102px] text-caption text-text-muted font-mono pr-1 select-none py-[2px]">
            <span className="h-[12px] leading-[12px] opacity-0">Sun</span>
            <span className="h-[12px] leading-[12px]">Mon</span>
            <span className="h-[12px] leading-[12px] opacity-0">Tue</span>
            <span className="h-[12px] leading-[12px]">Wed</span>
            <span className="h-[12px] leading-[12px] opacity-0">Thu</span>
            <span className="h-[12px] leading-[12px]">Fri</span>
            <span className="h-[12px] leading-[12px] opacity-0">Sat</span>
          </div>
        )}

        {/* 3. 52-Week Grid: 12x12px cells, gap 3px, NO border */}
        <div
          className="grid grid-flow-col gap-[3px] select-none"
          style={{ gridTemplateRows: 'repeat(7, 12px)' }}
          role="group"
          aria-label={label}
        >
          {visibleDays.map((day, index) => {
            if (!day) return <span key={`empty-${index}`} className="w-[12px] h-[12px]" />
            const lvl = levelFor(day.total, max)
            const d = new Date(`${day.date}T00:00:00`)
            const weekday = d.toLocaleDateString(undefined, { weekday: 'short' })
            const dayNum = d.getDate()
            const month = d.toLocaleDateString(undefined, { month: 'short' })
            const yearNum = d.getFullYear()
            const title = `${day.total} contribution${day.total === 1 ? '' : 's'} on ${weekday}, ${dayNum} ${month} ${yearNum}`

            return (
              <button
                key={day.date}
                type="button"
                className="w-[12px] h-[12px] rounded-[3px] transition-transform duration-100 hover:scale-125 hover:z-20 cursor-pointer p-0"
                style={{
                  ...getLevelStyle(lvl),
                  border: 'none',
                  outline: 'none',
                }}
                title={title}
                aria-label={title}
                onMouseEnter={(e) => handleMouseMove(e, { ...day, tooltipText: title })}
                onMouseLeave={() => setHoveredDay(null)}
                onFocus={(e) => handleMouseMove(e, { ...day, tooltipText: title })}
                onBlur={() => setHoveredDay(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectDay?.(day)
                  }
                }}
                onClick={() => onSelectDay?.(day)}
              />
            )
          })}
        </div>
      </div>

      {/* 4. Legend & Stats */}
      <div className="flex items-center justify-between text-xs text-text-muted mt-4 pt-3 border-t border-border font-sans">
        <span className="text-[12px]">
          {visibleDays.reduce((acc, d) => acc + (d?.total || 0), 0).toLocaleString()} contributions in selected period
        </span>
        <div className="flex items-center gap-1.5 text-[12px]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="w-[12px] h-[12px] rounded-[3px] inline-block"
              style={{
                ...getLevelStyle(lvl),
                border: 'none',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* 5. Glass-Style Hover Tooltip: "N contributions on Mon, 14 Oct 2026" */}
      {hoveredDay && (
        <div
          className="fixed pointer-events-none z-50 px-3 py-1.5 rounded-[8px] bg-[#1a0208]/95 border border-border text-text text-xs font-sans shadow-2xl backdrop-blur-xl -translate-x-1/2 -translate-y-full mb-2 whitespace-nowrap"
          style={{ left: `${mousePos.x}px`, top: `${mousePos.y - 8}px` }}
        >
          <span className="font-bold text-text">
            {hoveredDay.total} contribution{hoveredDay.total === 1 ? '' : 's'}
          </span>
          <span className="text-text-muted ml-1">
            on {new Date(`${hoveredDay.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      )}
    </div>
  )
}

export function MiniContributionHeatmap({ studentId }) {
  const dates = useMemo(() => {
    const end = today()
    return { from: addDays(end, -363), to: end }
  }, [])

  const query = useStudentContributions(studentId, dates)

  if (query.isPending) {
    return <div className="p-4 rounded-xl bg-surface-2 animate-pulse h-32" />
  }
  if (query.isError) {
    return (
      <div className="p-4 text-xs text-[#fb7185] bg-red-950/40 rounded-xl">
        Could not load activity
      </div>
    )
  }

  return (
    <GlassCard className="p-5">
      <h3 className="text-sm font-bold uppercase tracking-wider text-text mb-3">
        Recent Contribution Activity
      </h3>
      <ContributionHeatmap days={query.data.days} compact />
    </GlassCard>
  )
}

export default function ContributionActivity({ role = 'student' }) {
  const [searchParams] = useSearchParams()
  const [selectedDay, setSelectedDay] = useState(null)
  const [viewMode, setViewMode] = useState('daily') // 'daily' | 'weekly'
  const dates = getRange(searchParams)

  const session = useSession()
  const sessionUser =
    session?.user ||
    (() => {
      try {
        return JSON.parse(localStorage.getItem('campus-session') || 'null')?.user
      } catch {
        return null
      }
    })() ||
    { id: 'student-001', role: 'student' }

  const studentId = (role === 'student' ? sessionUser?.id : '') || 'student-001'
  const studentQuery = useStudentContributions(studentId, dates)
  const cohortQuery = useCohortContributions(dates, role !== 'student')
  const query = role === 'student' ? studentQuery : cohortQuery

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="h-44 rounded-xl bg-surface-2" />
        <div className="h-64 rounded-xl bg-surface-2" />
      </div>
    )
  }

  if (query.isError) {
    return (
      <GlassCard className="p-8 text-center text-[#fb7185]">
        <p className="font-bold">Activity data could not be loaded.</p>
        <p className="text-xs text-text-muted mt-1">{query.error.message}</p>
        <Button variant="secondary" size="sm" onClick={() => query.refetch()} className="mt-4">
          Try Again
        </Button>
      </GlassCard>
    )
  }

  const days = query.data?.days || []
  const totalContributions = days.reduce((acc, d) => acc + (d?.total || 0), 0)
  const totalCommits = days.reduce((acc, d) => acc + (d?.commits || 0), 0)
  const totalPRs = days.reduce((acc, d) => acc + (d?.prs || 0), 0)
  const activeDaysCount = days.filter((d) => (d?.total || 0) > 0).length

  // Calculate current and longest streak
  let currentStreak = 0
  let longestStreak = 0
  let tempStreak = 0

  for (let i = days.length - 1; i >= 0; i--) {
    if ((days[i]?.total || 0) > 0) {
      currentStreak++
    } else {
      break
    }
  }

  for (const d of days) {
    if ((d?.total || 0) > 0) {
      tempStreak++
      if (tempStreak > longestStreak) longestStreak = tempStreak
    } else {
      tempStreak = 0
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Controls & Daily/Weekly Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="section-eyebrow text-[#ff4d6a]">ACTIVITY DENSITY</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
            Contribution Graph
          </h1>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-lg bg-surface-2 border border-border">
          <button
            onClick={() => setViewMode('daily')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-sans transition-all cursor-pointer ${
              viewMode === 'daily'
                ? 'bg-white text-[#c8102e] shadow-sm'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Daily Heatmap
          </button>
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-sans transition-all cursor-pointer ${
              viewMode === 'weekly'
                ? 'bg-white text-[#c8102e] shadow-sm'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Weekly Aggregate
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold font-sans transition-all cursor-pointer ${
              viewMode === 'table'
                ? 'bg-white text-[#c8102e] shadow-sm'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Table view
          </button>
        </div>
      </div>

      {/* Streak & Velocity Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-[#c8102e]/30 border border-[#ff4d6a]/40 text-[#ff4d6a]">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-text tabular-nums">
              {currentStreak} Days
            </div>
            <div className="text-xs text-text-muted font-medium">Current Streak</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-surface-2 border border-border text-[#fbbf24]">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-text tabular-nums">
              {longestStreak} Days
            </div>
            <div className="text-xs text-text-muted font-medium">Longest Streak</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-surface-2 border border-border text-[#34d399]">
            <ActivityIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-text tabular-nums">
              {activeDaysCount} Days
            </div>
            <div className="text-xs text-text-muted font-medium">Active This Year</div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-surface-2 border border-border text-text">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-text tabular-nums">
              {totalContributions.toLocaleString()}
            </div>
            <div className="text-xs text-text-muted font-medium">Total Contributions</div>
          </div>
        </GlassCard>
      </div>

      {/* Main Crimson Heatmap Card */}
      <GlassCard className="p-6 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-text tracking-tight">
              52-Week Activity Distribution
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Reflects code pushes, pull requests, issues, and milestone deliveries
            </p>
          </div>
          <Badge variant="accent">LIVE DATA</Badge>
        </div>

        {viewMode === 'table' ? (
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs text-text">
              <thead className="bg-surface-2 text-text font-bold uppercase tracking-wider sticky top-0">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Total Contributions</th>
                  <th className="p-3">Commits</th>
                  <th className="p-3">Pull Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {days
                  .slice()
                  .reverse()
                  .map((day) => (
                    <tr key={day.date} className="hover:bg-surface-2">
                      <td className="p-3 font-mono">{day.date}</td>
                      <td className="p-3 font-bold text-text">{day.total}</td>
                      <td className="p-3">{day.commits || 0}</td>
                      <td className="p-3">{day.prs || 0}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ContributionHeatmap days={days} onSelectDay={setSelectedDay} />
        )}
      </GlassCard>

      {/* Day Details Modal */}
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a0208]/80 backdrop-blur-md"
          onClick={() => setSelectedDay(null)}
        >
          <GlassCard
            className="w-full max-w-md p-6 bg-[#22030a]/95 border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
              <h3 className="font-bold text-base text-text">
                {formatDate(selectedDay.date, { weekday: 'long', year: true })}
              </h3>
              <button
                onClick={() => setSelectedDay(null)}
                className="text-text-muted hover:text-text p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-sm text-text">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-surface-2 border border-border">
                  <span className="text-text-muted block">Commits</span>
                  <span className="text-lg font-bold text-text">{selectedDay.commits || 0}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-surface-2 border border-border">
                  <span className="text-text-muted block">Pull Requests</span>
                  <span className="text-lg font-bold text-text">{selectedDay.prs || 0}</span>
                </div>
              </div>

              {selectedDay.entries && selectedDay.entries.length > 0 ? (
                <ul className="flex flex-col gap-2 mt-2 max-h-48 overflow-y-auto">
                  {selectedDay.entries.map((entry, idx) => (
                    <li key={idx} className="p-2.5 rounded-md bg-surface-2 text-xs">
                      <div className="font-bold text-text">{entry.message}</div>
                      <div className="text-[11px] text-text-muted mt-0.5">
                        {entry.repository} · {entry.kind}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-text-muted py-2">
                  No individual commit messages logged for this day.
                </p>
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
