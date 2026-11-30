import React from 'react'
import { Link } from 'react-router-dom'
import { Trophy, Medal, GitCommit, GitPullRequest, AlertCircle, ArrowRight } from 'lucide-react'
import { GlassCard, Badge } from '../shared'

const PODIUM_CONFIG = [
  {
    rank: 1,
    title: 'Rank 1',
    medalColor: '#fbbf24', // Gold
    badgeText: 'GOLD',
    borderColor: 'border-[#fbbf24]/50',
    glowColor: 'shadow-[0_0_25px_rgba(251,191,36,0.25)]',
    bgGradient: 'from-[#fbbf24]/10 to-transparent',
    order: 'order-1 sm:order-2 sm:-translate-y-2',
    iconColor: 'text-[#fbbf24]',
  },
  {
    rank: 2,
    title: 'Rank 2',
    medalColor: '#cbd5e1', // Silver
    badgeText: 'SILVER',
    borderColor: 'border-[#94a3b8]/40',
    glowColor: 'shadow-[0_0_20px_rgba(148,163,184,0.15)]',
    bgGradient: 'from-[#94a3b8]/10 to-transparent',
    order: 'order-2 sm:order-1',
    iconColor: 'text-[#cbd5e1]',
  },
  {
    rank: 3,
    title: 'Rank 3',
    medalColor: '#f97316', // Bronze
    badgeText: 'BRONZE',
    borderColor: 'border-[#d97706]/40',
    glowColor: 'shadow-[0_0_20px_rgba(217,119,6,0.15)]',
    bgGradient: 'from-[#d97706]/10 to-transparent',
    order: 'order-3 sm:order-3',
    iconColor: 'text-[#f97316]',
  },
]

export default function TopContributorsPodium({ rankings = [] }) {
  const topThree = [
    rankings[0] || null,
    rankings[1] || null,
    rankings[2] || null,
  ]

  return (
    <div className="flex flex-col gap-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#fbbf24]/10 border border-[#fbbf24]/20 text-[#fbbf24]">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text tracking-tight">Top GitHub Contributors</h2>
            <p className="text-xs text-text-muted">Cohort leaders weighted by commits, PRs, and reviews</p>
          </div>
        </div>

        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:opacity-80 transition-opacity"
        >
          <span>View All Cohort Rankings</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Podium Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
        {PODIUM_CONFIG.map((cfg, idx) => {
          const student = topThree[cfg.rank - 1]

          if (!student) {
            return (
              <GlassCard
                key={cfg.rank}
                className={`p-5 flex flex-col items-center justify-center text-center opacity-60 ${cfg.order} border border-dashed border-border`}
              >
                <Medal className={`w-8 h-8 mb-2 ${cfg.iconColor}`} />
                <div className="text-xs font-bold text-text-muted">{cfg.title} Podium</div>
                <div className="text-[11px] text-text-muted mt-1">Awaiting synchronization data</div>
              </GlassCard>
            )
          }

          return (
            <GlassCard
              key={student.id || student._id || cfg.rank}
              className={`p-5 relative overflow-hidden flex flex-col justify-between transition-all hover:scale-[1.02] duration-200 border ${cfg.borderColor} ${cfg.glowColor} ${cfg.order} bg-gradient-to-b ${cfg.bgGradient}`}
            >
              {/* Header Badges: Medal & Score */}
              <div className="flex items-center justify-between mb-3">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-2 border border-border text-[11px] font-bold font-mono">
                  <Medal className={`w-3.5 h-3.5 ${cfg.iconColor}`} />
                  <span style={{ color: cfg.medalColor }}>#{cfg.rank} {cfg.badgeText}</span>
                </div>

                <div className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-xs">
                  Score: {student.activityScore || 0}
                </div>
              </div>

              {/* Student Identity */}
              <div className="flex flex-col items-center text-center mb-4">
                <div className="relative mb-2.5">
                  <img
                    src={student.avatarUrl || `https://github.com/${student.githubUsername}.png`}
                    alt={student.fullName || student.githubUsername}
                    className="w-16 h-16 rounded-full border-2 border-border object-cover shadow-lg"
                    onError={(e) => {
                      e.target.src = 'https://github.com/identicons/user.png'
                    }}
                  />
                  <div
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 border-surface shadow-sm"
                    style={{ backgroundColor: cfg.medalColor, color: '#000000' }}
                  >
                    #{cfg.rank}
                  </div>
                </div>

                <h3 className="font-bold text-sm text-text line-clamp-1">{student.fullName}</h3>
                <a
                  href={`https://github.com/${student.githubUsername}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-accent hover:underline"
                >
                  @{student.githubUsername}
                </a>
                <div className="text-[10px] text-text-muted font-mono mt-0.5">
                  {student.rollNumber} • {student.department}
                </div>
              </div>

              {/* Mini Stats Grid */}
              <div className="pt-3 border-t border-border grid grid-cols-3 gap-1 text-center font-mono">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] text-text-muted flex items-center gap-0.5">
                    <GitCommit className="w-2.5 h-2.5 text-rose-400" /> Commits
                  </span>
                  <span className="text-xs font-bold text-text mt-0.5">{student.commits || 0}</span>
                </div>

                <div className="flex flex-col items-center">
                  <span className="text-[10px] text-text-muted flex items-center gap-0.5">
                    <GitPullRequest className="w-2.5 h-2.5 text-emerald-400" /> PRs
                  </span>
                  <span className="text-xs font-bold text-text mt-0.5">{student.pullRequests || 0}</span>
                </div>

                <div className="flex flex-col items-center">
                  <span className="text-[10px] text-text-muted flex items-center gap-0.5">
                    <AlertCircle className="w-2.5 h-2.5 text-amber-400" /> Issues
                  </span>
                  <span className="text-xs font-bold text-text mt-0.5">{student.issues || 0}</span>
                </div>
              </div>
            </GlassCard>
          )
        })}
      </div>
    </div>
  )
}
