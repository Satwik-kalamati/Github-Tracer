import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X, ArrowRight, ShieldCheck, Check } from 'lucide-react'
import AppNavbar from './AppNavbar'
import AppSidebar, { MobileTabBar } from './AppSidebar'
import QuickSearchModal from './QuickSearchModal'
import CosmicBackground from '../shared/CosmicBackground'
import { Drawer } from '../shared/Modal'
import Toast from '../shared/Toast'
import ErrorBoundary from '../shared/ErrorBoundary'
import { api } from '../../services/api'
import { useUiStore } from '../../state/uiStore'

export const NotifyContext = React.createContext((msg) => {})
export const useNotify = () => React.useContext(NotifyContext)
export const SessionContext = React.createContext(null)
export const useSession = () => React.useContext(SessionContext)

export default function AppLayout({ session, setSession, children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const { theme } = useUiStore()

  const role = session?.user?.role || 'student'
  const isStudent = role === 'student'

  // Global Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false)
        setPrivacyOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const notify = (msg) => {
    setToastMessage(msg)
    window.clearTimeout(notify.timer)
    notify.timer = window.setTimeout(() => setToastMessage(''), 3500)
  }

  const handleSignOut = async () => {
    try {
      await api.signOut()
    } catch (_) {}
    setSession(null)
    navigate('/login')
  }

  // Quick navigation pages for Command Palette
  const searchablePages = isStudent
    ? [
        { label: 'Dashboard', to: '/student' },
        { label: 'Contribution Activity', to: '/student/activity' },
        { label: 'Growth Journey', to: '/student/journey' },
        { label: 'Skills & Evidence', to: '/student/skills' },
        { label: 'My Repositories', to: '/student/repositories' },
        { label: 'Projects & Milestones', to: '/student/projects' },
        { label: 'Project Progress Tracker', to: '/student/project-tracker' },
        { label: 'Developer Leaderboard', to: '/student/leaderboard' },
        { label: 'AI Developer Insights', to: '/student/insights' },
        { label: 'Weekly Report', to: '/student/weekly-report' },
        { label: 'Recent Commits', to: '/student/commits' },
        { label: 'Portfolio Showcase', to: '/student/portfolio' },
        { label: 'Data Passport', to: '/student/data-passport' },
        { label: 'Preferences', to: '/student/preferences' },
      ]
    : [
        { label: 'Faculty Overview', to: '/faculty' },
        { label: 'Student Directory', to: '/faculty/students' },
        { label: 'Department Activity', to: '/faculty/activity' },
        { label: 'Department Projects', to: '/faculty/projects' },
        { label: 'Project Tracker Kanban', to: '/faculty/project-tracker' },
        { label: 'Leaderboard', to: '/faculty/leaderboard' },
        { label: 'Skills Matrix', to: '/faculty/skills' },
        { label: 'Department Reports', to: '/faculty/reports' },
        { label: 'Weekly Review', to: '/faculty/weekly-report' },
        { label: 'Support Radar', to: '/faculty/support-radar' },
        { label: 'Cohort Comparison', to: '/faculty/cohorts' },
        { label: 'Privacy Audit Log', to: '/faculty/audit-log' },
        { label: 'Preferences', to: '/faculty/preferences' },
      ]

  const filteredPages = searchablePages.filter((p) =>
    p.label.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div
      data-theme={theme}
      className="relative min-h-screen bg-bg text-text flex flex-col font-sans overflow-x-hidden"
    >
      {/* Skip to Main Content Link for Keyboard Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:text-[#c8102e] focus:rounded-[6px] focus:font-bold focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>

      {/* Fixed Dim Cosmic Background for Inner Pages */}
      <CosmicBackground variant="dim" />

      <div className="relative z-10 flex min-h-screen w-full">
        {/* Role-aware Sidebar */}
        <AppSidebar
          session={session}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSignOut={handleSignOut}
        />

        {/* Right Main Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
          {/* Top Glass Navbar */}
          <AppNavbar
            session={session}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenPrivacy={() => setPrivacyOpen(true)}
            onSignOut={handleSignOut}
            notify={notify}
          />

          {/* Page Content with Staggered Entrance Transition */}
          <main
            id="main-content"
            tabIndex="-1"
            className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 focus:outline-none"
          >
            <ErrorBoundary>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full"
                >
                  <SessionContext.Provider value={session}>
                    <NotifyContext.Provider value={notify}>
                      {typeof children === 'function'
                        ? children({ notify })
                        : React.Children.map(children, (child) => {
                            if (React.isValidElement(child)) {
                              return React.cloneElement(child, { notify })
                            }
                            return child
                          })}
                    </NotifyContext.Provider>
                  </SessionContext.Provider>
                </motion.div>
              </AnimatePresence>
            </ErrorBoundary>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <MobileTabBar role={role} />

      {/* Global Quick Search Command Palette (Ctrl+K) */}
      <QuickSearchModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={role}
      />

      {/* Data Passport Drawer */}
      <Drawer
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Who can see my data"
        subtitle="Role-based visibility & privacy overview"
      >
        <div className="flex flex-col gap-4 text-sm font-sans text-white/80">
          <p>
            Your student profile strictly isolates your GitHub metrics. Repositories
            are included only when explicitly selected by you.
          </p>

          <div className="flex flex-col gap-2.5 p-3.5 rounded-[10px] bg-white/[0.06] border border-white/10">
            <div className="flex items-center gap-2 text-white font-semibold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#34d399]" />
              <span>Assigned Mentors</span>
            </div>
            <p className="text-xs text-white/70">
              Can view your profile, milestone deliverables, and selected projects.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 p-3.5 rounded-[10px] bg-white/[0.06] border border-white/10">
            <div className="flex items-center gap-2 text-white font-semibold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#fbbf24]" />
              <span>Department Coordinators</span>
            </div>
            <p className="text-xs text-white/70">
              Can view aggregate batch trends, attendance rates, and weekly reports.
            </p>
          </div>

          <Link
            to={isStudent ? '/student/data-passport' : '/faculty/audit-log'}
            onClick={() => setPrivacyOpen(false)}
            className="mt-2 inline-flex items-center justify-center font-bold text-xs py-2.5 px-4 rounded-[6px] border border-white/40 hover:bg-white hover:text-[#c8102e] transition-colors text-white"
          >
            Review Full Data Passport
          </Link>
        </div>
      </Drawer>

      {/* Global Toast */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage('')}
        />
      )}
    </div>
  )
}
