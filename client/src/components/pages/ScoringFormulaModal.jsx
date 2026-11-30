import React, { useState } from 'react'
import {
  X,
  Sparkles,
  Calculator,
  GitCommit,
  GitPullRequest,
  CircleDot,
  CheckCircle2,
  FolderGit2,
  Flame,
  HelpCircle,
  RotateCcw,
} from 'lucide-react'
import { GlassCard, Button, Badge } from '../shared'

export default function ScoringFormulaModal({ isOpen, onClose, formulaData }) {
  if (!isOpen) return null

  // Interactive Simulator State
  const [commits, setCommits] = useState(15)
  const [prs, setPrs] = useState(4)
  const [mergedPrs, setMergedPrs] = useState(3)
  const [issues, setIssues] = useState(2)
  const [reviews, setReviews] = useState(3)
  const [repos, setRepos] = useState(2)
  const [activeDays, setActiveDays] = useState(14)

  const weights = formulaData?.weights || {
    commits: 30,
    pullRequests: 25,
    issues: 15,
    codeReviews: 15,
    repositories: 10,
    activeDays: 5,
  }

  // Calculate simulated score
  const simulatedScore = Math.round(
    commits * (weights.commits / 10) +
      prs * (weights.pullRequests / 5) +
      mergedPrs * 5 +
      issues * (weights.issues / 5) +
      reviews * (weights.codeReviews / 5) +
      repos * (weights.repositories / 5) +
      activeDays * (weights.activeDays / 5)
  )

  const handleResetSimulator = () => {
    setCommits(15)
    setPrs(4)
    setMergedPrs(3)
    setIssues(2)
    setReviews(3)
    setRepos(2)
    setActiveDays(14)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 select-none font-sans text-white">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#140206] border border-white/20 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#c8102e]/30 border border-[#ff4d6a]/40 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#ff4d6a]" />
            </div>
            <div>
              <h2 className="text-xl font-black font-sans tracking-tight text-white">
                Scoring Formula & Weights
              </h2>
              <p className="text-xs text-white/60">
                Transparent rubric used to calculate developer activity score and cohort ranking.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Weights Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <GitCommit className="w-4 h-4 text-[#ff4d6a]" />
              <span>Git Commits</span>
            </div>
            <div className="text-lg font-black font-mono text-white">
              {weights.commits}% <span className="text-xs font-normal text-white/40">· 3.0x/ea</span>
            </div>
            <div className="text-[10px] text-white/50">Quality code revisions pushed</div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <GitPullRequest className="w-4 h-4 text-purple-400" />
              <span>Pull Requests</span>
            </div>
            <div className="text-lg font-black font-mono text-purple-300">
              {weights.pullRequests}% <span className="text-xs font-normal text-white/40">· 5.0x + 5m</span>
            </div>
            <div className="text-[10px] text-white/50">PRs opened + merged bonus</div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <CircleDot className="w-4 h-4 text-blue-400" />
              <span>Issue Tracking</span>
            </div>
            <div className="text-lg font-black font-mono text-blue-300">
              {weights.issues}% <span className="text-xs font-normal text-white/40">· 3.0x/ea</span>
            </div>
            <div className="text-[10px] text-white/50">Issues authored & resolved</div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Code Reviews</span>
            </div>
            <div className="text-lg font-black font-mono text-emerald-300">
              {weights.codeReviews}% <span className="text-xs font-normal text-white/40">· 3.0x/ea</span>
            </div>
            <div className="text-[10px] text-white/50">Constructive PR peer reviews</div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <FolderGit2 className="w-4 h-4 text-cyan-400" />
              <span>Tracked Repos</span>
            </div>
            <div className="text-lg font-black font-mono text-cyan-300">
              {weights.repositories}% <span className="text-xs font-normal text-white/40">· 2.0x/ea</span>
            </div>
            <div className="text-[10px] text-white/50">Active projects developed</div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Consistency</span>
            </div>
            <div className="text-lg font-black font-mono text-amber-300">
              {weights.activeDays}% <span className="text-xs font-normal text-white/40">· 1.0x/day</span>
            </div>
            <div className="text-[10px] text-white/50">Active contribution streak days</div>
          </div>
        </div>

        {/* Formula Expression Card */}
        <div className="p-3.5 rounded-xl bg-[#c8102e]/10 border border-[#ff4d6a]/20 font-mono text-[11px] text-white/80 overflow-x-auto">
          <div className="text-[10px] uppercase tracking-wider text-[#ff4d6a] font-bold mb-1">
            Active Formula Equation
          </div>
          <code>
            Score = (Commits × 3.0) + (PRs × 5.0) + (MergedPRs × 5.0) + (Issues × 3.0) + (Reviews × 3.0) + (Repos × 2.0) + (ActiveDays × 1.0)
          </code>
        </div>

        {/* Interactive Score Simulator */}
        <div className="p-4 sm:p-5 rounded-xl bg-white/[0.03] border border-white/15 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#ff4d6a]" />
              <h3 className="font-bold text-sm text-white">Live Score Calculator Simulator</h3>
            </div>
            <button
              onClick={handleResetSimulator}
              className="text-[11px] text-white/50 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-white/60 mb-1">Commits</label>
              <input
                type="number"
                min="0"
                value={commits}
                onChange={(e) => setCommits(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] text-white/60 mb-1">PRs Opened</label>
              <input
                type="number"
                min="0"
                value={prs}
                onChange={(e) => setPrs(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] text-white/60 mb-1">PRs Merged</label>
              <input
                type="number"
                min="0"
                value={mergedPrs}
                onChange={(e) => setMergedPrs(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] text-white/60 mb-1">Issues</label>
              <input
                type="number"
                min="0"
                value={issues}
                onChange={(e) => setIssues(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] text-white/60 mb-1">Peer Reviews</label>
              <input
                type="number"
                min="0"
                value={reviews}
                onChange={(e) => setReviews(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] text-white/60 mb-1">Repositories</label>
              <input
                type="number"
                min="0"
                value={repos}
                onChange={(e) => setRepos(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[10px] text-white/60 mb-1">Active Days</label>
              <input
                type="number"
                min="0"
                max="365"
                value={activeDays}
                onChange={(e) => setActiveDays(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full h-8 px-2.5 rounded bg-white/[0.08] border border-white/15 text-xs text-white font-mono"
              />
            </div>
          </div>

          {/* Result Score */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-[#c8102e]/30 to-purple-900/30 border border-[#ff4d6a]/30">
            <div>
              <div className="text-caption uppercase tracking-wider text-white/60">
                Calculated Activity Score
              </div>
              <div className="text-xs text-white/50">
                {commits * 3} + {prs * 5} + {mergedPrs * 5} + {issues * 3} + {reviews * 3} + {repos * 2} + {activeDays * 1}
              </div>
            </div>
            <div className="text-3xl font-black font-mono text-white tabular-nums">
              {simulatedScore}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end pt-2">
          <Button variant="secondary" onClick={onClose}>
            Got it, Close
          </Button>
        </div>
      </div>
    </div>
  )
}
