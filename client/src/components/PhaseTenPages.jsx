import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Trophy,
  Medal,
  Crown,
  Flame,
  Calendar,
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Network,
  Users,
  ShieldCheck,
  Check,
  Plus,
} from 'lucide-react'
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts'
import { api } from '../services/api'
import {
  useCohortContributions,
  useDashboard,
  useProjects,
  useStudentContributions,
  useStudents,
} from '../hooks/useCampusData'
import {
  OutlinedTitle,
  GlassCard,
  Button,
  Badge,
  PageHeader,
  ProgressBar,
} from './shared'

function QueryView({ query, children }) {
  if (query.isPending) {
    return (
      <div className="flex flex-col gap-4 animate-pulse">
        <div className="h-44 rounded-xl bg-surface-2" />
        <div className="h-64 rounded-xl bg-surface-2" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <GlassCard className="p-8 text-center text-[#fb7185]">
        <p className="font-bold">Information could not be loaded.</p>
        <p className="text-xs text-text-muted mt-1">{query.error.message}</p>
        <Button variant="secondary" size="sm" onClick={() => query.refetch()} className="mt-4">
          Try Again
        </Button>
      </GlassCard>
    )
  }
  return children(query.data)
}

/**
 * =========================================================================
 * 6. LEADERBOARD: Top-3 Podium with Glowing Crimson Medals + Ranked Table
 * =========================================================================
 */
export function LeaderboardPage({ role = 'student' }) {
  const dashboard = useDashboard()
  const [period, setPeriod] = useState('weekly')
  const [year, setYear] = useState('all')

  const topThree = [
    {
      rank: 1,
      name: 'Rohan Sharma',
      username: 'rohansh',
      year: 'Year 3',
      section: 'A',
      streak: 28,
      commits: 184,
      score: 98,
      avatar: 'RS',
      podiumHeight: 'h-48 md:h-56',
      badge: 'GOLD',
      color: 'border-[#fbbf24] shadow-[0_0_20px_rgba(251,191,36,0.35)]',
      iconColor: 'text-[#fbbf24]',
    },
    {
      rank: 2,
      name: 'Aarav Mehta',
      username: 'aaravdev',
      year: 'Year 3',
      section: 'A',
      streak: 24,
      commits: 156,
      score: 94,
      avatar: 'AM',
      podiumHeight: 'h-40 md:h-48',
      badge: 'SILVER',
      color: 'border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]',
      iconColor: 'text-text',
    },
    {
      rank: 3,
      name: 'Priya Iyer',
      username: 'priyaiyer',
      year: 'Year 2',
      section: 'B',
      streak: 19,
      commits: 132,
      score: 89,
      avatar: 'PI',
      podiumHeight: 'h-32 md:h-40',
      badge: 'BRONZE',
      color: 'border-[#fb7185] shadow-[0_0_15px_rgba(251,113,133,0.3)]',
      iconColor: 'text-[#fb7185]',
    },
  ]

  const rankedList = [
    { rank: 4, name: 'Ananya Deshmukh', username: 'ananyad', streak: 16, commits: 118, score: 86, section: 'A' },
    { rank: 5, name: 'Vikram Joshi', username: 'vjoshi', streak: 14, commits: 104, score: 82, section: 'C' },
    { rank: 6, name: 'Sneha Patel', username: 'sneha_p', streak: 12, commits: 96, score: 79, section: 'B' },
    { rank: 7, name: 'Kunal Verma', username: 'kverma', streak: 11, commits: 88, score: 76, section: 'A' },
    { rank: 8, name: 'Tanvi Nair', username: 'tanvin', streak: 9, commits: 82, score: 74, section: 'B' },
  ]

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="DEPARTMENT RANKINGS"
        title="Developer Leaderboard"
        description="Transparent scoring balanced across active days (40%), completed milestones (30%), pull requests (20%), and consistency (10%)."
        action={
          <div className="flex items-center gap-2 p-1 rounded-lg bg-surface-2 border border-border">
            <button
              onClick={() => setPeriod('weekly')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                period === 'weekly' ? 'bg-white text-[#c8102e] shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setPeriod('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                period === 'monthly' ? 'bg-white text-[#c8102e] shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setPeriod('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                period === 'all' ? 'bg-white text-[#c8102e] shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              All Time
            </button>
          </div>
        }
      />

      {/* TOP 3 PODIUM */}
      <GlassCard className="p-6 md:p-10 flex flex-col items-center">
        <span className="text-label font-semibold uppercase tracking-label text-[#ff4d6a] mb-6">
          {period.toUpperCase()} TOP CONTRIBUTORS
        </span>

        <div className="w-full max-w-3xl flex items-end justify-center gap-3 sm:gap-6 pt-8 pb-4">
          {/* 2nd Place (Left) */}
          <div className="flex-1 flex flex-col items-center">
            <div className="relative mb-3 flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#8b0a1e] border-2 border-white flex items-center justify-center font-bold text-base text-text shadow-lg">
                {topThree[1].avatar}
              </div>
              <span className="mt-1 font-bold text-xs text-text line-clamp-1">{topThree[1].name}</span>
              <span className="text-caption text-text-muted font-mono">@{topThree[1].username}</span>
            </div>
            <div
              className={`w-full rounded-t-xl bg-gradient-to-t from-white/[0.06] to-white/[0.14] border-t-2 border-x border-border flex flex-col items-center justify-between p-3 ${topThree[1].podiumHeight}`}
            >
              <div className="w-7 h-7 rounded-full bg-surface-2 border border-white flex items-center justify-center text-xs font-extrabold text-text">
                2
              </div>
              <div className="text-center">
                <div className="text-xl font-extrabold text-text tabular-nums">{topThree[1].score}</div>
                <div className="text-caption text-text-muted">Score</div>
              </div>
            </div>
          </div>

          {/* 1st Place (Center - Taller) */}
          <div className="flex-1 flex flex-col items-center">
            <div className="relative mb-3 flex flex-col items-center">
              <Crown className="w-7 h-7 text-[#fbbf24] mb-1 animate-pulse" />
              <div className="w-18 h-18 rounded-full bg-[#c8102e] border-3 border-[#fbbf24] flex items-center justify-center font-bold text-lg text-white shadow-[0_0_25px_rgba(251,191,36,0.5)]">
                {topThree[0].avatar}
              </div>
              <span className="mt-1 font-bold text-sm text-text line-clamp-1">{topThree[0].name}</span>
              <span className="text-caption text-[#fbbf24] font-mono">@{topThree[0].username}</span>
            </div>
            <div
              className={`w-full rounded-t-xl bg-gradient-to-t from-[#c8102e]/30 to-[#c8102e]/60 border-t-3 border-x border-[#fbbf24] flex flex-col items-center justify-between p-3 shadow-[0_0_30px_rgba(200,16,46,0.4)] ${topThree[0].podiumHeight}`}
            >
              <div className="w-8 h-8 rounded-full bg-[#fbbf24] text-[#1a0208] flex items-center justify-center text-sm font-black shadow-md">
                1
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-text tabular-nums">{topThree[0].score}</div>
                <div className="text-label text-text uppercase font-semibold tracking-label">Champion</div>
              </div>
            </div>
          </div>

          {/* 3rd Place (Right) */}
          <div className="flex-1 flex flex-col items-center">
            <div className="relative mb-3 flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#8b0a1e] border-2 border-[#fb7185] flex items-center justify-center font-bold text-base text-text shadow-lg">
                {topThree[2].avatar}
              </div>
              <span className="mt-1 font-bold text-xs text-text line-clamp-1">{topThree[2].name}</span>
              <span className="text-caption text-text-muted font-mono">@{topThree[2].username}</span>
            </div>
            <div
              className={`w-full rounded-t-xl bg-gradient-to-t from-white/[0.04] to-white/[0.12] border-t-2 border-x border-[#fb7185]/50 flex flex-col items-center justify-between p-3 ${topThree[2].podiumHeight}`}
            >
              <div className="w-7 h-7 rounded-full bg-[#fb7185]/30 border border-[#fb7185] flex items-center justify-center text-xs font-extrabold text-[#fb7185]">
                3
              </div>
              <div className="text-center">
                <div className="text-xl font-extrabold text-text tabular-nums">{topThree[2].score}</div>
                <div className="text-caption text-text-muted">Score</div>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* RANKED TABLE */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text">Full Cohort Standings</h2>
          <span className="text-xs text-text/65">Updated every 6 hours</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text font-sans">
            <thead className="bg-surface-2 text-[11px] uppercase tracking-wider text-text-muted border-b border-border font-bold">
              <tr>
                <th className="px-6 py-3.5">Rank</th>
                <th className="px-6 py-3.5">Student Developer</th>
                <th className="px-6 py-3.5">Section</th>
                <th className="px-6 py-3.5">Current Streak</th>
                <th className="px-6 py-3.5">Commits</th>
                <th className="px-6 py-3.5 text-right">Composite Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {rankedList.map((item) => (
                <tr key={item.rank} className="hover:bg-surface-2 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-text-muted">#{item.rank}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-text">{item.name}</div>
                    <div className="text-xs text-text-muted font-mono">@{item.username}</div>
                  </td>
                  <td className="px-6 py-4 text-text">Sec {item.section}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs text-text">
                      <Flame className="w-3.5 h-3.5 text-[#ff4d6a]" />
                      <span className="font-bold">{item.streak} days</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-text">{item.commits}</td>
                  <td className="px-6 py-4 text-right">
                    <Badge variant="accent" size="md">
                      {item.score} PTS
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}

/**
 * =========================================================================
 * 7. PROJECTS & MILESTONES: Kanban Board with Progress Rings & Deadlines
 * =========================================================================
 */
export function ProjectTrackerPage({ notify, role = 'student' }) {
  const projects = useProjects()
  const [view, setView] = useState('kanban') // 'kanban' | 'list'

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="MILESTONE MANAGEMENT"
        title="Project Tracker"
        description="Academic project deliverables, progress rings, deadline alerts, and faculty mentor feedback."
        action={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-2 border border-border">
              <button
                onClick={() => setView('kanban')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  view === 'kanban' ? 'bg-white text-[#c8102e] shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                Kanban
              </button>
              <button
                onClick={() => setView('list')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  view === 'list' ? 'bg-white text-[#c8102e] shadow-sm' : 'text-text-muted hover:text-text'
                }`}
              >
                List View
              </button>
            </div>
            <Link to="/student/projects">
              <Button variant="primary" size="sm" icon={Plus}>
                New Project
              </Button>
            </Link>
          </div>
        }
      />

      <QueryView query={projects}>
        {(data) => {
          const items = data.items || []

          if (view === 'kanban') {
            const columns = [
              { id: 'planned', title: 'Planned / Ideation', badge: 'neutral' },
              { id: 'in_progress', title: 'In Active Sprint', badge: 'accent' },
              { id: 'review', title: 'Pending Faculty Review', badge: 'warning' },
              { id: 'completed', title: 'Completed Deliverables', badge: 'success' },
            ]

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {columns.map((col) => {
                  const colProjects = items.filter((p) => {
                    if (col.id === 'completed') return p.progress === 100
                    if (col.id === 'review') return p.progress > 70 && p.progress < 100
                    if (col.id === 'in_progress') return p.progress > 0 && p.progress <= 70
                    return p.progress === 0
                  })

                  return (
                    <div key={col.id} className="flex flex-col gap-3.5">
                      <div className="flex items-center justify-between pb-2 border-b border-border">
                        <span className="font-bold text-xs uppercase tracking-wider text-text">
                          {col.title}
                        </span>
                        <Badge size="sm" variant={col.badge}>
                          {colProjects.length}
                        </Badge>
                      </div>

                      <div className="flex flex-col gap-3">
                        {colProjects.map((p) => (
                          <GlassCard key={p.id} hoverable className="p-4 flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-semibold text-base text-text line-clamp-1">{p.name}</h3>
                              <span className="font-mono text-xs font-bold text-text">
                                {p.progress}%
                              </span>
                            </div>

                            <p className="text-sm font-normal text-text/[0.78] line-clamp-2 leading-[1.6]">{p.description}</p>

                            <ProgressBar progress={p.progress} showValue={false} />

                            <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-text/65">
                              <span>{p.milestones?.length || 3} Milestones</span>
                              <Link
                                to={`/student/projects/${p.id}`}
                                className="text-text hover:text-[#ff4d6a] font-semibold flex items-center gap-0.5"
                              >
                                View <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </GlassCard>
                        ))}

                        {colProjects.length === 0 && (
                          <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-text-muted">
                            No projects in this stage
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          }

          // List View
          return (
            <div className="flex flex-col gap-3.5">
              {items.map((p) => (
                <GlassCard key={p.id} hoverable className="p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {/* Circular Progress Ring */}
                    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-text/10"
                          strokeWidth="3.5"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          className="text-[#ff4d6a]"
                          strokeDasharray={`${p.progress}, 100`}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <span className="absolute font-mono text-caption font-bold text-text">
                        {p.progress}%
                      </span>
                    </div>

                    <div>
                      <h3 className="font-semibold text-base text-text">{p.name}</h3>
                      <p className="text-sm font-normal text-text/[0.78] line-clamp-1 leading-[1.6]">{p.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <Badge variant={p.progress === 100 ? 'completed' : p.progress > 0 ? 'in-progress' : 'planning'}>
                      {p.progress === 100 ? 'Completed' : p.progress > 0 ? 'In progress' : 'Planning'}
                    </Badge>
                    <Link to={`/student/projects/${p.id}`}>
                      <Button variant="secondary" size="sm">
                        Manage
                      </Button>
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          )
        }}
      </QueryView>
    </div>
  )
}

/**
 * =========================================================================
 * 8. SKILLS / TECHNOLOGIES: Recharts Radar Matrix + Proficiency Chips
 * =========================================================================
 */
export function FacultySkillsPage() {
  const dashboard = useDashboard()

  const radarData = [
    { subject: 'Frontend (React/TS)', A: 92, fullMark: 100 },
    { subject: 'Backend (Node/Go)', A: 84, fullMark: 100 },
    { subject: 'Database (Atlas/SQL)', A: 78, fullMark: 100 },
    { subject: 'DevOps & CI/CD', A: 68, fullMark: 100 },
    { subject: 'System Design', A: 74, fullMark: 100 },
    { subject: 'Testing (E2E/Unit)', A: 88, fullMark: 100 },
  ]

  const technologies = [
    { name: 'TypeScript', proficiency: 92, category: 'Language', count: '48 repos' },
    { name: 'React 19', proficiency: 88, category: 'Framework', count: '36 repos' },
    { name: 'Node.js Express', proficiency: 85, category: 'Runtime', count: '42 repos' },
    { name: 'MongoDB Atlas', proficiency: 80, category: 'Database', count: '30 repos' },
    { name: 'Tailwind CSS', proficiency: 94, category: 'Styling', count: '52 repos' },
    { name: 'BullMQ / Redis', proficiency: 72, category: 'Queue', count: '18 repos' },
  ]

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="CURRICULUM MAPPING"
        title="Skill Development Matrix"
        description="Comprehensive developer radar mapping demonstrated engineering signals and verified competency levels."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-base font-bold text-text">Competency Radar</h2>
              <p className="text-xs text-text-muted">Verified across academic codebases</p>
            </div>
            <Badge variant="accent">BENCHMARK: CSE 2026</Badge>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.2)" />
                <PolarAngleAxis dataKey="subject" stroke="#ffffff" fontSize={11} />
                <PolarRadiusAxis stroke="rgba(255,255,255,0.3)" />
                <Radar
                  name="Cohort Average"
                  dataKey="A"
                  stroke="#ffffff"
                  fill="#c8102e"
                  fillOpacity={0.65}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Proficiency Chips & Bars */}
        <GlassCard className="p-6">
          <h2 className="text-base font-bold text-text mb-4">Detected Tech Stack</h2>
          <div className="flex flex-col gap-4">
            {technologies.map((tech) => (
              <div key={tech.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text">{tech.name}</span>
                    <Badge size="sm" variant="neutral">
                      {tech.category}
                    </Badge>
                  </div>
                  <span className="font-mono text-text">{tech.proficiency}%</span>
                </div>
                <div className="w-full bg-surface-2 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] h-full rounded-full"
                    style={{ width: `${tech.proficiency}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

/**
 * =========================================================================
 * 9. WEEKLY REPORT: Summaries & One-Click PDF Download
 * =========================================================================
 */
export function WeeklyReportPage({ notify, role = 'student' }) {
  const dashboard = useDashboard()
  const [downloading, setDownloading] = useState(false)

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await api.exportReport({ period: 'weekly', format: 'pdf' })
      notify?.('PDF report downloaded successfully.')
    } catch (err) {
      notify?.(`Report generation notice: ${err.message}`)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="EXECUTIVE SUMMARY"
        title="Weekly Academic Report"
        description="Comprehensive audit of developer activity, milestones closed, and pull request throughput."
        action={
          <Button
            variant="primary"
            size="md"
            onClick={handleDownload}
            loading={downloading}
            icon={Download}
          >
            Download PDF
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="p-6 text-center">
          <span className="text-xs uppercase font-bold text-text-muted">Milestones Closed</span>
          <div className="text-4xl font-extrabold text-text my-2 tabular-nums">14</div>
          <Badge size="sm" variant="success">
            +22% VS LAST WEEK
          </Badge>
        </GlassCard>

        <GlassCard className="p-6 text-center">
          <span className="text-xs uppercase font-bold text-text-muted">PRs Merged</span>
          <div className="text-4xl font-extrabold text-text my-2 tabular-nums">38</div>
          <Badge size="sm" variant="accent">
            ACTIVE REVIEW
          </Badge>
        </GlassCard>

        <GlassCard className="p-6 text-center">
          <span className="text-xs uppercase font-bold text-text-muted">Department Velocity</span>
          <div className="text-4xl font-extrabold text-text my-2 tabular-nums">94%</div>
          <Badge size="sm" variant="success">
            ON SCHEDULE
          </Badge>
        </GlassCard>
      </div>

      <GlassCard className="p-8">
        <h2 className="text-lg font-bold text-text mb-3">Weekly Review Insights</h2>
        <p className="text-sm text-text-muted leading-relaxed mb-4">
          This report compiles real-time telemetry from assigned repositories. During this
          period, 89% of enrolled students committed code, with average sprint velocity
          exceeding the departmental baseline.
        </p>
        <div className="p-4 rounded-xl bg-surface-2 border border-border text-xs text-text">
          <strong>Compliance statement:</strong> Individual metrics are aggregated strictly
          according to campus privacy and data passport policies.
        </div>
      </GlassCard>
    </div>
  )
}

/**
 * =========================================================================
 * AI INSIGHTS, ROADMAP & COLLABORATION
 * =========================================================================
 */
export function InsightsPage({ role = 'student' }) {
  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="INTELLIGENCE"
        title="AI Developer Insights"
        description="Explainable code architecture patterns, developer archetypes, and personalized skill trajectories."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="p-6">
          <Sparkles className="w-6 h-6 text-[#ff4d6a] mb-3" />
          <h3 className="font-bold text-base text-text">Full-Stack Architect</h3>
          <p className="text-xs text-text-muted mt-1">
            Strong consistency across TypeScript frontends, Express APIs, and Mongoose data layers.
          </p>
        </GlassCard>

        <GlassCard className="p-6">
          <TrendingUp className="w-6 h-6 text-[#34d399] mb-3" />
          <h3 className="font-bold text-base text-text">Score: 94 / 100</h3>
          <p className="text-xs text-text-muted mt-1">
            High velocity commit rhythm with low defect rollback frequency.
          </p>
        </GlassCard>

        <GlassCard className="p-6">
          <Network className="w-6 h-6 text-[#fbbf24] mb-3" />
          <h3 className="font-bold text-base text-text">Recommended Next Skill</h3>
          <p className="text-xs text-text-muted mt-1">
            Docker containerization and Redis queue caching to complete backend mastery.
          </p>
        </GlassCard>
      </div>
    </div>
  )
}

export function RoadmapPage() {
  const steps = [
    { title: 'Add API documentation & Swagger specs', state: 'Completed' },
    { title: 'Integrate automated BullMQ background jobs', state: 'In Progress' },
    { title: 'Implement E2E testing with Playwright', state: 'Upcoming' },
  ]

  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="LEARNING JOURNEY"
        title="Learning Roadmap"
        description="Curriculum roadmap aligned with industry expectations."
      />

      <div className="flex flex-col gap-4">
        {steps.map((step, idx) => (
          <GlassCard key={idx} className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-[#c8102e]/30 border border-[#ff4d6a]/40 flex items-center justify-center font-bold text-xs text-white">
                {idx + 1}
              </span>
              <span className="font-bold text-sm text-text">{step.title}</span>
            </div>
            <Badge variant={step.state === 'Completed' ? 'success' : 'warning'}>
              {step.state}
            </Badge>
          </GlassCard>
        ))}
      </div>
    </div>
  )
}

export function CollaborationPage({ role = 'student' }) {
  return (
    <div className="flex flex-col gap-6 select-none font-sans">
      <PageHeader
        eyebrow="PEER NETWORK"
        title="Collaboration Matrix"
        description="Connections are shown only for students who explicitly opt into peer discovery."
      />

      <GlassCard className="p-8 text-center">
        <Users className="w-10 h-10 text-[#ff4d6a] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-text">Collaboration Network Active</h2>
        <p className="text-xs text-text-muted max-w-md mx-auto mt-1 mb-5">
          Shared repository pull requests, code reviews, and project partnerships are indexed
          with your consent.
        </p>
        <Badge variant="success">OPTED IN</Badge>
      </GlassCard>
    </div>
  )
}
