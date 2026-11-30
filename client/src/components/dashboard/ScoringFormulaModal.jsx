import React from 'react'
import { X, Award, GitCommit, GitPullRequest, AlertCircle, Eye, FolderKanban, Calendar, Sparkles } from 'lucide-react'
import { Badge } from '../shared'

export default function ScoringFormulaModal({ isOpen, onClose, scoringData }) {
  if (!isOpen) return null

  const weights = scoringData?.weights || {
    commits: 30,
    pullRequests: 20,
    issues: 10,
    codeReviews: 15,
    repositories: 15,
    activeDays: 10,
  }

  const example = scoringData?.workedExample

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl rounded-[16px] bg-surface border border-border shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto text-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-surface-2 hover:bg-surface-2/80 text-text-muted hover:text-text border border-border transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-accent text-white flex items-center justify-center shadow-lg shadow-accent/20">
            <Award className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-[10px] font-mono tracking-widest text-accent uppercase font-semibold">
              Academic Scoring Methodology
            </div>
            <h2 className="text-xl font-bold tracking-tight text-text">Dynamic Activity Formula</h2>
          </div>
        </div>

        <p className="text-xs text-text-muted leading-relaxed mb-5">
          Student activity scores are calculated dynamically from verified GitHub events stored in MongoDB.
          Each category is weighted according to academic curriculum goals to balance high code output,
          collaborative peer code reviews, and consistent development habits.
        </p>

        {/* Live Formula Box */}
        <div className="p-4 rounded-xl bg-surface-2 border border-border mb-5 font-mono text-xs text-accent leading-relaxed relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-accent" />
          <div className="text-[10px] text-text-muted uppercase tracking-widest font-sans mb-1 font-bold">
            Live Scoring Equation
          </div>
          <div className="text-xs text-text font-mono break-words">
            Score = (Commits × {weights.commits / 10}) + (PRs × {weights.pullRequests / 5}) + (Issues ×{' '}
            {weights.issues / 5}) + (Reviews × {weights.codeReviews / 5}) + (Repos ×{' '}
            {weights.repositories / 5}) + (ActiveDays × {weights.activeDays / 5})
          </div>
        </div>

        {/* Weight Allocation Badges */}
        <div className="mb-6">
          <div className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2.5">
            Active Weight Allocation
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <GitCommit className="w-3.5 h-3.5 text-rose-500" /> Commits
              </span>
              <span className="font-mono font-bold text-xs text-accent">{weights.commits}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <GitPullRequest className="w-3.5 h-3.5 text-emerald-500" /> Pull Requests
              </span>
              <span className="font-mono font-bold text-xs text-emerald-500">{weights.pullRequests}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Issues
              </span>
              <span className="font-mono font-bold text-xs text-amber-500">{weights.issues}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <Eye className="w-3.5 h-3.5 text-cyan-500" /> Code Reviews
              </span>
              <span className="font-mono font-bold text-xs text-cyan-500">{weights.codeReviews}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <FolderKanban className="w-3.5 h-3.5 text-indigo-500" /> Repositories
              </span>
              <span className="font-mono font-bold text-xs text-indigo-500">{weights.repositories}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-text">
                <Calendar className="w-3.5 h-3.5 text-yellow-500" /> Active Days
              </span>
              <span className="font-mono font-bold text-xs text-yellow-500">{weights.activeDays}%</span>
            </div>
          </div>
        </div>

        {/* Worked Example from Real Top Student Data */}
        {example ? (
          <div className="p-4 rounded-xl bg-surface-2 border border-border mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-xs text-text uppercase tracking-wider">
                  Live Worked Example: {example.student.fullName} (@{example.student.githubUsername})
                </span>
              </div>
              <Badge variant="success" size="sm">
                Rank #1
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-border text-text-muted font-mono text-[10px]">
                    <th className="pb-1.5">METRIC</th>
                    <th className="pb-1.5 text-right">RAW COUNT</th>
                    <th className="pb-1.5 text-right">MULTIPLIER</th>
                    <th className="pb-1.5 text-right">POINTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono">
                  <tr>
                    <td className="py-1 text-text font-sans">Commits</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.commits}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.commits / 10}</td>
                    <td className="py-1 text-right text-accent font-bold">
                      {example.pointsBreakdown.commits} pts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-text font-sans">Pull Requests</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.pullRequests}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.pullRequests / 5}</td>
                    <td className="py-1 text-right text-emerald-500 font-bold">
                      {example.pointsBreakdown.pullRequests} pts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-text font-sans">Issues Resolved</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.issues}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.issues / 5}</td>
                    <td className="py-1 text-right text-amber-500 font-bold">
                      {example.pointsBreakdown.issues} pts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-text font-sans">Code Reviews</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.codeReviews}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.codeReviews / 5}</td>
                    <td className="py-1 text-right text-cyan-500 font-bold">
                      {example.pointsBreakdown.codeReviews} pts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-text font-sans">Repositories</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.repositories}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.repositories / 5}</td>
                    <td className="py-1 text-right text-indigo-500 font-bold">
                      {example.pointsBreakdown.repositories} pts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-text font-sans">Active Days</td>
                    <td className="py-1 text-right text-text font-semibold">{example.rawMetrics.activeDays}</td>
                    <td className="py-1 text-right text-text-muted">× {weights.activeDays / 5}</td>
                    <td className="py-1 text-right text-yellow-500 font-bold">
                      {example.pointsBreakdown.activeDays} pts
                    </td>
                  </tr>
                  <tr className="border-t border-border">
                    <td colSpan={3} className="py-2 text-right font-bold text-text font-sans">
                      Calculated Final Score:
                    </td>
                    <td className="py-2 text-right text-emerald-500 font-bold text-sm">
                      {example.totalScore}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Footer Actions */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] bg-accent text-white font-bold text-xs hover:brightness-110 transition-all shadow-md cursor-pointer"
          >
            Close Formula
          </button>
        </div>
      </div>
    </div>
  )
}
