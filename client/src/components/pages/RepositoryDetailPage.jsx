import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  GitCommit,
  GitPullRequest,
  AlertCircle,
  Users,
  Star,
  GitFork,
  RefreshCw,
  Clock,
  Layers,
  FolderKanban,
  CheckCircle2,
} from 'lucide-react'
import { api } from '../../services/api'
import {
  PageHeader,
  GlassCard,
  Badge,
  KpiCard,
} from '../shared'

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

export default function RepositoryDetailPage({ role: propRole, notify }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSyncing, setIsSyncing] = useState(false)

  const loadDetails = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getRepositoryDetails(id)
      setData(res)
    } catch (err) {
      console.error('Failed to load repository detail:', err)
      setError(err.message || 'Unable to load repository dossier.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) loadDetails()
  }, [id])

  const handleSync = async () => {
    if (!id) return
    setIsSyncing(true)
    try {
      await api.syncRepository(id)
      notify?.('Repository synchronization dispatched.')
      loadDetails()
    } catch (err) {
      notify?.(`Sync failed: ${err.message}`)
    } finally {
      setIsSyncing(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="flex flex-col gap-6 animate-pulse select-none pb-10">
        <div className="h-28 rounded-xl bg-surface-2" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-surface-2" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-surface-2" />
      </div>
    )
  }

  const repo = data?.repository || {}
  const commits = data?.commits || []
  const pullRequests = data?.pullRequests || []
  const issues = data?.issues || []
  const contributors = data?.contributors || []

  return (
    <div className="flex flex-col gap-6 select-none font-sans pb-10">
      {/* Header */}
      <PageHeader
        eyebrow="REPOSITORY TELEMETRY DOSSIER"
        title={repo.fullName || repo.name || 'Repository Overview'}
        description={repo.description || 'Full GitHub activity tracking, commits log, and contributor metrics.'}
        action={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[8px] bg-surface-2 hover:bg-surface-2 text-text border border-border text-text font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[8px] bg-surface-2 hover:bg-surface-2 text-text border border-border text-text font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Re-sync'}</span>
            </button>

            <a
              href={repo.htmlUrl || `https://github.com/${repo.fullName}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[8px] bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] text-white font-bold text-xs hover:brightness-110 transition-all shadow-md cursor-pointer"
            >
              <span>View on GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        }
      />

      {/* 6 KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <KpiCard
          label="Commits"
          value={repo.commitCount || commits.length}
          unit="Pushed"
          icon={GitCommit}
          trend={[5, 10, 15, 20, 25, repo.commitCount || commits.length]}
        />
        <KpiCard
          label="Pull Requests"
          value={repo.prCount || pullRequests.length}
          unit="PRs"
          icon={GitPullRequest}
          trend={[1, 2, 4, 6, 8, repo.prCount || pullRequests.length]}
        />
        <KpiCard
          label="Open Issues"
          value={repo.openIssues || repo.openIssuesCount || issues.length}
          unit="Issues"
          icon={AlertCircle}
          trend={[1, 2, 3, 2, 4, repo.openIssues || issues.length]}
        />
        <KpiCard
          label="Contributors"
          value={repo.contributorCount || contributors.length}
          unit="Authors"
          icon={Users}
          trend={[1, 2, 3, 4, 4, repo.contributorCount || contributors.length]}
        />
        <KpiCard
          label="Stars"
          value={repo.stars || repo.stargazersCount || 0}
          unit="Stargazers"
          icon={Star}
          trend={[0, 2, 5, 8, 10, repo.stars || 0]}
        />
        <KpiCard
          label="Forks"
          value={repo.forks || repo.forksCount || 0}
          unit="Forks"
          icon={GitFork}
          trend={[0, 1, 1, 2, 3, repo.forks || 0]}
        />
      </div>

      {/* Contributors & Language Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contributors List */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#ff4d6a]" />
              <h3 className="text-base font-bold text-text tracking-tight">Active Contributors</h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{contributors.length} active</span>
          </div>

          <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
            {contributors && contributors.length > 0 ? (
              contributors.map((c) => (
                <div
                  key={c.authorLogin}
                  className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={c.avatarUrl}
                      alt={c.authorLogin}
                      className="w-8 h-8 rounded-full border border-border"
                      onError={(e) => {
                        e.target.src = 'https://github.com/identicons/user.png'
                      }}
                    />
                    <div>
                      <a
                        href={`https://github.com/${c.authorLogin}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-text hover:text-[#ff4d6a] transition-colors"
                      >
                        @{c.authorLogin}
                      </a>
                      <div className="text-[10px] text-text-muted font-mono">
                        +{c.additions} / -{c.deletions} lines
                      </div>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full bg-surface-2 text-text font-mono font-bold text-xs">
                    {c.commits} commits
                  </span>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-text-muted">
                No contributors tracked yet for this repository.
              </div>
            )}
          </div>
        </GlassCard>

        {/* Tech Stack & Metadata */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-bold text-text tracking-tight">Repository Metadata</h3>
              </div>
              <Badge variant="success" size="sm">
                TRACKED
              </Badge>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-text-muted">Primary Language:</span>
                <span className="text-text font-bold">{repo.primaryLanguage || 'Unknown'}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-text-muted">Default Branch:</span>
                <span className="text-text font-bold">{repo.defaultBranch || 'main'}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-text-muted">Visibility Tier:</span>
                <span className="text-text capitalize">{repo.visibility || 'public'}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-text-muted">Course Reference:</span>
                <span className="text-[#ff4d6a] font-bold">{repo.courseRef || 'General Academic'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Last Database Sync:</span>
                <span className="text-text">{formatRelativeTime(repo.lastSyncedAt)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between text-xs font-mono text-text-muted">
            <span>Repo ID: {repo.githubRepoId || repo._id}</span>
            <span>Health Score: 95%</span>
          </div>
        </GlassCard>
      </div>

      {/* Commits Timeline */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-purple-400" />
            <h3 className="text-base font-bold text-text tracking-tight">Recent Commits Timeline</h3>
          </div>
          <Link
            to={`/commits?repository=${encodeURIComponent(repo.name || repo.fullName)}`}
            className="text-xs font-bold text-[#ff4d6a] hover:underline"
          >
            View full log
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-border text-text-muted font-mono text-[11px]">
                <th className="py-2 px-3">SHA</th>
                <th className="py-2 px-3">MESSAGE</th>
                <th className="py-2 px-3">AUTHOR</th>
                <th className="py-2 px-3 text-center">CHANGES</th>
                <th className="py-2 px-3 text-right">COMMITTED</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {commits && commits.length > 0 ? (
                commits.map((c) => (
                  <tr key={c._id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-surface-2 text-[#ff4d6a] font-mono text-[11px]">
                        {c.sha ? c.sha.substring(0, 7) : 'commit'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-sans text-text truncate max-w-md">
                      {c.message ? c.message.split('\n')[0] : 'No message'}
                    </td>
                    <td className="py-2.5 px-3 text-text-muted">
                      @{c.authorLogin || c.studentId?.githubUsername || 'author'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="text-emerald-400 font-bold">+{c.additions || 0}</span>
                      <span className="text-text/30 mx-1">/</span>
                      <span className="text-rose-400 font-bold">-{c.deletions || 0}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-text-muted text-[11px]">
                      {formatRelativeTime(c.committedDate)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-text-muted font-sans">
                    No commits recorded for this repository yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* PRs and Issues Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pull Requests */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-emerald-400" />
              <h3 className="text-base font-bold text-text tracking-tight">Recent Pull Requests</h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{pullRequests.length} tracked</span>
          </div>

          <div className="space-y-2.5">
            {pullRequests && pullRequests.length > 0 ? (
              pullRequests.map((pr) => (
                <div
                  key={pr._id}
                  className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-xs font-bold text-text truncate">{pr.title}</div>
                    <div className="text-[10px] text-text-muted font-mono mt-0.5">
                      #{pr.number} by @{pr.authorLogin || pr.student?.githubUsername} • {formatRelativeTime(pr.createdAt)}
                    </div>
                  </div>

                  <Badge
                    size="sm"
                    variant={pr.status === 'merged' ? 'success' : pr.status === 'open' ? 'warning' : 'neutral'}
                  >
                    {pr.status || pr.state}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-text-muted">
                No pull requests recorded yet.
              </div>
            )}
          </div>
        </GlassCard>

        {/* Issues */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-bold text-text tracking-tight">Recent Issues</h3>
            </div>
            <span className="text-xs text-text-muted font-mono">{issues.length} tracked</span>
          </div>

          <div className="space-y-2.5">
            {issues && issues.length > 0 ? (
              issues.map((issue) => (
                <div
                  key={issue._id}
                  className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-xs font-bold text-text truncate">{issue.title}</div>
                    <div className="text-[10px] text-text-muted font-mono mt-0.5">
                      #{issue.number} by @{issue.authorLogin || issue.student?.githubUsername} • {formatRelativeTime(issue.createdAt)}
                    </div>
                  </div>

                  <Badge
                    size="sm"
                    variant={issue.state === 'open' ? 'warning' : 'neutral'}
                  >
                    {issue.state}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-text-muted">
                No issues recorded yet.
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
