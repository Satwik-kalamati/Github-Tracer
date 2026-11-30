import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Activity,
  GitCommit,
  GitPullRequest,
  CircleDot,
  CheckCircle2,
  Flame,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Clock,
  Radio,
  FolderGit2,
  Calendar,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import {
  PageHeader,
  GlassCard,
  Badge,
  ExportMenu,
  Button,
} from '../shared'

const TIME_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '3m', label: 'Last 3 Months' },
]

function formatRelativeTime(dateString) {
  if (!dateString) return '—'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return '—'

  const diffMs = Date.now() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHours = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  })
}

export default function ActivityPage({ role = 'student' }) {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()

  // State
  const [selectedType, setSelectedType] = useState('all')
  const [repositoryId, setRepositoryId] = useState('all')
  const [studentId, setStudentId] = useState('all')
  const [timeRange, setTimeRange] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(20)

  // Live Auto-poll Toggle
  const [isLivePolling, setIsLivePolling] = useState(false)

  // Data
  const [events, setEvents] = useState([])
  const [kpis, setKpis] = useState({
    totalEvents: 0,
    commitEvents: 0,
    prEvents: 0,
    issueEvents: 0,
    reviewEvents: 0,
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalCount: 0,
    totalPages: 1,
  })
  const [filterChoices, setFilterChoices] = useState({
    types: [],
    repositories: [],
    students: [],
  })

  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState(null)

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Fetch filter options
  useEffect(() => {
    api
      .getActivityFilters()
      .then((res) => {
        setFilterChoices({
          types: res?.types || [],
          repositories: res?.repositories || [],
          students: res?.students || [],
        })
      })
      .catch((err) => {
        console.error('Failed to load activity filters:', err)
      })
  }, [])

  // Fetch activity feed
  const fetchActivity = useCallback(
    async (showRefreshIndicator = false) => {
      if (showRefreshIndicator) setIsRefreshing(true)
      else if (!isLivePolling) setIsLoading(true)
      setError(null)

      try {
        const params = {
          type: selectedType !== 'all' ? selectedType : undefined,
          repositoryId: repositoryId !== 'all' ? repositoryId : undefined,
          studentId: studentId !== 'all' ? studentId : undefined,
          timeRange: timeRange !== 'all' ? timeRange : undefined,
          search: debouncedSearch.trim() || undefined,
          page,
          limit,
        }

        const data = await api.getActivityFeed(params)
        setEvents(data?.events || data?.items || [])
        if (data?.kpis) {
          setKpis(data.kpis)
        }
        if (data?.pagination) {
          setPagination(data.pagination)
        }
      } catch (err) {
        console.error('Error fetching activity:', err)
        setError(err.message || 'Unable to load activity feed.')
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [selectedType, repositoryId, studentId, timeRange, debouncedSearch, page, limit, isLivePolling]
  )

  useEffect(() => {
    fetchActivity()
  }, [fetchActivity])

  // Live polling timer (every 15s)
  useEffect(() => {
    if (!isLivePolling) return
    const interval = setInterval(() => {
      fetchActivity(false)
    }, 15000)
    return () => clearInterval(interval)
  }, [isLivePolling, fetchActivity])

  const exportParams = useMemo(() => {
    return {
      type: selectedType !== 'all' ? selectedType : undefined,
      repositoryId: repositoryId !== 'all' ? repositoryId : undefined,
      studentId: studentId !== 'all' ? studentId : undefined,
      timeRange: timeRange !== 'all' ? timeRange : undefined,
      search: debouncedSearch.trim() || undefined,
    }
  }, [selectedType, repositoryId, studentId, timeRange, debouncedSearch])

  const handleResetFilters = () => {
    setSelectedType('all')
    setRepositoryId('all')
    setStudentId('all')
    setTimeRange('all')
    setSearch('')
    setDebouncedSearch('')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-6 select-none font-sans text-text pb-12">
      {/* Page Header */}
      <PageHeader
        eyebrow="CHRONOLOGICAL STREAM"
        title="Activity Feed & Telemetry"
        description="Live unified stream across all code commits, pull requests, issues, and peer code reviews."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            {/* Live stream indicator toggle */}
            <button
              onClick={() => setIsLivePolling((prev) => !prev)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                isLivePolling
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)]'
                  : 'bg-surface-2 border-border text-text-muted hover:text-text'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isLivePolling ? 'animate-pulse text-emerald-400' : ''}`} />
              <span>{isLivePolling ? 'Live Stream: Active (15s)' : 'Enable Live Stream'}</span>
            </button>

            <ExportMenu
              label="Export Activity"
              type="activity"
              params={exportParams}
            />

            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchActivity(true)}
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Events */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Total Events
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums">
              {kpis.totalEvents.toLocaleString()}
            </div>
          </div>
        </GlassCard>

        {/* Commits */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0">
            <GitCommit className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Git Commits
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-purple-300">
              {kpis.commitEvents.toLocaleString()}
            </div>
          </div>
        </GlassCard>

        {/* Pull Requests */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <GitPullRequest className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Pull Requests
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-emerald-300">
              {kpis.prEvents.toLocaleString()}
            </div>
          </div>
        </GlassCard>

        {/* Issues */}
        <GlassCard className="p-4 flex items-center gap-3.5 border border-border">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center shrink-0">
            <CircleDot className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <div className="text-caption uppercase tracking-wider text-text-muted font-mono">
              Tracked Issues
            </div>
            <div className="text-xl sm:text-2xl font-black font-sans text-text tabular-nums text-rose-300">
              {kpis.issueEvents.toLocaleString()}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Type Filter Tabs */}
      <div className="flex items-center gap-2 p-1.5 rounded-xl bg-surface-2 border border-border overflow-x-auto">
        <button
          onClick={() => {
            setSelectedType('all')
            setPage(1)
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            selectedType === 'all'
              ? 'bg-accent text-white shadow-sm'
              : 'text-text-muted hover:text-text hover:bg-surface-2'
          }`}
        >
          <span>All Activity</span>
          <span className="px-1.5 py-0.2 rounded-full bg-surface-2 text-[10px] font-mono text-text-muted">
            {kpis.totalEvents}
          </span>
        </button>

        <button
          onClick={() => {
            setSelectedType('commit')
            setPage(1)
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            selectedType === 'commit'
              ? 'bg-purple-600 text-text shadow-md'
              : 'text-text-muted hover:text-text'
          }`}
        >
          <GitCommit className="w-3.5 h-3.5" />
          <span>Commits</span>
          <span className="px-1.5 py-0.2 rounded-full bg-surface-2 text-[10px] font-mono">
            {kpis.commitEvents}
          </span>
        </button>

        <button
          onClick={() => {
            setSelectedType('pull_request')
            setPage(1)
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            selectedType === 'pull_request'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-text-muted hover:text-text'
          }`}
        >
          <GitPullRequest className="w-3.5 h-3.5" />
          <span>Pull Requests</span>
          <span className="px-1.5 py-0.2 rounded-full bg-surface-2 text-[10px] font-mono">
            {kpis.prEvents}
          </span>
        </button>

        <button
          onClick={() => {
            setSelectedType('issue')
            setPage(1)
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            selectedType === 'issue'
              ? 'bg-rose-600 text-white shadow-md'
              : 'text-text-muted hover:text-text'
          }`}
        >
          <CircleDot className="w-3.5 h-3.5" />
          <span>Issues</span>
          <span className="px-1.5 py-0.2 rounded-full bg-surface-2 text-[10px] font-mono">
            {kpis.issueEvents}
          </span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <GlassCard className="p-4 flex flex-col gap-3 border border-border">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter activity by student name, @username, or commit/PR message..."
              className="w-full h-10 pl-9 pr-8 rounded-[8px] bg-surface-2 border border-border text-text placeholder:text-text-muted text-xs focus:outline-none focus:border-[#ff4d6a]"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Repository Filter */}
            <select
              value={repositoryId}
              onChange={(e) => {
                setRepositoryId(e.target.value)
                setPage(1)
              }}
              className="h-10 px-3 rounded-[8px] bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent cursor-pointer max-w-[190px] truncate"
            >
              <option value="all">All Repositories</option>
              {filterChoices.repositories.map((r) => (
                <option key={r._id} value={r._id} className="bg-surface text-text">
                  {r.name}
                </option>
              ))}
            </select>

            {/* Contributor Filter */}
            <select
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value)
                setPage(1)
              }}
              className="h-10 px-3 rounded-[8px] bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent cursor-pointer max-w-[190px] truncate"
            >
              <option value="all">All Developers</option>
              {filterChoices.students.map((s) => (
                <option key={s._id} value={s._id} className="bg-surface text-text">
                  {s.fullName} (@{s.githubUsername})
                </option>
              ))}
            </select>

            {/* Time Preset */}
            <select
              value={timeRange}
              onChange={(e) => {
                setTimeRange(e.target.value)
                setPage(1)
              }}
              className="h-10 px-3 rounded-[8px] bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent cursor-pointer"
            >
              {TIME_PRESETS.map((t) => (
                <option key={t.value} value={t.value} className="bg-surface text-text">
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filters Summary */}
        {(repositoryId !== 'all' || studentId !== 'all' || timeRange !== 'all' || search.trim()) && (
          <div className="flex items-center gap-2 pt-1 border-t border-border text-xs text-text-muted">
            <span>Active filters:</span>
            {repositoryId !== 'all' && (
              <Badge variant="neutral" className="text-[10px]">
                Repo: {filterChoices.repositories.find((r) => r._id === repositoryId)?.name || 'Filtered'}
              </Badge>
            )}
            {studentId !== 'all' && (
              <Badge variant="neutral" className="text-[10px]">
                Student: {filterChoices.students.find((s) => s._id === studentId)?.fullName || 'Filtered'}
              </Badge>
            )}
            {timeRange !== 'all' && (
              <Badge variant="neutral" className="text-[10px]">
                Range: {TIME_PRESETS.find((t) => t.value === timeRange)?.label}
              </Badge>
            )}
            {search.trim() && (
              <Badge variant="neutral" className="text-[10px]">
                Query: "{search}"
              </Badge>
            )}
            <button
              onClick={handleResetFilters}
              className="ml-auto text-xs text-[#ff4d6a] hover:underline cursor-pointer"
            >
              Reset All
            </button>
          </div>
        )}
      </GlassCard>

      {/* Chronological Live Feed */}
      <GlassCard className="p-6 border border-border">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-surface-2 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-10 text-center text-rose-300 space-y-3">
            <p className="font-semibold">{error}</p>
            <Button variant="secondary" size="sm" onClick={() => fetchActivity()}>
              Retry
            </Button>
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center text-text-muted space-y-3">
            <Activity className="w-10 h-10 mx-auto text-text/30" />
            <p className="text-base font-semibold text-text">No activity events found</p>
            <p className="text-xs text-text-muted max-w-sm mx-auto">
              No Git events match the selected filters. Try broadening your criteria or trigger a repository sync.
            </p>
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-surface-2">
            {events.map((e) => {
              const isCommit = e.type === 'commit'
              const isPR = e.type === 'pull_request'
              const isIssue = e.type === 'issue'
              const isReview = e.type === 'review'

              const iconClass = isCommit
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                : isPR
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : isIssue
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'

              const avatarInitials = (e.student?.fullName || e.student?.name || 'ST')
                .split(' ')
                .map((n) => n[0])
                .join('')
                .substring(0, 2)
                .toUpperCase()

              return (
                <div key={e._id} className="relative group">
                  {/* Timeline icon dot */}
                  <div
                    className={`absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shrink-0 shadow-md ${iconClass}`}
                  >
                    {isCommit ? (
                      <GitCommit className="w-3.5 h-3.5" />
                    ) : isPR ? (
                      <GitPullRequest className="w-3.5 h-3.5" />
                    ) : isIssue ? (
                      <CircleDot className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </div>

                  {/* Event Content Box */}
                  <div className="p-4 rounded-xl bg-surface-2 hover:bg-surface-2 border border-border transition-colors space-y-2">
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {e.student?.avatarUrl ? (
                          <img
                            src={e.student.avatarUrl}
                            alt=""
                            className="w-6 h-6 rounded-full object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-[#c8102e]/40 border border-[#c8102e]/60 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                            {avatarInitials}
                          </div>
                        )}

                        <span className="font-bold text-text text-xs truncate">
                          {e.student?.fullName || e.student?.name || 'Developer'}
                        </span>

                        {e.student?.githubUsername && (
                          <span className="text-[11px] font-mono text-text-muted">
                            @{e.student.githubUsername}
                          </span>
                        )}

                        <span className="text-text-muted text-[11px]">·</span>
                        <span className="text-text-muted text-[11px]">{e.description}</span>
                      </div>

                      {/* Timestamp & Repo Tag */}
                      <div className="flex items-center gap-2 shrink-0">
                        {e.repository && (
                          <span className="px-2 py-0.5 rounded bg-surface-2 border border-border text-[10px] font-mono text-text">
                            {e.repository.name || e.repository.fullName}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3 text-text-muted" />
                          {formatRelativeTime(e.occurredAt)}
                        </span>
                      </div>
                    </div>

                    {/* Title & Reference Pill */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {e.refId && (
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            isCommit
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : isPR
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {e.refId}
                        </span>
                      )}

                      <span className="text-xs font-medium text-text group-hover:text-text transition-colors">
                        {e.title}
                      </span>

                      {e.url && (
                        <a
                          href={e.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-text-muted hover:text-text p-0.5"
                          title="View on GitHub"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Commit stats additions / deletions if present */}
                    {isCommit && (e.metadata?.additions > 0 || e.metadata?.deletions > 0) && (
                      <div className="flex items-center gap-2 pt-1 font-mono text-[10px]">
                        <span className="text-emerald-400">+{e.metadata.additions}</span>
                        <span className="text-rose-400">-{e.metadata.deletions}</span>
                        {e.metadata.branch && (
                          <span className="text-text-muted">branch: {e.metadata.branch}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-border text-xs text-text-muted">
            <div>
              Showing{' '}
              <span className="font-bold text-text">
                {(pagination.page - 1) * pagination.limit + 1}
              </span>{' '}
              to{' '}
              <span className="font-bold text-text">
                {Math.min(pagination.page * pagination.limit, pagination.totalCount)}
              </span>{' '}
              of <span className="font-bold text-text">{pagination.totalCount}</span> events
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || isLoading}
                className="h-8 px-2.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </Button>
              <span className="font-mono text-text px-2">
                {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages || isLoading}
                className="h-8 px-2.5"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  )
}
