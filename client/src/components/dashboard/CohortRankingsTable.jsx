import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Medal,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  User,
  GitCommit,
  GitPullRequest,
  AlertCircle,
  Eye,
  FolderKanban,
  FileSpreadsheet,
} from 'lucide-react'
import { GlassCard, Badge, ExportMenu } from '../shared'
import { api } from '../../services/api'

const DEPARTMENTS = ['all', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AIDS', 'CSBS']
const BATCHES = ['all', '2024-2028', '2023-2027', '2022-2026', '2021-2025']

export default function CohortRankingsTable({ rankings = [], notify, onStudentSync }) {
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [batch, setBatch] = useState('all')
  const [page, setPage] = useState(1)
  const [syncingId, setSyncingId] = useState(null)
  const pageSize = 10

  // Filter rankings
  const filtered = useMemo(() => {
    return rankings.filter((st) => {
      if (department !== 'all' && st.department !== department) return false
      if (batch !== 'all' && st.batch !== batch) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchName = (st.fullName || '').toLowerCase().includes(q)
        const matchUser = (st.githubUsername || '').toLowerCase().includes(q)
        const matchRoll = (st.rollNumber || '').toLowerCase().includes(q)
        if (!matchName && !matchUser && !matchRoll) return false
      }
      return true
    })
  }, [rankings, search, department, batch])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page])

  const handleTriggerSync = async (student) => {
    const sId = student.id || student._id
    if (!sId) return
    setSyncingId(sId)
    try {
      await api.triggerSyncStudent(sId)
      notify?.(`Sync initiated for @${student.githubUsername}`)
      onStudentSync?.()
    } catch (err) {
      notify?.(`Sync failed: ${err.message}`)
    } finally {
      setSyncingId(null)
    }
  }

  return (
    <GlassCard className="p-6">
      {/* Header with Title and Export Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-bold text-text tracking-tight">
            Cohort Student Developer Rankings
          </h2>
          <p className="text-xs text-text-muted">
            Showing {filtered.length} ranked students evaluated by active algorithm weights
          </p>
        </div>

        <ExportMenu
          label="Export Rankings"
          type="rankings"
          params={{ department, batch, search }}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search student by name, roll number, or GitHub..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] bg-surface-2 border border-border text-xs text-text placeholder-text-muted focus:outline-none focus:border-accent"
          />
        </div>

        <div>
          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value)
              setPage(1)
            }}
            className="w-full py-2 px-3 rounded-[8px] bg-surface-2 border border-border text-xs text-text focus:outline-none focus:border-accent"
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} className="bg-surface text-text">
                {dept === 'all' ? 'All Departments' : dept}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={batch}
            onChange={(e) => {
              setBatch(e.target.value)
              setPage(1)
            }}
            className="w-full py-2 px-3 rounded-[8px] bg-surface-2 border border-border text-xs text-text focus:outline-none focus:border-accent"
          >
            {BATCHES.map((b) => (
              <option key={b} value={b} className="bg-surface text-text">
                {b === 'all' ? 'All Batches' : b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs font-sans">
          <thead>
            <tr className="bg-surface-2/70 border-b border-border text-text-muted font-mono uppercase text-[11px] tracking-wider">
              <th className="py-2.5 px-3 text-center">RANK</th>
              <th className="py-2.5 px-3">STUDENT DEVELOPER</th>
              <th className="py-2.5 px-3">GITHUB IDENTITY</th>
              <th className="py-2.5 px-3 text-center">REPOS</th>
              <th className="py-2.5 px-3 text-center">COMMITS</th>
              <th className="py-2.5 px-3 text-center">PRS</th>
              <th className="py-2.5 px-3 text-center">ISSUES</th>
              <th className="py-2.5 px-3 text-center">SCORE</th>
              <th className="py-2.5 px-3 text-center">STATUS</th>
              <th className="py-2.5 px-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono bg-surface">
            {paginated && paginated.length > 0 ? (
              paginated.map((student) => {
                const isSyncing = syncingId === (student.id || student._id)

                let rankBadge = (
                  <span className="font-mono text-text-muted font-semibold">#{student.rank}</span>
                )
                if (student.rank === 1) {
                  rankBadge = (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#fbbf24]/20 text-[#fbbf24] border border-[#fbbf24]/40 font-bold text-[10px]">
                      <Medal className="w-3 h-3" /> #1
                    </span>
                  )
                } else if (student.rank === 2) {
                  rankBadge = (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#cbd5e1]/20 text-[#cbd5e1] border border-[#cbd5e1]/40 font-bold text-[10px]">
                      <Medal className="w-3 h-3" /> #2
                    </span>
                  )
                } else if (student.rank === 3) {
                  rankBadge = (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] border border-[#f97316]/40 font-bold text-[10px]">
                      <Medal className="w-3 h-3" /> #3
                    </span>
                  )
                }

                return (
                  <tr key={student.id || student._id} className="hover:bg-surface-2 transition-colors text-text">
                    {/* Rank */}
                    <td className="py-3 px-3 text-center">{rankBadge}</td>

                    {/* Student Developer */}
                    <td className="py-3 px-3 font-sans">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={student.avatarUrl || `https://github.com/${student.githubUsername}.png`}
                          alt={student.fullName}
                          className="w-8 h-8 rounded-full border border-border object-cover"
                          onError={(e) => {
                            e.target.src = 'https://github.com/identicons/user.png'
                          }}
                        />
                        <div>
                          <div className="font-bold text-text text-xs">{student.fullName}</div>
                          <div className="text-[10px] text-text-muted font-mono">
                            {student.rollNumber} • {student.department}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* GitHub Handle */}
                    <td className="py-3 px-3">
                      <a
                        href={`https://github.com/${student.githubUsername}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        <span>@{student.githubUsername}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-text-muted" />
                      </a>
                    </td>

                    {/* Repos */}
                    <td className="py-3 px-3 text-center text-text">
                      {student.repositories || 0}
                    </td>

                    {/* Commits */}
                    <td className="py-3 px-3 text-center">
                      <Link
                        to={`/commits?student=${encodeURIComponent(student.githubUsername)}`}
                        className="text-text font-bold hover:text-accent hover:underline"
                      >
                        {student.commits || 0}
                      </Link>
                    </td>

                    {/* PRs */}
                    <td className="py-3 px-3 text-center text-emerald-400 font-bold">
                      {student.pullRequests || 0}
                    </td>

                    {/* Issues */}
                    <td className="py-3 px-3 text-center text-amber-400 font-bold">
                      {student.issues || 0}
                    </td>

                    {/* Score */}
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-xs">
                        {student.activityScore || 0}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 text-center">
                      <Badge
                        size="sm"
                        variant={student.syncStatus === 'synced' ? 'success' : 'neutral'}
                      >
                        {student.syncStatus || 'active'}
                      </Badge>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTriggerSync(student)}
                          disabled={isSyncing}
                          title="Trigger GitHub re-sync"
                          className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2/80 text-text-muted hover:text-text border border-border transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                        </button>

                        <Link
                          to={`/students`}
                          title="View student profile"
                          className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2/80 text-text-muted hover:text-text border border-border transition-colors cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={10} className="py-8 text-center text-xs text-text-muted font-sans">
                  No students found matching current filters.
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
            Showing <span className="text-text font-semibold">{(page - 1) * pageSize + 1}</span> to{' '}
            <span className="text-text font-semibold">{Math.min(page * pageSize, filtered.length)}</span> of{' '}
            <span className="text-text font-semibold">{filtered.length}</span> students
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2/80 text-text border border-border disabled:opacity-30 cursor-pointer"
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
              className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-2/80 text-text border border-border disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </GlassCard>
  )
}
