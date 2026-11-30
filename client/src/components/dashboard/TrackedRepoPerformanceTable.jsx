import React from 'react'
import { Link } from 'react-router-dom'
import {
  FolderKanban,
  Star,
  GitFork,
  GitCommit,
  GitPullRequest,
  AlertCircle,
  Users,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { GlassCard, Badge } from '../shared'

const LANGUAGE_COLORS = {
  JavaScript: { bg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' },
  TypeScript: { bg: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  Python: { bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  Java: { bg: 'bg-orange-500/20 text-orange-300 border-orange-500/40' },
  'C++': { bg: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  C: { bg: 'bg-gray-500/20 text-gray-300 border-gray-500/40' },
  HTML: { bg: 'bg-red-500/20 text-red-300 border-red-500/40' },
  CSS: { bg: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  Go: { bg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
  Rust: { bg: 'bg-amber-600/20 text-amber-300 border-amber-600/40' },
  PHP: { bg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' },
  Unknown: { bg: 'bg-surface-2 text-text-muted border-border' },
}

export default function TrackedRepoPerformanceTable({ repositories = [] }) {
  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-accent-soft border border-accent/20 text-accent">
            <FolderKanban className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text tracking-tight">
              Tracked Repository Performance
            </h2>
            <p className="text-xs text-text-muted">Repository activity metrics across course projects</p>
          </div>
        </div>

        <Link
          to="/faculty/repositories"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-transparent hover:bg-surface-2 border border-border text-xs font-semibold text-text transition-all shadow-sm"
        >
          <span>Manage Repositories</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs font-sans">
          <thead>
            <tr className="bg-surface-2/70 border-b border-border text-text-muted font-mono uppercase text-[11px] tracking-wider">
              <th className="py-2.5 px-3">REPOSITORY</th>
              <th className="py-2.5 px-3">LANGUAGE</th>
              <th className="py-2.5 px-3 text-center">STARS / FORKS</th>
              <th className="py-2.5 px-3 text-center">COMMITS</th>
              <th className="py-2.5 px-3 text-center">PRS</th>
              <th className="py-2.5 px-3 text-center">ISSUES</th>
              <th className="py-2.5 px-3 text-center">CONTRIBUTORS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono bg-surface">
            {repositories && repositories.length > 0 ? (
              repositories.map((repo) => {
                const lang = repo.primaryLanguage || 'Unknown'
                const langStyle = LANGUAGE_COLORS[lang] || LANGUAGE_COLORS.Unknown

                return (
                  <tr key={repo._id || repo.id || repo.githubRepoId} className="hover:bg-surface-2 transition-colors text-text">
                    {/* Repository Name & link */}
                    <td className="py-3 px-3 font-sans">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={repo.htmlUrl || `https://github.com/${repo.fullName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-sm text-text hover:text-accent transition-colors flex items-center gap-1"
                        >
                          <span>{repo.name}</span>
                          <ExternalLink className="w-3 h-3 text-text-muted" />
                        </a>
                      </div>
                      {repo.description ? (
                        <p className="text-[11px] text-text-muted truncate max-w-xs mt-0.5 font-sans">
                          {repo.description}
                        </p>
                      ) : null}
                    </td>

                    {/* Language Badge */}
                    <td className="py-3 px-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono border ${langStyle.bg}`}>
                        {lang}
                      </span>
                    </td>

                    {/* Stars / Forks */}
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-2.5 text-white/80">
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-400" />
                          <span>{repo.stars || repo.stargazersCount || 0}</span>
                        </span>
                        <span className="text-white/30">•</span>
                        <span className="flex items-center gap-1">
                          <GitFork className="w-3 h-3 text-sky-400" />
                          <span>{repo.forks || repo.forksCount || 0}</span>
                        </span>
                      </div>
                    </td>

                    {/* Commits */}
                    <td className="py-3 px-3 text-center">
                      <span className="text-white font-bold">{repo.commitCount || 0}</span>
                    </td>

                    {/* PRs */}
                    <td className="py-3 px-3 text-center">
                      <span className="text-emerald-400 font-bold">{repo.prCount || 0}</span>
                    </td>

                    {/* Issues */}
                    <td className="py-3 px-3 text-center">
                      <span className="text-amber-400 font-bold">
                        {repo.openIssues || repo.openIssuesCount || 0}
                      </span>
                    </td>

                    {/* Contributors */}
                    <td className="py-3 px-3 text-center">
                      <span className="text-white/90">
                        {repo.contributorCount || 1}
                      </span>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-8 text-center text-xs text-white/40 font-sans">
                  No tracked repositories found. Click "Manage Repositories" to enroll course repos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </GlassCard>
  )
}
