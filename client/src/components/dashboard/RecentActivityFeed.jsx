import React from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  GitPullRequest,
  CheckCircle2,
  GitCommit,
  GitBranch,
  ArrowRight,
} from 'lucide-react'
import { GlassCard } from '../shared'

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'just now'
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

function getEventStyle(type) {
  switch (type) {
    case 'issue_opened':
    case 'issue_closed':
    case 'issue':
      return {
        icon: AlertCircle,
        color: 'text-red-400',
        bg: 'bg-red-500/10 border-red-500/30',
        label: 'Issue',
      }
    case 'pr_opened':
    case 'pr_merged':
    case 'pr_closed':
    case 'pull_request':
      return {
        icon: GitPullRequest,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10 border-emerald-500/30',
        label: 'Pull Request',
      }
    case 'review_submitted':
    case 'review':
      return {
        icon: CheckCircle2,
        color: 'text-cyan-400',
        bg: 'bg-cyan-500/10 border-cyan-500/30',
        label: 'Review',
      }
    case 'push':
    case 'commit':
    default:
      return {
        icon: GitCommit,
        color: 'text-purple-400',
        bg: 'bg-purple-500/10 border-purple-500/30',
        label: 'Commit',
      }
  }
}

export default function RecentActivityFeed({ activities = [] }) {
  return (
    <GlassCard className="p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-accent-soft border border-accent/20 text-accent">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text tracking-tight">Recent GitHub Activity</h2>
              <p className="text-xs text-text-muted">Live student commits, pull requests, and peer reviews</p>
            </div>
          </div>

          <Link
            to="/activity"
            className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:opacity-80 transition-opacity"
          >
            <span>Full Feed</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Scrollable Timeline Feed */}
        <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
          {activities && activities.length > 0 ? (
            activities.map((act, idx) => {
              const style = getEventStyle(act.type)
              const Icon = style.icon
              const studentName =
                act.student?.fullName || act.actorLogin || act.student?.githubUsername || 'Student'
              const repoName = act.repository?.name || act.repositoryName || 'repository'
              const timeAgo = formatRelativeTime(act.occurredAt || act.createdAt)

              return (
                <div
                  key={act._id || idx}
                  className="p-3 rounded-lg bg-surface-2 border border-border hover:border-accent/40 transition-all flex items-start gap-3"
                >
                  <div className={`p-2 rounded-lg border ${style.bg} shrink-0`}>
                    <Icon className={`w-3.5 h-3.5 ${style.color}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-xs font-bold text-text truncate">
                        <span className="text-accent">{studentName}</span>:{' '}
                        <span className="font-normal text-text">
                          {act.action || act.title || 'updated'} in{' '}
                        </span>
                        <span className="font-mono text-xs text-text-muted">{repoName}</span>
                      </div>
                      <span className="text-[10px] font-mono text-text-muted shrink-0">
                        {timeAgo}
                      </span>
                    </div>

                    <p className="text-[11px] text-text-muted truncate mt-0.5 font-sans">
                      {act.description || act.message || act.body || 'GitHub webhook event processed'}
                    </p>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="py-8 text-center text-xs text-text-muted">
              No recent activity recorded yet. Run a repository synchronization to pull events.
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
