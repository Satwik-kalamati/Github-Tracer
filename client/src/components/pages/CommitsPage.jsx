import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  GitCommit,
  GitBranch,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
  Calendar,
  User,
  FolderGit2,
  X,
  FileCode,
  Plus,
  Minus,
  CheckCircle2,
  Clock,
  ArrowUpRight,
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
    second: '2-digit',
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

export default function CommitsPage({ role: propRole, title = 'Git Commits Log', notify }) {
  const { session } = useAuth()
  const userRole = propRole || session?.user?.role || 'faculty'
  const isStudent = userRole === 'student'

  const [commits, setCommits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filter options
  const [filterOptions, setFilterOptions] = useState({ students: [], repositories: [] })

  // Active filters
  const [search, setSearch] = useState('')
  const [studentId, setStudentId] = useState('all')
  const [repositoryId, setRepositoryId] = useState('all')
  const [timeRange, setTimeRange] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [branch, setBranch] = useState('all')

  // Pagination
  const [page, setPage] = useState(1)
  const [limit] = useState(15)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Commit Detail Modal
  const [activeCommit, setActiveCommit] = useState(null)

  // Fetch filter choices (students, repositories)
  useEffect(() => {
    let isMounted = true
    async function loadFilterMetadata() {
      try {
        const data = await api.getCommitFilters()
        if (isMounted && data) {
          setFilterOptions({
            students: data.students || [],
            repositories: data.repositories || [],
          })
        }
      } catch (err) {
        console.error('Failed to load commit filter options:', err)
      }
    }
    loadFilterMetadata()
    return () => {
      isMounted = false
    }
  }, [])

  // Fetch Commits
  const fetchCommits = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        limit,
        sort: 'committedDate',
        order: 'desc',
      }
      if (search.trim()) params.search = search.trim()
      if (studentId !== 'all') params.studentId = studentId
      if (repositoryId !== 'all') params.repositoryId = repositoryId
      if (branch !== 'all') params.branch = branch

      if (timeRange === 'custom') {
        if (startDate) params.startDate = startDate
        if (endDate) params.endDate = endDate
      } else if (timeRange !== 'all') {
        params.timeRange = timeRange
      }

      const res = await api.getCommits(params)
      const items = res?.commits || res?.items || []
      setCommits(items)
      setTotalCount(res?.totalCount || res?.total || res?.pagination?.totalCount || items.length)
      setTotalPages(res?.pagination?.totalPages || Math.ceil((res?.totalCount || items.length) / limit) || 1)
    } catch (err) {
      console.error('Error fetching commits:', err)
      setError(err.message || 'Failed to load commits log.')
    } finally {
      setLoading(false)
    }
  }, [page, limit, search, studentId, repositoryId, timeRange, startDate, endDate, branch])

  useEffect(() => {
    fetchCommits()
  }, [fetchCommits])

  // Reset pagination on filter change
  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  const handleResetFilters = () => {
    setSearch('')
    setStudentId('all')
    setRepositoryId('all')
    setTimeRange('all')
    setStartDate('')
    setEndDate('')
    setBranch('all')
    setPage(1)
  }

  const exportParams = useMemo(() => {
    const p = {}
    if (search.trim()) p.search = search.trim()
    if (studentId !== 'all') p.studentId = studentId
    if (repositoryId !== 'all') p.repositoryId = repositoryId
    if (branch !== 'all') p.branch = branch
    if (timeRange === 'custom') {
      if (startDate) p.startDate = startDate
      if (endDate) p.endDate = endDate
    } else if (timeRange !== 'all') {
      p.timeRange = timeRange
    }
    return p
  }, [search, studentId, repositoryId, branch, timeRange, startDate, endDate])

  const hasActiveFilters = search || studentId !== 'all' || repositoryId !== 'all' || timeRange !== 'all' || branch !== 'all'

  return (
    <div className="flex flex-col gap-6 select-none font-sans max-w-7xl mx-auto px-4 py-6 w-full text-text">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <PageHeader
          eyebrow="AUDIT TRAIL & REVISION LOG"
          title={title}
          subtitle="Inspect individual commits, code additions, author associations, and repository branches."
        />
        <div className="flex items-center gap-3 shrink-0">
          <ExportMenu
            label="Export Commits"
            type="commits"
            params={exportParams}
          />
        </div>
      </div>

      {/* Filter Bar */}
      <GlassCard className="p-4 rounded-xl border border-border bg-surface">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={handleFilterChange(setSearch)}
              placeholder="Search commit message, SHA, author..."
              className="w-full pl-10 pr-9 py-2 rounded-lg bg-surface-2 border border-border text-text placeholder:text-text-muted text-xs font-medium focus:outline-none focus:border-accent transition-colors"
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

          {/* Student Filter (Staff/Faculty/Admin only) */}
          {!isStudent && (
            <div className="w-full sm:w-48">
              <select
                value={studentId}
                onChange={handleFilterChange(setStudentId)}
                className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-accent transition-colors"
              >
                <option value="all" className="bg-surface text-text">All Students</option>
                {filterOptions.students.map((s) => (
                  <option key={s._id} value={s._id} className="bg-surface text-text">
                    {s.fullName} ({s.githubUsername ? `@${s.githubUsername}` : s.rollNumber || 'ID'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Repository Filter */}
          <div className="w-full sm:w-48">
            <select
              value={repositoryId}
              onChange={handleFilterChange(setRepositoryId)}
              className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-accent transition-colors"
            >
              <option value="all" className="bg-surface text-text">All Repositories</option>
              {filterOptions.repositories.map((r) => (
                <option key={r._id} value={r._id} className="bg-surface text-text">
                  {r.name || r.fullName}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Filter */}
          <div className="w-full sm:w-36">
            <select
              value={timeRange}
              onChange={handleFilterChange(setTimeRange)}
              className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border text-text text-xs font-medium focus:outline-none focus:border-accent transition-colors"
            >
              {TIME_PRESETS.map((t) => (
                <option key={t.value} value={t.value} className="bg-surface text-text">
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh / Reset buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCommits}
              disabled={loading}
              title="Refresh commits"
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

        {/* Custom Date Pickers when 'custom' is selected */}
        {timeRange === 'custom' && (
          <div className="mt-3 pt-3 border-t border-border flex flex-wrap items-center gap-3 text-xs">
            <span className="text-text-muted font-medium">Custom Range:</span>
            <div className="flex items-center gap-2">
              <label className="text-text-muted">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={handleFilterChange(setStartDate)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-text-muted">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={handleFilterChange(setEndDate)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border text-text text-xs focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        )}
      </GlassCard>

      {/* Showing count indicator */}
      <div className="flex items-center justify-between text-xs text-text-muted px-1">
        <span>
          Showing <span className="text-text font-semibold">{commits.length}</span> of{' '}
          <span className="text-text font-semibold">{totalCount}</span> commits
        </span>
        {loading && <span className="text-accent animate-pulse font-medium">Syncing commit feed...</span>}
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <X className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchCommits}
            className="px-3 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-text text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table Container */}
      <GlassCard className="rounded-xl border border-border bg-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2/70 text-text-muted font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 font-mono">SHA</th>
                <th className="py-3.5 px-4">Commit Message</th>
                <th className="py-3.5 px-4">Student / Author</th>
                <th className="py-3.5 px-4">Repository</th>
                <th className="py-3.5 px-4 font-mono">Branch</th>
                <th className="py-3.5 px-4">Committed At</th>
                <th className="py-3.5 px-4 text-right">Add / Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && commits.length === 0 ? (
                // Skeleton loading rows
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-6 w-16 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-64 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-surface-2" />
                        <div className="space-y-1">
                          <div className="h-3.5 w-24 bg-surface-2 rounded" />
                          <div className="h-3 w-16 bg-surface-2 rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4"><div className="h-5 w-28 bg-surface-2 rounded-full" /></td>
                    <td className="py-4 px-4"><div className="h-5 w-16 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-32 bg-surface-2 rounded" /></td>
                    <td className="py-4 px-4 text-right"><div className="h-5 w-20 bg-surface-2 rounded ml-auto" /></td>
                  </tr>
                ))
              ) : commits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center gap-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-[#c8102e]/10 border border-[#c8102e]/30 flex items-center justify-center text-[#ff4d6a]">
                        <GitCommit className="w-6 h-6" />
                      </div>
                      <h4 className="text-text font-bold text-sm">No Commits Found</h4>
                      <p className="text-text-muted text-xs text-center leading-relaxed">
                        {hasActiveFilters
                          ? 'No commits matched your active search or filters. Try adjusting your search query, selecting All Time, or resetting filters.'
                          : 'No commits have been synchronized yet. Sync tracked repositories or register students to begin streaming git activity.'}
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
                commits.map((commit) => {
                  const shaShort = commit.sha ? commit.sha.substring(0, 7) : '0000000'
                  const commitUrl = commit.url || (commit.repositoryId?.fullName ? `https://github.com/${commit.repositoryId.fullName}/commit/${commit.sha}` : null)
                  const authorLogin = commit.authorLogin || commit.studentId?.githubUsername || 'author'
                  const authorName = commit.studentId?.fullName || commit.authorName || authorLogin
                  const authorAvatar = commit.studentId?.avatarUrl || commit.authorAvatar || `https://github.com/${authorLogin}.png`
                  const repoName = commit.repositoryId?.name || commit.repositoryName || 'repository'
                  const repoFullName = commit.repositoryId?.fullName || commit.repositoryName || repoName
                  const branchName = commit.branch || commit.repositoryId?.defaultBranch || 'main'
                  const rawMessage = commit.message || 'No commit message'
                  const firstLine = rawMessage.split('\n')[0]
                  const hasMoreLines = rawMessage.trim().length > firstLine.length

                  return (
                    <tr
                      key={commit._id || commit.sha}
                      className="hover:bg-surface-2 transition-colors group cursor-pointer"
                      onClick={() => setActiveCommit(commit)}
                    >
                      {/* SHA */}
                      <td className="py-3 px-4 font-mono">
                        {commitUrl ? (
                          <a
                            href={commitUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#ff4d6a] bg-[#c8102e]/10 hover:bg-[#c8102e]/25 border border-[#c8102e]/30 px-2 py-0.5 rounded transition-colors"
                          >
                            <span>{shaShort}</span>
                            <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:opacity-100" />
                          </a>
                        ) : (
                          <span className="font-mono text-xs font-semibold text-text bg-surface-2 border border-border px-2 py-0.5 rounded">
                            {shaShort}
                          </span>
                        )}
                      </td>

                      {/* Commit Message */}
                      <td className="py-3 px-4 max-w-xs md:max-w-md">
                        <div className="flex items-center gap-1.5">
                          <span className="text-text/95 font-medium truncate group-hover:text-text">
                            {firstLine}
                          </span>
                          {hasMoreLines && (
                            <span className="shrink-0 text-[10px] text-text-muted bg-surface-2 px-1.5 py-0.2 rounded">
                              +more
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Student / Author */}
                      <td className="py-3 px-4">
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
                            <span className="text-text font-medium truncate leading-tight">
                              {authorName}
                            </span>
                            <span className="text-[11px] text-text-muted truncate font-mono">
                              @{authorLogin}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Repository */}
                      <td className="py-3 px-4">
                        <Link
                          to={commit.repositoryId?._id ? `/repositories/${commit.repositoryId._id}` : `/faculty/repositories`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-text hover:text-text bg-surface-2 hover:bg-surface-2 border border-border px-2.5 py-1 rounded-full transition-colors truncate max-w-[180px]"
                        >
                          <FolderGit2 className="w-3 h-3 text-[#ff4d6a] shrink-0" />
                          <span className="truncate">{repoName}</span>
                        </Link>
                      </td>

                      {/* Branch */}
                      <td className="py-3 px-4 font-mono">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-text-muted bg-surface-2 border border-border px-2 py-0.5 rounded">
                          <GitBranch className="w-3 h-3 text-text-muted shrink-0" />
                          <span className="truncate max-w-[120px]">{branchName}</span>
                        </span>
                      </td>

                      {/* Committed At */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-text font-medium text-[11px]">
                            {formatAbsoluteDate(commit.committedDate)}
                          </span>
                          <span className="text-[10px] text-text-muted">
                            {formatRelativeTime(commit.committedDate)}
                          </span>
                        </div>
                      </td>

                      {/* Additions / Deletions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 font-mono text-[11px]">
                          <span className="inline-flex items-center gap-0.5 text-[#34d399] bg-[#34d399]/10 border border-[#34d399]/30 px-1.5 py-0.5 rounded font-semibold">
                            <Plus className="w-2.5 h-2.5" />
                            {commit.additions || 0}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#fb7185] bg-[#fb7185]/10 border border-[#fb7185]/30 px-1.5 py-0.5 rounded font-semibold">
                            <Minus className="w-2.5 h-2.5" />
                            {commit.deletions || 0}
                          </span>
                        </div>
                      </td>
                    </tr>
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

      {/* Commit Detail Modal */}
      {activeCommit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl bg-surface border border-border rounded-2xl shadow-2xl p-6 text-text space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#c8102e]/20 border border-[#c8102e]/40 flex items-center justify-center text-[#ff4d6a]">
                  <GitCommit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-wide">Commit Details</h3>
                  <span className="font-mono text-xs text-[#ff4d6a]">
                    {activeCommit.sha ? activeCommit.sha.substring(0, 12) : ''}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveCommit(null)}
                className="p-1 rounded-lg hover:bg-surface-2 text-text-muted hover:text-text transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Commit Message Box */}
            <div className="p-4 rounded-xl bg-black/50 border border-border">
              <h4 className="text-xs uppercase text-text-muted font-semibold mb-1">Message</h4>
              <p className="text-sm font-medium whitespace-pre-wrap text-text/95 leading-relaxed">
                {activeCommit.message}
              </p>
            </div>

            {/* Commit Meta Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-surface-2 border border-border">
                <span className="text-text-muted block mb-1">Author</span>
                <span className="font-semibold text-text">
                  {activeCommit.studentId?.fullName || activeCommit.authorName || activeCommit.authorLogin}
                </span>
                <span className="text-text-muted block font-mono">@{activeCommit.authorLogin || activeCommit.studentId?.githubUsername}</span>
              </div>

              <div className="p-3 rounded-lg bg-surface-2 border border-border">
                <span className="text-text-muted block mb-1">Repository</span>
                <span className="font-semibold text-text">
                  {activeCommit.repositoryId?.fullName || activeCommit.repositoryName}
                </span>
                <span className="text-text-muted block font-mono">Branch: {activeCommit.branch || 'main'}</span>
              </div>

              <div className="p-3 rounded-lg bg-surface-2 border border-border">
                <span className="text-text-muted block mb-1">Committed At</span>
                <span className="font-medium text-text">{formatAbsoluteDate(activeCommit.committedDate)}</span>
                <span className="text-text-muted block">{formatRelativeTime(activeCommit.committedDate)}</span>
              </div>

              <div className="p-3 rounded-lg bg-surface-2 border border-border">
                <span className="text-text-muted block mb-1">Code Changes</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[#34d399] font-mono font-semibold">+{activeCommit.additions || 0} additions</span>
                  <span className="text-[#fb7185] font-mono font-semibold">-{activeCommit.deletions || 0} deletions</span>
                </div>
              </div>
            </div>

            {/* External Links */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-border">
              {activeCommit.url && (
                <a
                  href={activeCommit.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#c8102e] hover:bg-[#a00c24] text-white text-xs font-semibold transition-colors"
                >
                  <span>View on GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveCommit(null)}
                className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-2 text-text text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
