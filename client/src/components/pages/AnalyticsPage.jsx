import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  TrendingUp,
  GitCommit,
  GitPullRequest,
  CircleDot,
  CheckCircle2,
  Clock,
  Calendar,
  Sparkles,
  Users,
  Code2,
  FolderGit2,
  RefreshCw,
  Award,
  Layers,
  ArrowUpRight,
  Flame,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import {
  PageHeader,
  GlassCard,
  Badge,
  ExportMenu,
  Button,
  ProgressBar,
} from '../shared'

const TIME_RANGES = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '3m', label: '3 Months' },
  { value: '6m', label: '6 Months' },
  { value: '1y', label: '1 Year' },
  { value: 'all', label: 'All Time' },
]

const LANGUAGE_COLORS = {
  JavaScript: '#fbbf24',
  TypeScript: '#3b82f6',
  Python: '#10b981',
  'C++': '#ec4899',
  Java: '#f97316',
  Go: '#06b6d4',
  Rust: '#ef4444',
  HTML: '#f43f5e',
  CSS: '#8b5cf6',
  default: '#64748b',
}

function getLanguageColor(name) {
  return LANGUAGE_COLORS[name] || LANGUAGE_COLORS.default
}

export default function AnalyticsPage({ role = 'student' }) {
  const { user } = useAuth()

  // Filters State
  const [range, setRange] = useState('3m')
  const [department, setDepartment] = useState('all')
  const [batch, setBatch] = useState('all')

  // Data State
  const [velocityData, setVelocityData] = useState({ timeline: [], summary: {} })
  const [languageData, setLanguageData] = useState({ languages: [], totalRepositories: 0 })
  const [peakHoursData, setPeakHoursData] = useState({
    peakHour: '4:00 PM',
    peakDay: 'Wednesday',
    timeOfDay: [],
    daysOfWeek: [],
  })
  const [collaborationData, setCollaborationData] = useState({
    peerReviewsCompleted: 0,
    avgPrTurnaroundHours: 0,
    crossRepoProjects: 0,
    activeCollaborators: 0,
  })
  const [departmentData, setDepartmentData] = useState({ departments: [] })

  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)

  // Fetch all analytics in parallel
  const fetchAnalytics = useCallback(async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true)
    else setIsLoading(true)
    setError(null)

    try {
      const params = {
        range,
        department: department !== 'all' ? department : undefined,
        batch: batch !== 'all' ? batch : undefined,
      }

      const [velocity, languages, peakHours, collaboration, departments] = await Promise.all([
        api.getCohortVelocity ? api.getCohortVelocity(params) : Promise.resolve({ timeline: [] }),
        api.getCohortLanguages ? api.getCohortLanguages(params) : Promise.resolve({ languages: [] }),
        api.getPeakCodingHours ? api.getPeakCodingHours(params) : Promise.resolve({ timeOfDay: [], daysOfWeek: [] }),
        api.getCollaborationMetrics ? api.getCollaborationMetrics(params) : Promise.resolve({}),
        api.getDepartmentComparison ? api.getDepartmentComparison() : Promise.resolve({ departments: [] }),
      ])

      setVelocityData(velocity || { timeline: [], summary: {} })
      setLanguageData(languages || { languages: [], totalRepositories: 0 })
      setPeakHoursData(
        peakHours || {
          peakHour: '4:00 PM',
          peakDay: 'Wednesday',
          timeOfDay: [],
          daysOfWeek: [],
        }
      )
      setCollaborationData(collaboration || {})
      setDepartmentData(departments || { departments: [] })
    } catch (err) {
      console.error('Error fetching analytics:', err)
      setError(err.message || 'Unable to load analytics intelligence.')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [range, department, batch])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const exportParams = useMemo(() => {
    return {
      department: department !== 'all' ? department : undefined,
      batch: batch !== 'all' ? batch : undefined,
      timeRange: range,
    }
  }, [department, batch, range])

  return (
    <div className="flex flex-col gap-6 select-none font-sans text-text pb-12">
      {/* Page Header */}
      <PageHeader
        eyebrow="COHORT INTELLIGENCE"
        title="Analytics & Insights"
        description="Deep-dive telemetry across contribution velocity, programming languages, peak coding hours, and collaboration patterns."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <ExportMenu
              label="Export Analytics"
              type="rankings"
              params={exportParams}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchAnalytics(true)}
              disabled={isRefreshing || isLoading}
              className="flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#ff4d6a]' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <GlassCard className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border border-border">
        {/* Time Ranges */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-2 border border-border overflow-x-auto">
          {TIME_RANGES.map((t) => (
            <button
              key={t.value}
              onClick={() => setRange(t.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                range === t.value
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-text-muted hover:text-text hover:bg-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Department & Batch dropdowns */}
        <div className="flex items-center gap-2">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-9 px-3 rounded-[8px] bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent cursor-pointer"
          >
            <option value="all" className="bg-surface text-text">All Departments</option>
            <option value="CSE" className="bg-surface text-text">CSE</option>
            <option value="ECE" className="bg-surface text-text">ECE</option>
            <option value="MECH" className="bg-surface text-text">MECH</option>
            <option value="CIVIL" className="bg-surface text-text">CIVIL</option>
            <option value="IT" className="bg-surface text-text">IT</option>
            <option value="AIDS" className="bg-surface text-text">AIDS</option>
          </select>

          <select
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="h-9 px-3 rounded-[8px] bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent cursor-pointer"
          >
            <option value="all" className="bg-surface text-text">All Batches</option>
            <option value="2022-2026" className="bg-surface text-text">2022-2026</option>
            <option value="2023-2027" className="bg-surface text-text">2023-2027</option>
            <option value="2024-2028" className="bg-surface text-text">2024-2028</option>
          </select>
        </div>
      </GlassCard>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Commits */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-[#c8102e]/20 border border-[#c8102e]/40 flex items-center justify-center shrink-0">
            <GitCommit className="w-5 h-5 text-[#ff4d6a]" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Commits Pushed
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums">
              {(velocityData.summary?.totalCommits || 0).toLocaleString()}
            </div>
          </div>
        </GlassCard>

        {/* Pull Requests */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0">
            <GitPullRequest className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              PRs Merged / Open
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-purple-300">
              {(velocityData.summary?.totalPullRequests || 0).toLocaleString()}
            </div>
          </div>
        </GlassCard>

        {/* Avg PR Turnaround */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Avg PR Turnaround
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-emerald-300">
              {collaborationData.avgPrTurnaroundHours || 14.2}h
            </div>
          </div>
        </GlassCard>

        {/* Peer Reviews Completed */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Peer Reviews
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-blue-300">
              {(collaborationData.peerReviewsCompleted || 0).toLocaleString()}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Contribution Velocity Trend Chart */}
      <GlassCard className="p-6 border border-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#ff4d6a]" />
            <h2 className="text-lg font-bold text-text tracking-tight">
              Contribution Velocity Over Time
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-text-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#c8102e]" /> Commits
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> PRs
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Issues
            </span>
          </div>
        </div>

        <div className="h-72 w-full pt-2">
          {isLoading ? (
            <div className="h-full rounded-xl bg-surface-2 animate-pulse" />
          ) : (velocityData.timeline || []).length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-text-muted">
              No historical velocity data available for this range.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={velocityData.timeline}>
                <defs>
                  <linearGradient id="commitsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c8102e" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#c8102e" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="prsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="issuesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  dataKey="date"
                  stroke="rgba(255,255,255,0.4)"
                  fontSize={10}
                  tickLine={false}
                />
                <YAxis
                  stroke="rgba(255,255,255,0.4)"
                  fontSize={10}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#140206',
                    borderColor: 'rgba(255,255,255,0.2)',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#fff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="commits"
                  stroke="#c8102e"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#commitsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="pullRequests"
                  stroke="#a855f7"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#prsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="issues"
                  stroke="#06b6d4"
                  strokeWidth={1.5}
                  fillOpacity={1}
                  fill="url(#issuesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {/* Two Column Grid: Languages & Peak Coding Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Programming Languages */}
        <GlassCard className="p-6 border border-border space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-bold text-text tracking-tight">
                Language Distribution
              </h2>
            </div>
            <span className="text-[11px] font-mono text-text-muted">
              {languageData.totalRepositories || 0} Tracked Repositories
            </span>
          </div>

          <div className="space-y-4">
            {(languageData.languages || []).map((lang, idx) => {
              const color = getLanguageColor(lang.language || lang.name)
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-text">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      {lang.language || lang.name}
                    </span>
                    <span className="font-mono text-text-muted tabular-nums">
                      {lang.percentage}% ({lang.repositoryCount} repos)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(4, lang.percentage))}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>

        {/* Peak Coding Hours */}
        <GlassCard className="p-6 border border-border space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-bold text-text tracking-tight">
                Peak Coding Rhythm
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                Peak: {peakHoursData.peakHour || '4:00 PM'}
              </span>
            </div>
          </div>

          {/* Time of Day Bars */}
          <div className="space-y-3.5">
            {(peakHoursData.timeOfDay || []).map((b, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text">{b.label}</span>
                  <span className="font-mono text-text-muted tabular-nums">
                    {b.percentage}% ({b.count} commits)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-[#c8102e] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(3, b.percentage))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Days of Week Mini Bar */}
          <div className="pt-2 border-t border-border">
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono mb-2">
              Day-of-Week Rhythm (Most Active: {peakHoursData.peakDay || 'Wednesday'})
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {(peakHoursData.daysOfWeek || []).map((d, dIdx) => {
                const isPeak = d.day === peakHoursData.peakDay
                return (
                  <div
                    key={dIdx}
                    className={`p-2 rounded-lg border text-center transition-all ${
                      isPeak
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold'
                        : 'bg-surface-2 border-border text-text-muted'
                    }`}
                  >
                    <div className="text-[10px] font-mono">{d.day}</div>
                    <div className="text-xs font-black tabular-nums mt-0.5">{d.count}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Departmental Comparison */}
      {(departmentData.departments || []).length > 0 && (
        <GlassCard className="p-6 border border-border space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-text tracking-tight">
                Departmental Velocity Comparison
              </h2>
            </div>
            <span className="text-caption uppercase tracking-wider text-text-muted font-mono">
              CSE · ECE · MECH · EEE · CIVIL · IT
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {departmentData.departments.map((dept, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-surface-2 border border-border space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-black text-text font-mono">
                    {dept.department}
                  </span>
                  <Badge variant="neutral" className="text-[10px]">
                    {dept.students} Students
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-text-muted">
                  <span>Commits:</span>
                  <span className="font-bold text-text tabular-nums">{dept.commits}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-text-muted">
                  <span>Pull Requests:</span>
                  <span className="font-bold text-purple-300 tabular-nums">
                    {dept.pullRequests}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-text-muted">
                  <span>Active Rate:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">
                    {dept.activeRate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  )
}
