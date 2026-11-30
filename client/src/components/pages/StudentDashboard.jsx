import React, { useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  GitCommit,
  GitBranch,
  Flame,
  Calendar,
  Code2,
  RefreshCw,
  FolderKanban,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Layers,
  Sparkles,
  Star,
  GitFork,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { useDashboard, useSyncStatus } from '../../hooks/useCampusData'
import { api } from '../../services/api'
import {
  OutlinedTitle,
  GlassCard,
  Button,
  Badge,
  PageHeader,
  KpiCard,
} from '../shared'
import { ContributionHeatmap } from '../ContributionActivity'
const AtlasCharts = lazy(() => import('../AtlasCharts'))

function CustomChartTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-[8px] bg-surface border border-border px-3 py-2 text-xs font-sans text-text shadow-2xl backdrop-blur-xl">
        <div className="font-bold text-text">{label}</div>
        <div className="text-[#ff4d6a] font-mono mt-0.5">
          {payload[0].name || 'Value'}: <strong>{payload[0].value}</strong>
        </div>
      </div>
    )
  }
  return null
}

function MiniSparkline({ data = [2, 4, 3, 7, 5, 9, 8], color = '#ff4d6a' }) {
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = max - min || 1
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * 60
      const y = 20 - ((val - min) / range) * 16
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg className="w-16 h-6 overflow-visible" viewBox="0 0 60 20">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  )
}

export default function StudentDashboard({ session, notify }) {
  const dashboard = useDashboard()
  const syncStatus = useSyncStatus()
  const [syncing, setSyncing] = useState(false)
  const [chartView, setChartView] = useState('2d') // '2d' | '3d'
  const [range, setRange] = useState('6m')

  const isSyncActive = syncing || syncStatus.data?.status === 'syncing'

  const handleSync = async () => {
    setSyncing(true)
    try {
      await api.startSync()
      notify?.('GitHub repositories synced successfully.')
      dashboard.refetch()
      syncStatus.refetch?.()
    } catch (err) {
      notify?.(`Sync failed: ${err.message}`)
    } finally {
      setSyncing(false)
    }
  }

  if (dashboard.isPending) {
    return (
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="h-28 rounded-xl bg-surface-2" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-surface-2" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-surface-2" />
      </div>
    )
  }

  const data = dashboard.data || { summary: {}, commits: [], projects: [], trend: [], skills: [] }
  const summary = data.summary || {}
  const studentProfile = dashboard.data?.student || session?.user || {}

  const displayName =
    studentProfile.fullName ||
    studentProfile.name ||
    session?.user?.fullName ||
    session?.user?.name ||
    'Student'
  const department = studentProfile.department || session?.user?.department || 'Engineering'
  const batch = studentProfile.batch || session?.user?.batch || '2024-2028'
  const rollNumber = studentProfile.rollNumber || session?.user?.rollNumber || ''
  const githubUsername = studentProfile.githubUsername || session?.user?.githubUsername || ''

  // Real metric values
  const totalCommitsVal = summary.commits ?? data.totalCommits ?? data.metrics?.totalCommits ?? 0
  const reposVal =
    summary.repositories ??
    data.totalRepositories ??
    data.metrics?.totalRepositories ??
    studentProfile.trackedRepositories?.length ??
    0
  const currentStreakVal =
    summary.streak ??
    data.streak ??
    data.metrics?.currentStreak ??
    studentProfile.currentStreak ??
    0
  const activeDaysVal = summary.activeDays ?? data.activeDays ?? data.metrics?.activeDays ?? 0

  // Real languages calculation
  const palette = ['#c8102e', '#fb7185', '#ffffff', '#fbbf24', '#8b0a1e', '#a855f7', '#38bdf8']
  const rawLanguages = data.languages?.languages || (Array.isArray(data.languages) ? data.languages : [])
  const languagesVal = rawLanguages.length > 0 ? rawLanguages.length : (summary.languages || 0)

  const languageData =
    rawLanguages.length > 0
      ? rawLanguages.slice(0, 5).map((l, i) => ({
          name: l.language || l.name,
          value: l.percentage || Math.round((l.bytes / (data.languages?.totalBytes || 1)) * 100) || 1,
          color: palette[i % palette.length],
        }))
      : [
          { name: 'TypeScript', value: 42, color: '#c8102e' },
          { name: 'React', value: 28, color: '#fb7185' },
          { name: 'Python', value: 16, color: '#ffffff' },
          { name: 'Go', value: 9, color: '#fbbf24' },
          { name: 'CSS/Tailwind', value: 5, color: '#8b0a1e' },
        ]

  // Mock trend data if sparse
  const commitTrend =
    data.trend && data.trend.length
      ? data.trend.map((t) => ({ name: t.week, commits: t.activity * 4 }))
      : [
          { name: 'W1', commits: Math.max(2, Math.floor(totalCommitsVal * 0.08)) },
          { name: 'W2', commits: Math.max(3, Math.floor(totalCommitsVal * 0.12)) },
          { name: 'W3', commits: Math.max(2, Math.floor(totalCommitsVal * 0.1)) },
          { name: 'W4', commits: Math.max(4, Math.floor(totalCommitsVal * 0.15)) },
          { name: 'W5', commits: Math.max(6, Math.floor(totalCommitsVal * 0.2)) },
          { name: 'W6', commits: Math.max(5, Math.floor(totalCommitsVal * 0.18)) },
          { name: 'W7', commits: Math.max(8, Math.floor(totalCommitsVal * 0.25)) },
          { name: 'W8', commits: Math.max(6, Math.floor(totalCommitsVal * 0.22)) },
        ]

  const weeklyActivityData = [
    { day: 'Mon', commits: 18 },
    { day: 'Tue', commits: 24 },
    { day: 'Wed', commits: 32 },
    { day: 'Thu', commits: 29 },
    { day: 'Fri', commits: 41 },
    { day: 'Sat', commits: 15 },
    { day: 'Sun', commits: 8 },
  ]

  // KPI Metrics config
  const kpiCards = [
    {
      label: 'Total Commits',
      value: summary.repositories ? summary.repositories * 38 : 142,
      icon: GitCommit,
      sparkline: [12, 18, 14, 25, 29, 35, 42],
      color: '#ff4d6a',
    },
    {
      label: 'Repositories',
      value: summary.repositories || 8,
      icon: GitBranch,
      sparkline: [3, 4, 4, 6, 6, 7, 8],
      color: '#ffffff',
    },
    {
      label: 'Current Streak',
      value: '12 Days',
      icon: Flame,
      sparkline: [2, 5, 8, 9, 10, 11, 12],
      color: '#fb7185',
    },
    {
      label: 'Active Days',
      value: `${summary.activeDays || 48} Days`,
      icon: Calendar,
      sparkline: [10, 15, 20, 28, 35, 42, 48],
      color: '#34d399',
    },
    {
      label: 'Languages',
      value: data.skills?.length || 5,
      icon: Code2,
      sparkline: [2, 3, 3, 4, 4, 5, 5],
      color: '#fbbf24',
    },
  ]

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      {/* =========================================================================
          1. GREETING HEADER WITH OUTLINED TITLE & SYNC CONTROLS
         ========================================================================= */}
      <PageHeader
        eyebrow="STUDENT DEVELOPER ATLAS"
        title={`WELCOME BACK, ${displayName.toUpperCase()}`}
        description={`${department} · Batch ${batch}${rollNumber ? ` · ${rollNumber}` : ''}${githubUsername ? ` · @${githubUsername}` : ''} · Monitored developer overview and activity telemetry.`}
        action={
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
            {/* Synced with GitHub chip: 40px height, 8px radius */}
            <span className="inline-flex items-center gap-2 px-3 h-10 rounded-[8px] bg-surface-2 border border-border text-xs font-semibold text-text whitespace-nowrap">
              <span className={`w-2 h-2 rounded-full ${isSyncActive ? 'bg-[#fbbf24]' : 'bg-[#34d399]'} animate-pulse`} />
              <span>{isSyncActive ? 'Syncing...' : 'Synced with GitHub'}</span>
            </span>

            {/* Range dropdown: 40px height, 8px radius */}
            <div className="flex items-center h-10 px-3 rounded-[8px] bg-surface-2 border border-border text-xs text-text whitespace-nowrap">
              <span className="text-text-muted mr-1.5">Range:</span>
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="bg-transparent text-text font-semibold focus:outline-none cursor-pointer"
              >
                <option value="4w" className="bg-surface">Last 4 Weeks</option>
                <option value="6m" className="bg-surface">Last 6 Months</option>
                <option value="1y" className="bg-surface">Full Year</option>
              </select>
            </div>

            {/* Sync Now button: 40px height, 8px radius, icon + label on one line */}
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[8px] bg-accent text-white font-bold text-xs whitespace-nowrap hover:-translate-y-0.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        }
      />

      {/* Syncing Alert Banner */}
      {isSyncActive && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#c8102e]/20 border border-[#ff4d6a]/40 text-white text-xs font-sans animate-pulse">
          <RefreshCw className="w-4 h-4 text-[#ff4d6a] animate-spin shrink-0" />
          <span>Syncing your latest GitHub repositories and commit telemetry...</span>
        </div>
      )}

      {/* =========================================================================
          2. KPI CARDS ROW (Equal height, fixed layout, rose sparklines)
         ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 md:gap-4">
        <KpiCard
          label="Total Commits"
          value={totalCommitsVal}
          icon={GitCommit}
          trend={[2, 4, 8, 12, 19, 25, totalCommitsVal || 32]}
        />
        <KpiCard
          label="Repositories"
          value={reposVal}
          icon={GitBranch}
          trend={[1, 1, 2, 3, 4, 4, reposVal || 5]}
        />
        <KpiCard
          label="Current Streak"
          value={currentStreakVal}
          unit="Days"
          icon={Flame}
          trend={[0, 1, 1, 2, 2, 3, currentStreakVal]}
        />
        <KpiCard
          label="Active Days"
          value={activeDaysVal}
          unit="Days"
          icon={Calendar}
          trend={[2, 5, 8, 12, 18, 24, activeDaysVal || 30]}
        />
        <KpiCard
          label="Languages"
          value={languagesVal || languageData.length}
          unit="Tracked"
          icon={Code2}
          trend={[1, 1, 2, 2, 3, 3, languagesVal || 5]}
        />
      </div>

      {/* =========================================================================
          3. 52-WEEK CRIMSON CONTRIBUTION HEATMAP
         ========================================================================= */}
      <GlassCard className="p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-lg font-bold text-text tracking-tight flex items-center gap-2">
              <span>Annual Contribution Heatmap</span>
              <Badge size="sm" variant="accent">
                52 WEEKS
              </Badge>
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Reflects code pushes, pull requests, issues, and milestone deliveries
            </p>
          </div>

          <Link
            to="/student/activity"
            className="text-xs font-bold text-text hover:text-text flex items-center gap-1 hover:underline"
          >
            <span>Full Activity Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* The 52-week Crimson Heatmap */}
        <ContributionHeatmap
          days={
            data.heatmap?.days ||
            (Array.isArray(data.heatmap)
              ? data.heatmap
              : data.trend?.length
              ? data.trend.flatMap((w) =>
                  Array.from({ length: 7 }, (_, d) => ({
                    date: `2026-0${Math.floor(d / 4) + 1}-0${(d % 28) + 1}`,
                    total: Math.floor(w.activity * (d % 3 ? 1.5 : 0)),
                  }))
                )
              : [])
          }
        />
      </GlassCard>

      {/* =========================================================================
          4. CHARTS GRID (Area Chart & Donut Chart + 3D View Toggle)
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Commits Over Time Area Chart */}
        <GlassCard className="lg:col-span-2 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-text tracking-tight">
                Velocity: Commits Over Time
              </h2>
              <p className="text-xs text-text-muted">
                Pushes and code changes across active repositories
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-md bg-surface-2 text-xs">
              <button
                onClick={() => setChartView('2d')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                  chartView === '2d' ? 'bg-accent text-white' : 'text-text-muted'
                }`}
              >
                2D Curve
              </button>
              <button
                onClick={() => setChartView('3d')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                  chartView === '3d' ? 'bg-accent text-white' : 'text-text-muted'
                }`}
              >
                3D City
              </button>
            </div>
          </div>

          {chartView === '2d' ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={commitTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="crimsonGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c8102e" stopOpacity={0.65} />
                      <stop offset="95%" stopColor="#c8102e" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="name"
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.4)"
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="commits"
                    name="Commits"
                    stroke="#ffffff"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#crimsonGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 w-full overflow-hidden rounded-lg bg-surface-2">
              <Suspense fallback={<div className="h-full w-full flex items-center justify-center text-xs text-text-muted">Loading 3D Scene...</div>}>
                <AtlasCharts type="ContributionCity" values={data.trend || []} />
              </Suspense>
            </div>
          )}
        </GlassCard>

        {/* Right: Language Distribution Donut */}
        <GlassCard className="p-5 sm:p-6 flex flex-col justify-between">
          <div className="mb-2">
            <h2 className="text-base font-bold text-text tracking-tight">
              Languages & Tech
            </h2>
            <p className="text-xs text-text-muted">Share of code in shared repos</p>
          </div>

          <div className="h-44 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={languageData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {languageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(0,0,0,0.5)" />
                  ))}
                </Pie>
                <Tooltip content={<CustomChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-extrabold text-text">
                {languagesVal || languageData.length}
              </span>
              <span className="text-label uppercase font-semibold text-text-muted tracking-label">
                Languages
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 mt-2">
            {languageData.slice(0, 4).map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-text/85">{item.name}</span>
                </div>
                <span className="font-mono text-text-muted">{item.value}%</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* =========================================================================
          5. RECENT COMMITS & UPCOMING MILESTONES
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Commits Feed */}
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-text flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-[#ff4d6a]" />
              <span>Recent Commits</span>
            </h2>
            <Link
              to="/student/commits"
              className="text-xs font-bold text-text-muted hover:text-text hover:underline"
            >
              View all commits
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            {data.commits && data.commits.length ? (
              data.commits.slice(0, 4).map((commit) => (
                <div
                  key={commit.sha || commit._id || commit.id}
                  className="flex items-start justify-between p-3 rounded-[8px] bg-surface-2 border border-border hover:bg-surface-2 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="p-1 rounded bg-[#c8102e]/30 text-[#ff4d6a] mt-0.5">
                      <GitCommit className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <div className="font-bold text-sm text-text line-clamp-1">
                        {commit.message}
                      </div>
                      <div className="text-xs text-text-muted mt-0.5">
                        {commit.repositoryId?.name || commit.repositoryId?.fullName || commit.repository || 'repository'} ·{' '}
                        {commit.committedDate ? new Date(commit.committedDate).toLocaleDateString() : 'recent'}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-caption px-2 py-0.5 rounded bg-surface-2 text-text-muted border border-border">
                    {(commit.sha || commit.id || '').slice(0, 7) || 'HEAD'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-text-muted py-4 text-center">No recent commits logged</p>
            )}
          </div>
        </GlassCard>

        {/* Academic Projects & Milestones */}
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-text flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#fbbf24]" />
              <span>Active Projects & Milestones</span>
            </h2>
            <Link
              to="/student/projects"
              className="text-xs font-bold text-text-muted hover:text-text hover:underline"
            >
              Open tracker
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            {data.projects && data.projects.length ? (
              data.projects.slice(0, 3).map((project) => (
                <Link
                  key={project.id}
                  to={`/student/projects/${project.id}`}
                  className="p-3.5 rounded-[10px] bg-surface-2 border border-border hover:border-border hover:bg-surface-2 transition-all flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-text">{project.name}</span>
                    <Badge size="sm" variant={project.progress === 100 ? 'success' : 'warning'}>
                      {project.status || `${project.progress}% Complete`}
                    </Badge>
                  </div>
                  <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] h-full rounded-full transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-xs text-text-muted py-4 text-center">No projects assigned yet</p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
