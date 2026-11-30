import { useEffect, useState } from 'react'
import { Route, Routes, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { api } from './services/api'
import AppLayout from './components/layout/AppLayout'
import LandingPage from './components/pages/LandingPage'
import LoginPage from './components/pages/LoginPage'
import RegisterStudentPage from './components/pages/RegisterStudentPage'
import AdminStudentsPage from './components/pages/AdminStudentsPage'
import AdminFacultyPage from './components/pages/AdminFacultyPage'
import AdminAuditPage from './components/pages/AdminAuditPage'
import StyleguidePage from './components/pages/StyleguidePage'
import StudentDashboard from './components/pages/StudentDashboard'
import FacultyDashboard from './components/pages/FacultyDashboard'
import ContributionActivity from './components/ContributionActivity'
import {
  CollaborationPage,
  FacultySkillsPage,
  InsightsPage,
  LeaderboardPage,
  ProjectTrackerPage,
  RoadmapPage,
  WeeklyReportPage,
} from './components/PhaseTenPages'
import RepositoriesPage from './components/pages/RepositoriesPage'
import RepositoryDetail from './components/pages/RepositoryDetailPage'
import PullRequestsPage from './components/pages/PullRequestsPage'
import IssuesPage from './components/pages/IssuesPage'
import ContributorsPage from './components/pages/ContributorsPage'
import RankingsPage from './components/pages/RankingsPage'
import ActivityPage from './components/pages/ActivityPage'
import AnalyticsPage from './components/pages/AnalyticsPage'
import {
  CommitsPage,
  DirectoryPage,
  StudentDetail,
  ForbiddenPage,
  NotFoundPage,
} from './components/pages/InnerPages'
import {
  JourneyPage,
  SkillsPage,
  StudentProjects,
  ProjectDetail,
  FacultyProjects,
  FacultyProjectDetail,
  PortfolioPage,
  PrivacyPage,
  ConnectGithub,
  PreferencesPage,
  NotificationsPage,
  SupportPage,
  CohortsPage,
  ReportsPage,
  ClubPage,
  AuditPage,
} from './components/pages/FeaturePages'
import './App.css'

function Loading() {
  return (
    <div
      className="min-h-screen bg-bg text-text flex flex-col items-center justify-center gap-3"
      role="status"
      aria-label="Loading content"
    >
      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full bg-accent animate-ping" />
        <span className="w-3 h-3 rounded-full bg-accent animate-pulse" />
        <span className="w-3 h-3 rounded-full bg-text animate-pulse" />
      </div>
      <span className="text-xs font-mono text-text-muted tracking-wider uppercase">Loading Campus...</span>
    </div>
  )
}

function GuardedShell({ session, setSession }) {
  const location = useLocation()
  const role = session?.user?.role || 'student'
  const path = location.pathname
  if (role === 'student' && (path.startsWith('/faculty') || path.startsWith('/admin'))) return <Navigate to="/403" replace />
  if (role !== 'student' && path.startsWith('/student')) return <Navigate to="/403" replace />
  if (role !== 'admin' && path.startsWith('/admin')) return <Navigate to="/403" replace />

  return (
    <AppLayout session={session} setSession={setSession}>
      {({ notify }) => (
        <Routes>
          {/* Student Routes */}
          <Route path="/student" element={<StudentDashboard session={session} notify={notify} />} />
          <Route path="/student/activity" element={<ActivityPage role="student" notify={notify} />} />
          <Route path="/student/journey" element={<JourneyPage />} />
          <Route path="/student/skills" element={<SkillsPage notify={notify} />} />
          <Route path="/student/repositories" element={<RepositoriesPage notify={notify} />} />
          <Route path="/student/repositories/:id" element={<RepositoryDetail />} />
          <Route path="/student/projects" element={<StudentProjects notify={notify} />} />
          <Route path="/student/project-tracker" element={<ProjectTrackerPage notify={notify} role={role} />} />
          <Route path="/student/projects/:id" element={<ProjectDetail notify={notify} />} />
          <Route path="/student/portfolio" element={<PortfolioPage notify={notify} />} />
          <Route path="/student/insights" element={<InsightsPage role="student" />} />
          <Route path="/student/analytics" element={<AnalyticsPage role="student" notify={notify} />} />
          <Route path="/student/roadmap" element={<RoadmapPage />} />
          <Route path="/student/weekly-report" element={<WeeklyReportPage notify={notify} role="student" />} />
          <Route path="/student/collaboration" element={<CollaborationPage role="student" />} />
          {(import.meta.env.VITE_FEATURE_LEADERBOARD === 'true' || import.meta.env.VITE_FEATURE_LEADERBOARD !== 'false') && (
            <>
              <Route path="/student/leaderboard" element={<RankingsPage role="student" notify={notify} />} />
              <Route path="/student/rankings" element={<RankingsPage role="student" notify={notify} />} />
            </>
          )}
          <Route path="/student/contributors" element={<ContributorsPage role="student" notify={notify} />} />
          <Route path="/student/data-passport" element={<PrivacyPage />} />
          <Route path="/student/connect-github" element={<ConnectGithub notify={notify} />} />
          <Route path="/student/preferences" element={<PreferencesPage notify={notify} />} />
          <Route path="/student/notifications" element={<NotificationsPage />} />
          <Route path="/student/commits" element={<CommitsPage />} />
          <Route path="/student/pull-requests" element={<PullRequestsPage role="student" notify={notify} />} />
          <Route path="/student/issues" element={<IssuesPage role="student" notify={notify} />} />

          {/* Faculty Routes */}
          <Route path="/faculty" element={<FacultyDashboard notify={notify} />} />
          <Route path="/faculty/activity" element={<ActivityPage role="faculty" notify={notify} />} />
          <Route path="/faculty/students" element={<AdminStudentsPage isReadOnly={true} notify={notify} />} />
          <Route path="/faculty/students/:id" element={<StudentDetail />} />
          <Route path="/faculty/projects" element={<FacultyProjects />} />
          <Route path="/faculty/project-tracker" element={<ProjectTrackerPage notify={notify} role={role} />} />
          <Route path="/faculty/projects/:id" element={<FacultyProjectDetail />} />
          <Route path="/faculty/support-radar" element={<SupportPage notify={notify} />} />
          <Route path="/faculty/cohorts" element={<CohortsPage />} />
          <Route path="/faculty/skills" element={<FacultySkillsPage />} />
          <Route path="/faculty/insights" element={<InsightsPage role="faculty" />} />
          <Route path="/faculty/weekly-report" element={<WeeklyReportPage notify={notify} role="faculty" />} />
          <Route path="/faculty/collaboration" element={<CollaborationPage role="faculty" />} />
          {(import.meta.env.VITE_FEATURE_LEADERBOARD === 'true' || import.meta.env.VITE_FEATURE_LEADERBOARD !== 'false') && (
            <>
              <Route path="/faculty/leaderboard" element={<RankingsPage role={role} notify={notify} />} />
              <Route path="/faculty/rankings" element={<RankingsPage role={role} notify={notify} />} />
            </>
          )}
          <Route path="/faculty/reports" element={<ReportsPage notify={notify} />} />
          <Route path="/faculty/club" element={<ClubPage notify={notify} />} />
          <Route path="/faculty/audit-log" element={<AdminAuditPage />} />
          <Route path="/faculty/preferences" element={<PreferencesPage notify={notify} />} />
          <Route path="/faculty/settings" element={<PreferencesPage notify={notify} />} />
          <Route path="/faculty/notifications" element={<NotificationsPage />} />
          <Route path="/faculty/repositories" element={<RepositoriesPage role="faculty" notify={notify} />} />
          <Route path="/faculty/repositories/:id" element={<RepositoryDetail role="faculty" notify={notify} />} />
          <Route path="/faculty/commits" element={<CommitsPage role="faculty" />} />
          <Route path="/faculty/pull-requests" element={<PullRequestsPage role="faculty" notify={notify} />} />
          <Route path="/faculty/issues" element={<IssuesPage role="faculty" notify={notify} />} />
          <Route path="/faculty/contributors" element={<ContributorsPage role="faculty" notify={notify} />} />
          <Route path="/faculty/analytics" element={<AnalyticsPage role="faculty" notify={notify} />} />

          {/* Unified Global Aliases */}
          <Route path="/repositories" element={<RepositoriesPage role={role} notify={notify} />} />
          <Route path="/repositories/:id" element={<RepositoryDetail role={role} notify={notify} />} />
          <Route path="/commits" element={<CommitsPage role={role} notify={notify} />} />
          <Route path="/pull-requests" element={<PullRequestsPage role={role} notify={notify} />} />
          <Route path="/issues" element={<IssuesPage role={role} notify={notify} />} />
          <Route path="/contributors" element={<ContributorsPage role={role} notify={notify} />} />
          <Route path="/rankings" element={<RankingsPage role={role} notify={notify} />} />
          <Route path="/leaderboard" element={<RankingsPage role={role} notify={notify} />} />
          <Route path="/activity" element={<ActivityPage role={role} notify={notify} />} />
          <Route path="/analytics" element={<AnalyticsPage role={role} notify={notify} />} />

          {/* Admin Routes */}
          <Route path="/admin" element={<FacultyDashboard notify={notify} />} />
          <Route path="/admin/dashboard" element={<FacultyDashboard notify={notify} />} />
          <Route path="/admin/students/new" element={<RegisterStudentPage notify={notify} />} />
          <Route path="/admin/students" element={<AdminStudentsPage notify={notify} />} />
          <Route path="/admin/faculty" element={<AdminFacultyPage notify={notify} />} />
          <Route path="/admin/audit" element={<AdminAuditPage notify={notify} />} />

          {/* Fallbacks */}
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      )}
    </AppLayout>
  )
}

export default function App() {
  const location = useLocation()
  const [session, setSession] = useState(undefined)
  const sessionEnded = new URLSearchParams(location.search).get('ended') === '1'

  useEffect(() => {
    let active = true
    const fallbackTimer = setTimeout(() => {
      if (active) setSession(null)
    }, 3500)

    api
      .getSession()
      .then((value) => {
        if (active) {
          clearTimeout(fallbackTimer)
          setSession(value)
        }
      })
      .catch(() => {
        if (active) {
          clearTimeout(fallbackTimer)
          setSession(null)
        }
      })

    return () => {
      active = false
      clearTimeout(fallbackTimer)
    }
  }, [])

  if (session === undefined) return <Loading />

  return (
    <Routes>
      <Route
        path="/"
        element={
          session?.user ? (
            <Navigate to={session.user.role === 'student' ? '/student' : '/faculty'} replace />
          ) : (
            <LandingPage />
          )
        }
      />
      <Route
        path="/login"
        element={
          session?.user ? (
            <Navigate to={session.user.role === 'student' ? '/student' : '/faculty'} replace />
          ) : (
            <LoginPage session={session} setSession={setSession} sessionEnded={sessionEnded} />
          )
        }
      />
      <Route path="/styleguide" element={<StyleguidePage />} />
      <Route
        path="/dashboard"
        element={
          session?.user ? (
            <Navigate to={session.user.role === 'student' ? '/student' : '/faculty'} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route
        path="*"
        element={
          session?.user ? (
            <GuardedShell session={session} setSession={setSession} />
          ) : (
            <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
          )
        }
      />
    </Routes>
  )
}
