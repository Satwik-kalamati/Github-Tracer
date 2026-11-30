import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FolderKanban,
  Plus,
  Search,
  Star,
  GitFork,
  GitCommit,
  GitPullRequest,
  AlertCircle,
  Users,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Shield,
  Layers,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import {
  PageHeader,
  GlassCard,
  Badge,
  Toggle,
  ExportMenu,
} from '../shared'
import TrackNewRepositoryModal from '../repositories/TrackNewRepositoryModal'
import UntrackConfirmModal from '../repositories/UntrackConfirmModal'

const LANGUAGE_BADGES = {
  JavaScript: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  TypeScript: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  Python: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  Java: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  'C++': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  C: 'bg-gray-500/20 text-gray-300 border-gray-500/40',
  HTML: 'bg-red-500/20 text-red-300 border-red-500/40',
  CSS: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  Go: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  Rust: 'bg-amber-600/20 text-amber-300 border-amber-600/40',
  PHP: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  Unknown: 'bg-surface-2 text-text-muted border-border',
}

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Never'
  const date = new Date(dateInput)
  const now = new Date()
  const diffSec = Math.floor((now - date) / 1000)

  if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

export default function RepositoriesPage({ role: propRole, notify }) {
  const { role: authRole } = useAuth()
  const role = propRole || authRole || 'student'
  const isStudent = role === 'student'
  const navigate = useNavigate()

  const [repositories, setRepositories] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [search, setSearch] = useState('')
  const [languageFilter, setLanguageFilter] = useState('All')

  // Modals & Actions
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false)
  const [untrackTarget, setUntrackTarget] = useState(null)
  const [untracking, setUntracking] = useState(false)
  const [syncingId, setSyncingId] = useState(null)

  const fetchRepositories = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listRepositories({
        search: search.trim() || undefined,
        language: languageFilter !== 'All' ? languageFilter : undefined,
        page,
        limit: 10,
      })

      const rawItems = res?.items || res?.repositories || []
      setRepositories(rawItems)
      setTotalPages(res?.pagination?.totalPages || Math.ceil((res?.total || rawItems.length) / 10) || 1)
      setTotalCount(res?.total || res?.totalCount || res?.pagination?.totalCount || rawItems.length)
    } catch (err) {
      console.error('Failed to load repositories:', err)
      setError(err.message || 'Unable to load repositories.')
    } finally {
      setLoading(false)
    }
  }, [search, languageFilter, page])

  useEffect(() => {
    fetchRepositories()
  }, [fetchRepositories])

  // Single repo re-sync action
  const handleSyncRepo = async (repo) => {
    const rId = repo.id || repo._id
    if (!rId) return
    setSyncingId(rId)
    try {
      await api.syncRepository(rId)
      notify?.(`Sync job queued for ${repo.fullName || repo.name}`)
      fetchRepositories()
    } catch (err) {
      notify?.(`Sync failed: ${err.message}`)
    } finally {
      setSyncingId(null)
    }
  }

  // Untrack repository action
  const handleUntrackConfirm = async () => {
    if (!untrackTarget) return
    const rId = untrackTarget.id || untrackTarget._id
    setUntracking(true)
    try {
      await api.untrackRepository(rId)
      notify?.(`Repository '${untrackTarget.fullName || untrackTarget.name}' has been untracked.`)
      setUntrackTarget(null)
      fetchRepositories()
    } catch (err) {
      notify?.(`Untrack failed: ${err.message}`)
    } finally {
      setUntracking(false)
    }
  }

  // Student toggle repository inclusion
  const handleToggleSelection = async (repo, checked) => {
    try {
      const res = await api.updateRepositorySelection(repo.id || repo._id, checked)
      notify?.(res.message || 'Repository telemetry updated.')
      fetchRepositories()
    } catch (err) {
      notify?.(`Update failed: ${err.message}`)
    }
  }

  const languages = ['All', 'TypeScript', 'JavaScript', 'Python', 'Java', 'C++', 'Go', 'HTML']

  // ==========================================
  // STUDENT VIEW: "My Repositories"
  // ==========================================
  if (isStudent) {
    return (
      <div className="flex flex-col gap-6 select-none font-sans pb-10">
        <PageHeader
          eyebrow="STUDENT CODEBASES"
          title="My Repositories"
          description="Select repositories to include in your campus telemetry and developer profile. Private repos remain unindexed."
          action={
            <ExportMenu
              label="Export Repositories"
              type="repositories"
              params={{ search }}
            />
          }
        />

        {/* Search & Filter Chips */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search your repositories…"
              className="w-full bg-surface-2 border border-border rounded-[8px] pl-10 pr-4 py-2 text-xs text-text placeholder:text-text-muted focus:outline-none focus:border-[#c8102e]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] uppercase tracking-wider text-text-muted font-bold shrink-0">
              Language:
            </span>
            {languages.map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  setLanguageFilter(lang)
                  setPage(1)
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${languageFilter === lang
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-surface-2 text-text border border-border hover:border-border/80'
                  }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Repositories Card Grid with Toggles */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 rounded-xl bg-surface-2" />
            ))}
          </div>
        ) : repositories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {repositories.map((repo) => {
              const lang = repo.primaryLanguage || repo.language || 'Unknown'
              const badgeClass = LANGUAGE_BADGES[lang] || LANGUAGE_BADGES.Unknown

              return (
                <GlassCard
                  key={repo.id || repo._id}
                  hoverable
                  className="p-5 flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Link
                        to={`/student/repositories/${repo.id || repo._id}`}
                        className="font-semibold text-lg text-text hover:text-[#ff4d6a] transition-colors line-clamp-1"
                      >
                        {repo.name}
                      </Link>
                      <Badge size="sm" variant={repo.visibility === 'public' ? 'neutral' : 'accent'}>
                        {repo.visibility || 'public'}
                      </Badge>
                    </div>

                    <p className="text-sm font-normal text-text/[0.78] line-clamp-2 leading-[1.6] mb-4">
                      {repo.description || 'No description provided for this campus repository.'}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-text-muted pt-3 border-t border-border">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${badgeClass}`}>
                          {lang}
                        </span>

                        <span className="flex items-center gap-1 font-mono text-[11px] text-text-muted">
                          <Star className="w-3.5 h-3.5 text-[#fbbf24]" />
                          <span>{repo.stars || repo.stargazersCount || 0}</span>
                        </span>

                        <span className="flex items-center gap-1 font-mono text-[11px] text-text-muted">
                          <GitFork className="w-3.5 h-3.5 text-sky-400" />
                          <span>{repo.forks || repo.forksCount || 0}</span>
                        </span>
                      </div>

                      <Toggle
                        checked={Boolean(repo.selected ?? repo.isTracking)}
                        ariaLabel={`Include ${repo.name} in telemetry`}
                        onChange={(checked) => handleToggleSelection(repo, checked)}
                      />
                    </div>
                  </div>
                </GlassCard>
              )
            })}
          </div>
        ) : (
          <GlassCard className="py-16 text-center text-text-muted text-sm">
            No repositories found matching current query.
          </GlassCard>
        )}
      </div>
    )
  }

  // ==========================================
  // STAFF / FACULTY / ADMIN VIEW: "Tracked Repositories"
  // ==========================================
  return (
    <div className="flex flex-col gap-6 select-none font-sans pb-10">
      {/* Header */}
      <PageHeader
        eyebrow="COURSE CODEBASE & COHORT REPOSITORIES"
        title="Tracked Repositories"
        description="Monitor course repositories, codebases, commits, and student engagement via GitHub REST API."
        action={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsTrackModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[8px] bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] text-white font-bold text-xs whitespace-nowrap hover:brightness-110 transition-all shadow-lg shadow-[#c8102e]/30 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Track New Repository</span>
            </button>

            <ExportMenu
              label="Export Repositories"
              type="repositories"
              params={{ search, language: languageFilter !== 'All' ? languageFilter : undefined }}
            />
          </div>
        }
      />

      {/* Search & Statistics Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search repository by name, organization, or language..."
            className="w-full bg-surface-2 border border-border rounded-[8px] pl-10 pr-4 py-2.5 text-xs text-text placeholder:text-text-muted focus:outline-none focus:border-[#c8102e]"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-full bg-surface-2 border border-border text-xs font-mono text-text-muted">
            Tracking <strong className="text-text font-bold">{totalCount}</strong> GitHub repositories
          </span>
        </div>
      </div>

      {/* Language Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[11px] uppercase tracking-wider text-text-muted font-bold shrink-0">
          Filter Language:
        </span>
        {languages.map((lang) => (
          <button
            key={lang}
            onClick={() => {
              setLanguageFilter(lang)
              setPage(1)
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${languageFilter === lang
              ? 'bg-accent text-white shadow-sm'
              : 'bg-surface-2 text-text border border-border hover:border-border/80'
              }`}
          >
            {lang}
          </button>
        ))}
      </div>

      {/* Main Tracked Repositories Table */}
      <GlassCard className="p-6">
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs font-sans">
            <thead>
              <tr className="bg-surface-2/70 border-b border-border text-text-muted font-mono uppercase text-[11px] tracking-wider">
                <th className="py-2.5 px-3">REPOSITORY NAME</th>
                <th className="py-2.5 px-3">LANGUAGE</th>
                <th className="py-2.5 px-3 text-center">STARS / FORKS</th>
                <th className="py-2.5 px-3 text-center">OPEN ISSUES</th>
                <th className="py-2.5 px-3 text-center">COMMITS</th>
                <th className="py-2.5 px-3 text-center">PRS</th>
                <th className="py-2.5 px-3 text-center">CONTRIBUTORS</th>
                <th className="py-2.5 px-3 text-center">LAST SYNCED</th>
                <th className="py-2.5 px-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono bg-surface">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-text-muted font-sans">
                    Loading tracked repositories telemetry...
                  </td>
                </tr>
              ) : repositories && repositories.length > 0 ? (
                repositories.map((repo) => {
                  const lang = repo.primaryLanguage || repo.language || 'Unknown'
                  const badgeClass = LANGUAGE_BADGES[lang] || LANGUAGE_BADGES.Unknown
                  const isSyncing = syncingId === (repo.id || repo._id)
                  const detailPath = role === 'faculty' || role === 'admin'
                    ? `/faculty/repositories/${repo.id || repo._id}`
                    : `/repositories/${repo.id || repo._id}`

                  return (
                    <tr
                      key={repo.id || repo._id}
                      className="hover:bg-surface-2 transition-colors text-text"
                    >
                      {/* Repository Name & truncated description */}
                      <td className="py-3 px-3 font-sans max-w-xs">
                        <Link
                          to={detailPath}
                          className="font-bold text-sm text-text hover:text-accent transition-colors flex items-center gap-1.5"
                        >
                          <span className="truncate">{repo.fullName || repo.name}</span>
                          <ExternalLink className="w-3 h-3 text-text-muted shrink-0" />
                        </Link>
                        {repo.description ? (
                          <p className="text-[11px] text-text-muted truncate mt-0.5 font-sans">
                            {repo.description}
                          </p>
                        ) : null}
                      </td>

                      {/* Language Badge */}
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${badgeClass}`}>
                          {lang}
                        </span>
                      </td>

                      {/* Stars / Forks */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-2 text-text">
                          <span className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400" />
                            <span>{repo.stars || repo.stargazersCount || 0}</span>
                          </span>
                          <span className="text-text/30">•</span>
                          <span className="flex items-center gap-1">
                            <GitFork className="w-3 h-3 text-sky-400" />
                            <span>{repo.forks || repo.forksCount || 0}</span>
                          </span>
                        </div>
                      </td>

                      {/* Open Issues */}
                      <td className="py-3 px-3 text-center">
                        <span className="text-amber-400 font-bold">
                          {repo.openIssues || repo.openIssuesCount || 0}
                        </span>
                      </td>

                      {/* Commits */}
                      <td className="py-3 px-3 text-center">
                        <Link
                          to={`/commits?repository=${encodeURIComponent(repo.name || repo.fullName)}`}
                          className="text-text font-bold hover:text-[#ff4d6a] hover:underline"
                        >
                          {repo.commitCount || 0}
                        </Link>
                      </td>

                      {/* PRs */}
                      <td className="py-3 px-3 text-center text-emerald-400 font-bold">
                        {repo.prCount || 0}
                      </td>

                      {/* Contributors */}
                      <td className="py-3 px-3 text-center text-text">
                        {repo.contributorCount || 1}
                      </td>

                      {/* Last Synced */}
                      <td className="py-3 px-3 text-center text-text-muted text-[11px]">
                        {formatRelativeTime(repo.lastSyncedAt || repo.updatedAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSyncRepo(repo)}
                            disabled={isSyncing}
                            title="Re-sync repository from GitHub"
                            className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2 text-text-muted hover:text-text transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setUntrackTarget(repo)}
                            title="Untrack repository"
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-text-muted font-sans">
                    No tracked repositories found. Click "Track New Repository" to enroll your first codebase.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-text-muted">
            <div>
              Showing <span className="text-text font-semibold">{(page - 1) * 10 + 1}</span> to{' '}
              <span className="text-text font-semibold">{Math.min(page * 10, totalCount)}</span> of{' '}
              <span className="text-text font-semibold">{totalCount}</span> repositories
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2 text-text disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-text">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2 text-text disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Track New Repository Modal */}
      <TrackNewRepositoryModal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
        notify={notify}
        onRepoTracked={fetchRepositories}
      />

      {/* Untrack Confirmation Dialog */}
      <UntrackConfirmModal
        isOpen={Boolean(untrackTarget)}
        onClose={() => setUntrackTarget(null)}
        onConfirm={handleUntrackConfirm}
        repoName={untrackTarget?.fullName || untrackTarget?.name}
        loading={untracking}
      />
    </div>
  )
}
