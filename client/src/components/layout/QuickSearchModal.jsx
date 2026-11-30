import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  X,
  Users,
  GitBranch,
  GitCommit,
  GitPullRequest,
  CircleDot,
  FileText,
  ArrowRight,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import { api } from '../../services/api'

export default function QuickSearchModal({ open, onClose, role }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const isStudent = role === 'student'

  // Navigation pages list for quick jumps
  const navigationPages = isStudent
    ? [
        { title: 'Dashboard', subtitle: 'Personal developer telemetry and streak', to: '/student', type: 'page' },
        { title: 'My Repositories', subtitle: 'Tracked repositories & languages', to: '/student/repositories', type: 'page' },
        { title: 'Commits', subtitle: 'Recent commit stream and diffs', to: '/student/commits', type: 'page' },
        { title: 'Pull Requests', subtitle: 'Created and reviewed pull requests', to: '/student/pull-requests', type: 'page' },
        { title: 'Issues', subtitle: 'Reported and assigned issues', to: '/student/issues', type: 'page' },
        { title: 'Contribution Graph', subtitle: '12-month calendar heatmap', to: '/student/activity', type: 'page' },
        { title: 'Projects', subtitle: 'Academic capstones and collaborative repos', to: '/student/projects', type: 'page' },
        { title: 'Milestones', subtitle: 'Project progress tracking Kanban', to: '/student/project-tracker', type: 'page' },
        { title: 'Leaderboard', subtitle: 'Cohort rank and performance', to: '/student/leaderboard', type: 'page' },
        { title: 'Skills', subtitle: 'Technology stack and proficiency', to: '/student/skills', type: 'page' },
        { title: 'Reports', subtitle: 'Weekly progress and activity breakdown', to: '/student/weekly-report', type: 'page' },
        { title: 'Notifications', subtitle: 'Sync alerts and system updates', to: '/student/notifications', type: 'page' },
        { title: 'Data Passport', subtitle: 'Privacy telemetry and export', to: '/student/data-passport', type: 'page' },
        { title: 'Preferences', subtitle: 'Theme and account settings', to: '/student/preferences', type: 'page' },
      ]
    : [
        { title: 'Dashboard', subtitle: 'Department real-time tracking and metrics', to: '/faculty', type: 'page' },
        { title: 'Students', subtitle: 'Directory and student developer matrix', to: role === 'admin' ? '/admin/students' : '/faculty/students', type: 'page' },
        ...(role === 'admin' ? [{ title: 'Register Student', subtitle: 'Admin enrollment and sync', to: '/admin/students/new', type: 'page' }] : []),
        { title: 'Repositories', subtitle: 'Tracked cohort repositories', to: '/faculty/repositories', type: 'page' },
        { title: 'Commits', subtitle: 'Cross-student commit timeline', to: '/faculty/commits', type: 'page' },
        { title: 'Pull Requests', subtitle: 'Cohort code reviews and PR telemetry', to: '/faculty/pull-requests', type: 'page' },
        { title: 'Issues', subtitle: 'Tracked repository issues', to: '/faculty/issues', type: 'page' },
        { title: 'Contributors', subtitle: 'Multi-metric comparison matrix', to: '/faculty/contributors', type: 'page' },
        { title: 'Rankings', subtitle: 'Weighted scoring leaderboard', to: '/faculty/leaderboard', type: 'page' },
        { title: 'Activity', subtitle: 'Real-time cohort activity stream', to: '/faculty/activity', type: 'page' },
        { title: 'Analytics', subtitle: 'Cohort growth trends and tech stack', to: '/faculty/analytics', type: 'page' },
        { title: 'Settings', subtitle: 'Scoring formula weights & policies', to: '/faculty/settings', type: 'page' },
        ...(role === 'admin' ? [{ title: 'Faculty Management', subtitle: 'Staff accounts and coordinators', to: '/admin/faculty', type: 'page' }] : []),
        { title: 'Audit Logs', subtitle: 'Authentication and security audit trail', to: role === 'admin' ? '/admin/audit' : '/faculty/audit-log', type: 'page' },
        { title: 'Preferences', subtitle: 'Platform preferences', to: '/faculty/preferences', type: 'page' },
      ]

  const filteredPages = navigationPages.filter(
    (p) =>
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.subtitle.toLowerCase().includes(query.toLowerCase())
  )

  // Focus input on open
  useEffect(() => {
    if (open) {
      setQuery('')
      setResults(null)
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // Debounced live search
  useEffect(() => {
    if (!open) return
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults(null)
      setLoading(false)
      return
    }

    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const data = await api.quickSearch(trimmed, 5)
        setResults(data)
      } catch (err) {
        console.error('Quick search error:', err)
      } finally {
        setLoading(false)
      }
    }, 250)

    return () => clearTimeout(timer)
  }, [query, open])

  // Aggregate flattened list of actionable items for keyboard navigation
  const flatItems = []

  if (results) {
    if (results.students?.length) {
      results.students.forEach((s) => flatItems.push({ ...s, category: 'Students', icon: Users }))
    }
    if (results.repositories?.length) {
      results.repositories.forEach((r) => flatItems.push({ ...r, category: 'Repositories', icon: GitBranch }))
    }
    if (results.commits?.length) {
      results.commits.forEach((c) => flatItems.push({ ...c, category: 'Commits', icon: GitCommit }))
    }
    if (results.pullRequests?.length) {
      results.pullRequests.forEach((pr) => flatItems.push({ ...pr, category: 'Pull Requests', icon: GitPullRequest }))
    }
    if (results.issues?.length) {
      results.issues.forEach((i) => flatItems.push({ ...i, category: 'Issues', icon: CircleDot }))
    }
  }

  // Include filtered pages
  filteredPages.slice(0, 4).forEach((p) => flatItems.push({ ...p, category: 'Navigation', icon: FileText }))

  // Keep selected index within bounds
  useEffect(() => {
    if (selectedIndex >= flatItems.length) {
      setSelectedIndex(0)
    }
  }, [flatItems.length, selectedIndex])

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % flatItems.length)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (flatItems.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length)
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = flatItems[selectedIndex]
      if (selected) {
        handleSelectItem(selected)
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  const handleSelectItem = (item) => {
    onClose()
    if (item.to) {
      navigate(item.to)
    } else if (item.url) {
      window.open(item.url, '_blank')
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-surface border border-border rounded-[14px] shadow-2xl overflow-hidden flex flex-col max-h-[80vh] text-text font-sans"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-surface-2">
          <Search className="w-5 h-5 text-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, repos, commits, PRs, issues... (Ctrl+K)"
            className="flex-1 bg-transparent border-0 outline-none text-text placeholder-text-muted text-sm font-sans"
            autoComplete="off"
          />
          {loading && <Loader2 className="w-4 h-4 text-accent animate-spin shrink-0" />}
          {query && !loading && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-text-muted hover:text-text rounded hover:bg-surface"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-surface text-[10px] font-mono text-text-muted border border-border">
            ESC
          </kbd>
        </div>

        {/* Results Area */}
        <div className="overflow-y-auto p-2 flex-1 custom-scrollbar flex flex-col gap-3">
          {flatItems.length === 0 && !loading && query.trim().length >= 2 && (
            <div className="py-12 text-center text-white/50 text-sm">
              No results found for <span className="text-white font-semibold">"{query}"</span>
            </div>
          )}

          {/* Group 1: Students */}
          {results?.students?.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#ff4d6a]" /> Students ({results.students.length})
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {results.students.map((student) => {
                  const globalIdx = flatItems.findIndex((it) => it.id === student.id)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`student-${student.id}`}
                      onClick={() => handleSelectItem(student)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-[#8b0a1e] border border-white/20 flex items-center justify-center text-xs font-bold shrink-0">
                          {student.title?.charAt(0) || 'S'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs truncate">{student.title}</div>
                          <div className="text-[11px] text-white/50 truncate">{student.subtitle}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-white/40 shrink-0 ml-2" />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Group 2: Repositories */}
          {results?.repositories?.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-[#ff4d6a]" /> Repositories ({results.repositories.length})
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {results.repositories.map((repo) => {
                  const globalIdx = flatItems.findIndex((it) => it.id === repo.id)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`repo-${repo.id}`}
                      onClick={() => handleSelectItem(repo)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GitBranch className="w-4 h-4 text-[#fb7185] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs truncate font-mono">{repo.title}</div>
                          <div className="text-[11px] text-white/50 truncate">{repo.subtitle}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-white/40 shrink-0 ml-2" />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Group 3: Pull Requests */}
          {results?.pullRequests?.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <GitPullRequest className="w-3.5 h-3.5 text-[#ff4d6a]" /> Pull Requests ({results.pullRequests.length})
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {results.pullRequests.map((pr) => {
                  const globalIdx = flatItems.findIndex((it) => it.id === pr.id)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`pr-${pr.id}`}
                      onClick={() => handleSelectItem(pr)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GitPullRequest className="w-4 h-4 text-[#a78bfa] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs truncate">{pr.title}</div>
                          <div className="text-[11px] text-white/50 truncate">{pr.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {pr.status || 'PR'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Group 4: Commits */}
          {results?.commits?.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <GitCommit className="w-3.5 h-3.5 text-[#ff4d6a]" /> Commits ({results.commits.length})
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {results.commits.map((commit) => {
                  const globalIdx = flatItems.findIndex((it) => it.id === commit.id)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`commit-${commit.id}`}
                      onClick={() => handleSelectItem(commit)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GitCommit className="w-4 h-4 text-[#38bdf8] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs truncate">{commit.title}</div>
                          <div className="text-[11px] text-white/50 truncate font-mono">{commit.subtitle}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-white/40 shrink-0 ml-2" />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Group 5: Issues */}
          {results?.issues?.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <CircleDot className="w-3.5 h-3.5 text-[#ff4d6a]" /> Issues ({results.issues.length})
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {results.issues.map((issue) => {
                  const globalIdx = flatItems.findIndex((it) => it.id === issue.id)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`issue-${issue.id}`}
                      onClick={() => handleSelectItem(issue)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CircleDot className="w-4 h-4 text-[#facc15] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs truncate">{issue.title}</div>
                          <div className="text-[11px] text-white/50 truncate">{issue.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {issue.state || 'issue'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Group 6: Quick Navigation Pages */}
          {filteredPages.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-white/40 tracking-wider uppercase flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-white/40" /> Navigation
              </div>
              <div className="flex flex-col gap-0.5 mt-1">
                {filteredPages.slice(0, 4).map((page) => {
                  const globalIdx = flatItems.findIndex((it) => it.title === page.title && it.to === page.to)
                  const isSelected = globalIdx === selectedIndex
                  return (
                    <div
                      key={`page-${page.to}`}
                      onClick={() => handleSelectItem(page)}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[8px] cursor-pointer transition-colors ${
                        isSelected ? 'bg-white/[0.14] text-white font-semibold' : 'hover:bg-white/[0.08] text-white/85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-white/40 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">{page.title}</div>
                          <div className="text-[11px] text-white/50 truncate">{page.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-white/40 font-mono">Jump</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-white/[0.1] bg-[#140207] flex items-center justify-between text-[11px] text-white/50">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono text-[10px]">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono text-[10px]">↵</kbd> Select
            </span>
          </div>
          <div>
            <span>Press <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono text-[10px]">ESC</kbd> to exit</span>
          </div>
        </div>
      </div>
    </div>
  )
}
