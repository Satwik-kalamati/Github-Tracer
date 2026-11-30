import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Tag,
  MessageSquare,
  FolderGit2,
  X,
  ArrowUpRight,
  User,
  Filter,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import {
  PageHeader,
  GlassCard,
  Badge,
  ExportMenu,
} from '../shared'

const TIME_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
  { value: 'custom', label: 'Custom Range...' },
]

const LABEL_COLORS = {
  bug: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  enhancement: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  documentation: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  security: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  hardware: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  embedded: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  default: 'bg-surface-2 text-text-muted border-border',
}

function getLabelClass(label) {
  const lower = (label || '').toLowerCase()
  return LABEL_COLORS[lower] || LABEL_COLORS.default
}

function formatAbsoluteDate(dateString) {
  if (!dateString) return '—'
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRelativeTime(dateString) {
  if (!dateString) return ''
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return ''
  const now = new Date()
  const diffSec = Math.floor((now - d) / 1000)
  if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

export default function IssuesPage({ role: propRole, title = 'Issue Tracking & Bug Reports', notify }) {
  const { session } = useAuth()
  const userRole = propRole || session?.user?.role || 'faculty'
  const isStudent = userRole === 'student'

  const [issues, setIssues] = useState([])
  const [kpis, setKpis] = useState({ total: 0, open: 0, closed: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Expanded row tracking
  const [expandedRows, setExpandedRows] = useState({})

  // Filter options
  const [filterOptions, setFilterOptions] = useState({ students: [], repositories: [], labels: [] })

  // Active filters
  const [search, setSearch] = useState('')
  const [state, setState] = useState('all')
  const [studentId, setStudentId] = useState('all')
  const [repositoryId, setRepositoryId] = useState('all')
  const [label, setLabel] = useState('all')
  const [timeRange, setTimeRange] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [limit] = useState(15)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Fetch filter metadata
  useEffect(() => {
    let isMounted = true
    async function loadFilterMetadata() {
      try {
        const data = await api.getIssueFilters()
        if (isMounted && data) {
          setFilterOptions({
            students: data.students || [],
            repositories: data.repositories || [],
            labels: data.labels || [],
          })
        }
      } catch (err) {
        console.error('Failed to load issue filter options:', err)
      }
    }
    loadFilterMetadata()
    return () => {
      isMounted = false
    }
  }, [])

  // Fetch Issues
  const fetchIssues = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        limit,
        sort: 'createdAt',
        order: 'desc',
      }
      if (search.trim()) params.search = search.trim()
      if (state !== 'all') params.state = state
      if (studentId !== 'all') params.studentId = studentId
      if (repositoryId !== 'all') params.repositoryId = repositoryId
      if (label !== 'all') params.label = label

      if (timeRange === 'custom') {
        if (startDate) params.startDate = startDate
        if (endDate) params.endDate = endDate
      } else if (timeRange !== 'all') {
        params.timeRange = timeRange
      }

      const res = await api.getIssues(params)
      const items = res?.issues || res?.items || []
      setIssues(items)
      if (res?.kpis) {
        setKpis(res.kpis)
      }
      setTotalCount(res?.totalCount || res?.total || res?.pagination?.totalCount || items.length)
      setTotalPages(res?.pagination?.totalPages || Math.ceil((res?.totalCount || items.length) / limit) || 1)
    } catch (err) {
      console.error('Error fetching issues:', err)
      setError(err.message || 'Failed to load issues.')
    } finally {
      setLoading(false)
    }
  }, [page, limit, search, state, studentId, repositoryId, label, timeRange, startDate, endDate])

  useEffect(() => {
    fetchIssues()
  }, [fetchIssues])

  const toggleRow = (issId) => {
    setExpandedRows((prev) => ({ ...prev, [issId]: !prev[issId] }))
  }

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  const handleResetFilters = () => {
    setSearch('')
    setState('all')
    setStudentId('all')
    setRepositoryId('all')
    setLabel('all')
    setTimeRange('all')
    setStartDate('')
    setEndDate('')
    setPage(1)
  }

  const exportParams = useMemo(() => {
    const p = {}
    if (search.trim()) p.search = search.trim()
    if (state !== 'all') p.state = state
    if (studentId !== 'all') p.studentId = studentId
    if (repositoryId !== 'all') p.repositoryId = repositoryId
    if (label !== 'all') p.label = label
    if (timeRange === 'custom') {
      if (startDate) p.startDate = startDate
      if (endDate) p.endDate = endDate
    } else if (timeRange !== 'all') {
      p.timeRange = timeRange
    }
    return p
  }, [search, state, studentId, repositoryId, label, timeRange, startDate, endDate])

  const hasActiveFilters = search || state !== 'all' || studentId !== 'all' || repositoryId !== 'all' || label !== 'all' || timeRange !== 'all'

  return (
    <div className="flex flex-col gap-6 select-none font-sans max-w-7xl mx-auto px-4 py-6 w-full text-text">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          eyebrow="INCIDENT TELEMETRY & BUG TRACKING"
          title={title}
          subtitle="Monitor reported bugs, architectural design discussions, and task resolutions."
        />
        <div className="flex items-center gap-3 shrink-0">
          <ExportMenu
            label="Export Issues"
            type="issues"
            params={exportParams}
          />
        </div>
      </div>

      {/* KPI Cards (3) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Issues */}
        <GlassCard className="p-4 rounded-xl border border-border bg-surface backdrop-blur-xl relative overflow-hidden group hover:border-[#c8102e]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-text-muted font-bold">Total Issues</span>
            <div className="w-8 h-8 rounded-lg bg-[#c8102e]/10 border border-[#c8102e]/30 flex items-center justify-center text-[#ff4d6a]">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-extrabold text-text font-mono">
              {kpis.total || 0}
            </span>
            <span className="text-[11px] text-text-muted">all time</span>
          </div>
          <div className="w-full bg-surface-2 h-1 mt-3 rounded-full overflow-hidden">
            <div className="bg-[#c8102e] h-full rounded-full" style={{ width: '100%' }} />
          </div>
        </GlassCard>

        {/* Open Issues */}
        <GlassCard className="p-4 rounded-xl border border-border bg-surface backdrop-blur-xl relative overflow-hidden group hover:border-[#34d399]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-text-muted font-bold">Open Issues</span>
            <div className="w-8 h-8 rounded-lg bg-[#34d399]/10 border border-[#34d399]/30 flex items-center justify-center text-[#34d399]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#34d399] font-mono">
              {kpis.open || 0}
            </span>
            <span className="text-[11px] text-text-muted">active bugs & tasks</span>
          </div>
          <div className="w-full bg-surface-2 h-1 mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#34d399] h-full rounded-full transition-all duration-500"
              style={{ width: `${kpis.total ? Math.round((kpis.open / kpis.total) * 100) : 0}%` }}
            />
          </div>
        </GlassCard>

        {/* Closed Issues */}
        <GlassCard className="p-4 rounded-xl border border-border bg-surface backdrop-blur-xl relative overflow-hidden group hover:border-[#a855f7]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-text-muted font-bold">Closed Issues</span>
            <div className="w-8 h-8 rounded-lg bg-[#a855f7]/10 border border-[#a855f7]/30 flex items-center justify-center text-[#c084fc]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#c084fc] font-mono">
              {kpis.closed || 0}
            </span>
            <span className="text-[11px] text-text-muted">resolved</span>
          </div>
          <div className="w-full bg-surface-2 h-1 mt-3 rounded-full overflow-hidden">
            <div
              className="bg-[#a855f7] h-full rounded-full transition-all duration-500"
              style={{ width: `${kpis.total ? Math.round((kpis.closed / kpis.total) * 100) : 0}%` }}
            />
          </div>
        </GlassCard>
      </div>

      {/* Filter Bar */}
      <GlassCard className="p-4 rounded-xl border border-border bg-surface backdrop-blur-xl">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={handleFilterChange(setSearch)}
              placeholder="Search issue title, author, or #..."
              className="w-full pl-10 pr-9 py-2 rounded-lg bg-surface-2 border border-border text-text placeholder:text-text-muted text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(''); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* State Filter */}
          <div className="w-full sm:w-36">
            <select
              value={state}
              onChange={handleFilterChange(setState)}
              className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
            >
              <option value="all">All Issue Statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Student Filter (Faculty/Admin only) */}
          {!isStudent && (
            <div className="w-full sm:w-44">
              <select
                value={studentId}
                onChange={handleFilterChange(setStudentId)}
                className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
              >
                <option value="all">All Students</option>
                {filterOptions.students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.fullName} ({s.githubUsername ? `@${s.githubUsername}` : s.rollNumber || 'ID'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Repository Filter */}
          <div className="w-full sm:w-44">
            <select
              value={repositoryId}
              onChange={handleFilterChange(setRepositoryId)}
              className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
            >
              <option value="all">All Repositories</option>
              {filterOptions.repositories.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name || r.fullName}
                </option>
              ))}
            </select>
          </div>

          {/* Label Filter */}
          {filterOptions.labels.length > 0 && (
            <div className="w-full sm:w-36">
              <select
                value={label}
                onChange={handleFilterChange(setLabel)}
                className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
              >
                <option value="all">All Labels</option>
                {filterOptions.labels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Time Range Filter */}
          <div className="w-full sm:w-36">
            <select
              value={timeRange}
              onChange={handleFilterChange(setTimeRange)}
              className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-[#c8102e] transition-colors"
            >
              {TIME_PRESETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh / Reset buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchIssues}
              disabled={loading}
              title="Refresh issues"
              className="p-2 rounded-lg bg-surface-2 hover:bg-surface-2 border border-border text-text hover:text-text transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#ff4d6a]' : ''}`} />
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-2 border border-border text-text-muted hover:text-text text-xs font-medium transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Custom Date Pickers */}
        {timeRange === 'custom' && (
          <div className="mt-3 pt-3 border-t border-border flex flex-wrap items-center gap-3 text-xs">
            <span className="text-text-muted font-medium">Custom Range:</span>
            <div className="flex items-center gap-2">
              <label className="text-text-muted">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={handleFilterChange(setStartDate)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-[#c8102e]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-text-muted">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={handleFilterChange(setEndDate)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-[#c8102e]"
              />
            </div>
          </div>
        )}
      </GlassCard>

      {/* Counter */}
      <div className="flex items-center justify-between text-xs text-text-muted px-1">
        <span>
          Showing <span className="text-text font-semibold">{issues.length}</span> of{' '}
          <span className="text-text font-semibold">{totalCount}</span> issues
        </span>
        {loading && <span className="text-[#ff4d6a] animate-pulse font-medium">Syncing issue tracker...</span>}
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-[#fb7185]/15 border border-[#fb7185]/30 text-[#fb7185] text-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchIssues}
            className="px-3 py-1 rounded bg-[#fb7185]/20 hover:bg-[#fb7185]/30 text-text text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table Container */}
      <GlassCard className="rounded-xl border border-border bg-surface backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-text-muted font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 font-mono w-20">Issue #</th>
                <th className="py-3.5 px-4">Title & Labels</th>
                <th className="py-3.5 px-4">Student Author</th>
                <th className="py-3.5 px-4">Repository</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Comments</th>
                <th className="py-3.5 px-4">Created Date</th>
                <th className="py-3.5 px-4 text-center w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading && issues.length === 0 ? (
                // Skeleton loading rows
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-6 w-12 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-60 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-surface-2" />
                        <div className="space-y-1">
                          <div className="h-3.5 w-24 bg-surface-2 rounded" />
                          <div className="h-3 w-16 bg-surface-2 rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4"><div className="h-5 w-24 bg-surface-2 rounded-full" /></td>
                    <td className="py-4 px-4"><div className="h-5 w-16 bg-surface-2 rounded-full" /></td>
                    <td className="py-4 px-4 text-center"><div className="h-4 w-8 bg-surface-2 rounded mx-auto" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-28 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-4 bg-surface-2 rounded" /></td>
                  </tr>
                ))
              ) : issues.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center gap-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-[#c8102e]/10 border border-[#c8102e]/30 flex items-center justify-center text-[#ff4d6a]">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <h4 className="text-text font-bold text-sm">No Issues Found</h4>
                      <p className="text-text-muted text-xs text-center leading-relaxed">
                        {hasActiveFilters
                          ? 'No issues matched your active filters. Try adjusting your search query, status, label, or resetting filters.'
                          : 'No issues have been synchronized yet. Issues and bug discussions are automatically tracked from enrolled course repositories.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-2 px-3 py-1.5 rounded-lg bg-[#c8102e]/20 hover:bg-[#c8102e]/30 border border-[#c8102e]/40 text-[#ff4d6a] text-xs font-semibold transition-colors"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                issues.map((issue) => {
                  const issueId = issue._id || issue.githubId || `iss-${issue.number}`
                  const isExpanded = !!expandedRows[issueId]
                  const authorLogin = issue.authorLogin || issue.student?.githubUsername || 'student'
                  const authorName = issue.student?.fullName || authorLogin
                  const authorAvatar = issue.student?.avatarUrl || `https://github.com/${authorLogin}.png`
                  const repoName = issue.repository?.name || 'repository'
                  const isOpen = issue.state === 'open'
                  const issueLabels = issue.labels || []

                  return (
                    <React.Fragment key={issueId}>
                      <tr
                        className={`hover:bg-surface-2 transition-colors cursor-pointer group ${
                          isExpanded ? 'bg-surface-2' : ''
                        }`}
                        onClick={() => toggleRow(issueId)}
                      >
                        {/* Issue # */}
                        <td className="py-3.5 px-4 font-mono">
                          {issue.url ? (
                            <a
                              href={issue.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#ff4d6a] bg-[#c8102e]/10 hover:bg-[#c8102e]/25 border border-[#c8102e]/30 px-2 py-0.5 rounded transition-colors"
                            >
                              <span>#{issue.number}</span>
                              <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:opacity-100" />
                            </a>
                          ) : (
                            <span className="font-mono text-xs font-bold text-text bg-surface-2 border border-border px-2 py-0.5 rounded">
                              #{issue.number}
                            </span>
                          )}
                        </td>

                        {/* Title & Labels */}
                        <td className="py-3.5 px-4 max-w-xs md:max-w-md">
                          <div className="flex flex-col gap-1">
                            <span className="text-text font-medium truncate group-hover:text-text leading-snug">
                              {issue.title}
                            </span>
                            {issueLabels.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {issueLabels.slice(0, 3).map((lbl, lIdx) => (
                                  <span
                                    key={lIdx}
                                    className={`px-1.5 py-0.2 rounded text-[10px] font-medium border ${getLabelClass(lbl)}`}
                                  >
                                    {lbl}
                                  </span>
                                ))}
                                {issueLabels.length > 3 && (
                                  <span className="text-[10px] text-text-muted">
                                    +{issueLabels.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Student Author */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={authorAvatar}
                              alt={authorName}
                              onError={(e) => {
                                e.target.onerror = null
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=2a080d&color=ff4d6a`
                              }}
                              className="w-7 h-7 rounded-full object-cover border border-border shrink-0"
                            />
                            <div className="flex flex-col min-w-0">
                              {issue.student?._id ? (
                                <Link
                                  to={`/faculty/students/${issue.student._id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-text font-medium hover:text-[#ff4d6a] transition-colors truncate"
                                >
                                  {authorName}
                                </Link>
                              ) : (
                                <span className="text-text font-medium truncate">{authorName}</span>
                              )}
                              <a
                                href={`https://github.com/${authorLogin}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] text-text-muted hover:text-text truncate font-mono"
                              >
                                @{authorLogin}
                              </a>
                            </div>
                          </div>
                        </td>

                        {/* Repository */}
                        <td className="py-3.5 px-4">
                          <Link
                            to={issue.repository?._id ? `/repositories/${issue.repository._id}` : `/faculty/repositories`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 text-xs text-text hover:text-text bg-surface-2 hover:bg-surface-2 border border-border px-2.5 py-1 rounded-full transition-colors truncate max-w-[170px]"
                          >
                            <FolderGit2 className="w-3.5 h-3.5 text-[#ff4d6a] shrink-0" />
                            <span className="truncate">{repoName}</span>
                          </Link>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isOpen ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#34d399]/15 border border-[#34d399]/40 text-[#34d399]">
                              <Clock className="w-3 h-3" />
                              Open
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#a855f7]/15 border border-[#a855f7]/40 text-[#c084fc]">
                              <CheckCircle2 className="w-3 h-3" />
                              Closed
                            </span>
                          )}
                        </td>

                        {/* Comments */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-2 border border-border font-mono text-xs text-text">
                            <MessageSquare className="w-3 h-3 text-text-muted" />
                            {issue.commentsCount || 0}
                          </span>
                        </td>

                        {/* Created Date */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="text-text font-medium text-[11px]">
                              {formatAbsoluteDate(issue.createdAt)}
                            </span>
                            <span className="text-[10px] text-text-muted">
                              {formatRelativeTime(issue.createdAt)}
                            </span>
                          </div>
                        </td>

                        {/* Chevron Expand */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            className="p-1 text-text-muted group-hover:text-text transition-colors"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Details Row */}
                      {isExpanded && (
                        <tr className="bg-white/[0.02] border-b border-border">
                          <td colSpan={8} className="py-4 px-6">
                            <div className="p-4 rounded-xl bg-black/50 border border-border space-y-4">
                              {/* Header info */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                                <div className="flex items-center gap-3">
                                  <span className="font-mono text-xs text-[#ff4d6a] font-bold">
                                    Issue #{issue.number}
                                  </span>
                                  <span className="text-text-muted">·</span>
                                  <span className="text-xs text-text font-medium">
                                    Repository: {issue.repository?.fullName || repoName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-xs">
                                  {issueLabels.map((lbl, idx) => (
                                    <span
                                      key={idx}
                                      className={`px-2 py-0.5 rounded text-xs font-medium border ${getLabelClass(lbl)}`}
                                    >
                                      {lbl}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Description & Lifecycle */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                <div className="md:col-span-2 space-y-1">
                                  <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider">
                                    Issue Description
                                  </span>
                                  <p className="text-text text-xs whitespace-pre-wrap leading-relaxed bg-surface-2 p-3 rounded-lg border border-border font-sans">
                                    {issue.body || 'No description provided for this issue.'}
                                  </p>
                                </div>

                                <div className="space-y-3">
                                  <div>
                                    <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider block mb-1">
                                      Lifecycle Telemetry
                                    </span>
                                    <div className="p-3 rounded-lg bg-surface-2 border border-border space-y-1.5 font-mono text-[11px]">
                                      <div className="flex justify-between">
                                        <span className="text-text-muted">Created:</span>
                                        <span className="text-text">{formatAbsoluteDate(issue.createdAt)}</span>
                                      </div>
                                      {!isOpen && (
                                        <div className="flex justify-between">
                                          <span className="text-text-muted">Closed:</span>
                                          <span className="text-[#c084fc] font-semibold">{formatAbsoluteDate(issue.closedAt)}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between">
                                        <span className="text-text-muted">Comments:</span>
                                        <span className="text-text">{issue.commentsCount || 0} comment(s)</span>
                                      </div>
                                    </div>
                                  </div>

                                  {issue.url && (
                                    <a
                                      href={issue.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#c8102e] hover:bg-[#a00c24] text-white text-xs font-semibold transition-colors"
                                    >
                                      <span>View Issue on GitHub</span>
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="py-3.5 px-4 border-t border-border bg-white/[0.02] flex items-center justify-between gap-4 flex-wrap">
            <span className="text-xs text-text-muted">
              Page <span className="font-semibold text-text">{page}</span> of{' '}
              <span className="font-semibold text-text">{totalPages}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-2 border border-border text-text hover:text-text text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              <div className="hidden sm:flex items-center gap-1">
                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                  let pNum = i + 1
                  if (totalPages > 5 && page > 3) {
                    pNum = page - 2 + i
                    if (pNum > totalPages) pNum = totalPages - (4 - i)
                  }
                  if (pNum <= 0) return null
                  const isActive = pNum === page
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPage(pNum)}
                      disabled={loading}
                      className={`w-7 h-7 rounded text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-[#c8102e] text-white shadow-lg shadow-[#c8102e]/30'
                          : 'bg-surface-2 hover:bg-surface-2 text-text-muted hover:text-text border border-border'
                      }`}
                    >
                      {pNum}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
                className="px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-2 border border-border text-text hover:text-text text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  )
}
