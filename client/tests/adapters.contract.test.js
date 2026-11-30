import assert from 'node:assert/strict'
import test from 'node:test'
import { schemas } from '../../shared/schemas.js'
import { httpAdapter } from '../src/services/api/httpAdapter.js'
import { mockAdapter } from '../src/services/api/mockAdapter.js'

const routes = new Map([
  ['GET /api/v1/session', () => mockAdapter.getSession()],
  ['POST /api/v1/auth/github', () => mockAdapter.startGithubSignIn()],
  ['PUT /api/v1/students/profile', () => mockAdapter.updateStudentProfile({ name: 'Aarav Mehta', year: 3, section: 'A' })],
  ['POST /api/v1/eligibility', () => mockAdapter.verifyEligibility('faculty-approval')],
  ['POST /api/v1/consents', () => mockAdapter.saveConsent(true)],
  ['GET /api/v1/goals/weekly', () => mockAdapter.getFocusGoal()],
  ['PUT /api/v1/goals/weekly', () => mockAdapter.saveFocusGoal('3 active days')],
  ['GET /api/v1/dashboard', () => mockAdapter.getDashboard()],
  ['GET /api/v1/analytics/department', () => mockAdapter.getDepartmentAnalytics({ year: '3' })],
  ['GET /api/v1/students', () => mockAdapter.listStudents({ page: 1, limit: 10 })],
  ['GET /api/v1/students/student-001', () => mockAdapter.getStudent('student-001')],
  ['GET /api/v1/students/student-001/contributions', () => mockAdapter.getStudentContributions('student-001', { from: '2026-11-01', to: '2026-11-07' })],
  ['GET /api/v1/analytics/contributions', () => mockAdapter.getCohortContributions({ year: '3', aggregation: 'average', from: '2026-11-01', to: '2026-11-07' })],
  ['GET /api/v1/repositories', () => mockAdapter.listRepositories({ page: 1, limit: 10 })],
  ['PUT /api/v1/repositories/selection', (init) => {
    const body = JSON.parse(init.body)
    return body.ids ? mockAdapter.selectRepositories(body.ids) : mockAdapter.updateRepositorySelection(body.id, body.selected)
  }],
  ['POST /api/v1/sync/refresh', () => mockAdapter.startSync()],
  ['GET /api/v1/projects', () => mockAdapter.listProjects({ page: 1, limit: 10 })],
  ['POST /api/v1/projects', () => mockAdapter.createProject({ name: 'Contract test', description: 'Adapter parity' })],
  ['POST /api/v1/projects/project-1/feedback', () => mockAdapter.addMentorFeedback('project-1', 'Contract test')],
  ['POST /api/v1/skills/declarations', () => mockAdapter.declareSkill('React')],
  ['POST /api/v1/skills/reviews', () => mockAdapter.requestSkillReview('React')],
  ['PUT /api/v1/portfolio', () => mockAdapter.updatePortfolio({ public: false, items: ['skills'] })],
  ['PUT /api/v1/privacy/visibility', () => mockAdapter.updateProfileVisibility(true)],
  ['GET /api/v1/reports/weekly', () => mockAdapter.getReport('weekly')],
  ['POST /api/v1/reports/export', () => mockAdapter.exportReport({ period: 'weekly' })],
  ['GET /api/v1/notifications', () => mockAdapter.getNotifications()],
  ['PATCH /api/v1/notifications/preferences', () => mockAdapter.updateNotificationPreferences({ deadlines: true })],
  ['GET /api/v1/privacy', () => mockAdapter.getPrivacy()],
  ['GET /api/v1/club/events', () => mockAdapter.getEvents()],
  ['PUT /api/v1/club/events/e1/participation', () => mockAdapter.updateEventParticipation('e1', true)],
  ['GET /api/v1/audit', () => mockAdapter.getAudit()],
  ['GET /api/v1/sync/status', () => mockAdapter.getSyncStatus()],
  ['POST /api/v1/privacy/requests', () => mockAdapter.createDataRequest('Contract test action')],
  ['POST /api/v1/support-radar/student-001/check-in', () => mockAdapter.sendCheckin('student-001')],
])

test('mock and HTTP adapters return matching, schema-valid DTOs', async (context) => {
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const originalLocalStorage = globalThis.localStorage
  const stored = new Map()
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
  }
  await mockAdapter.startGithubLogin()
  globalThis.window = { location: { origin: 'http://localhost' } }
  globalThis.document = { cookie: '' }
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input)
    const route = `${init.method || 'GET'} ${url.pathname}`
    const resolver = routes.get(route)
    assert.ok(resolver, `Unexpected HTTP adapter request: ${route}`)
    return { ok: true, status: 200, json: () => resolver(init) }
  }
  context.after(() => {
    globalThis.fetch = originalFetch
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
    if (originalLocalStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = originalLocalStorage
  })

  const checks = [
    ['session', 'session', () => mockAdapter.getSession(), () => httpAdapter.getSession()],
    ['sign in', 'action', () => mockAdapter.startGithubSignIn(), () => httpAdapter.startGithubSignIn()],
    ['profile update', 'student', () => mockAdapter.updateStudentProfile({ name: 'Aarav Mehta', year: 3, section: 'A' }), () => httpAdapter.updateStudentProfile({ name: 'Aarav Mehta', year: 3, section: 'A' })],
    ['eligibility', 'action', () => mockAdapter.verifyEligibility('faculty-approval'), () => httpAdapter.verifyEligibility('faculty-approval')],
    ['consent', 'action', () => mockAdapter.saveConsent(true), () => httpAdapter.saveConsent(true)],
    ['weekly goal', 'goal', () => mockAdapter.getFocusGoal(), () => httpAdapter.getFocusGoal()],
    ['save goal', 'action', () => mockAdapter.saveFocusGoal('3 active days'), () => httpAdapter.saveFocusGoal('3 active days')],
    ['dashboard', 'dashboard', () => mockAdapter.getDashboard(), () => httpAdapter.getDashboard()],
    ['department analytics', 'dashboard', () => mockAdapter.getDepartmentAnalytics({ year: '3' }), () => httpAdapter.getDepartmentAnalytics({ year: '3' })],
    ['students', 'students', () => mockAdapter.listStudents({ page: 1, limit: 10 }), () => httpAdapter.listStudents({ page: 1, limit: 10 })],
    ['student', 'student', () => mockAdapter.getStudent('student-001'), () => httpAdapter.getStudent('student-001')],
    ['student contributions', 'contributions', () => mockAdapter.getStudentContributions('student-001', { from: '2026-11-01', to: '2026-11-07' }), () => httpAdapter.getStudentContributions('student-001', { from: '2026-11-01', to: '2026-11-07' })],
    ['cohort contributions', 'cohortContributions', () => mockAdapter.getCohortContributions({ year: '3', aggregation: 'average', from: '2026-11-01', to: '2026-11-07' }), () => httpAdapter.getCohortContributions({ year: '3', aggregation: 'average', from: '2026-11-01', to: '2026-11-07' })],
    ['repositories', 'repositories', () => mockAdapter.listRepositories({ page: 1, limit: 10 }), () => httpAdapter.listRepositories({ page: 1, limit: 10 })],
    ['action', 'action', () => mockAdapter.updateRepositorySelection('repo-1', false), () => httpAdapter.updateRepositorySelection('repo-1', false)],
    ['repository selection', 'action', () => mockAdapter.selectRepositories(['repo-1', 'repo-2']), () => httpAdapter.selectRepositories(['repo-1', 'repo-2'])],
    ['sync request', 'action', () => mockAdapter.startSync(), () => httpAdapter.startSync()],
    ['projects', 'projects', () => mockAdapter.listProjects({ page: 1, limit: 10 }), () => httpAdapter.listProjects({ page: 1, limit: 10 })],
    ['project', 'project', () => mockAdapter.createProject({ name: 'Contract test', description: 'Adapter parity' }), () => httpAdapter.createProject({ name: 'Contract test', description: 'Adapter parity' })],
    ['mentor feedback', 'action', () => mockAdapter.addMentorFeedback('project-1', 'Contract test'), () => httpAdapter.addMentorFeedback('project-1', 'Contract test')],
    ['skill declaration', 'action', () => mockAdapter.declareSkill('React'), () => httpAdapter.declareSkill('React')],
    ['skill review', 'action', () => mockAdapter.requestSkillReview('React'), () => httpAdapter.requestSkillReview('React')],
    ['portfolio', 'action', () => mockAdapter.updatePortfolio({ public: false, items: ['skills'] }), () => httpAdapter.updatePortfolio({ public: false, items: ['skills'] })],
    ['visibility', 'action', () => mockAdapter.updateProfileVisibility(true), () => httpAdapter.updateProfileVisibility(true)],
    ['report', 'report', () => mockAdapter.getReport('weekly'), () => httpAdapter.getReport('weekly')],
    ['report export', 'action', () => mockAdapter.exportReport({ period: 'weekly' }), () => httpAdapter.exportReport({ period: 'weekly' })],
    ['notifications', 'notifications', () => mockAdapter.getNotifications(), () => httpAdapter.getNotifications()],
    ['notification preferences', 'action', () => mockAdapter.updateNotificationPreferences({ deadlines: true }), () => httpAdapter.updateNotificationPreferences({ deadlines: true })],
    ['privacy', 'privacy', () => mockAdapter.getPrivacy(), () => httpAdapter.getPrivacy()],
    ['events', 'events', () => mockAdapter.getEvents(), () => httpAdapter.getEvents()],
    ['event participation', 'action', () => mockAdapter.updateEventParticipation('e1', true), () => httpAdapter.updateEventParticipation('e1', true)],
    ['support check-in', 'action', () => mockAdapter.sendCheckin('student-001'), () => httpAdapter.sendCheckin('student-001')],
    ['audit', 'audit', () => mockAdapter.getAudit(), () => httpAdapter.getAudit()],
    ['sync', 'sync', () => mockAdapter.getSyncStatus(), () => httpAdapter.getSyncStatus()],
    ['data request', 'action', () => mockAdapter.createDataRequest('Contract test action'), () => httpAdapter.createDataRequest('Contract test action')],
  ]

  for (const [name, schemaName, getMock, getHttp] of checks) {
    const [mockResult, httpResult] = await Promise.all([getMock(), getHttp()])
    const mockDto = schemas[schemaName].parse(mockResult)
    const httpDto = schemas[schemaName].parse(httpResult)
    assert.deepEqual(shapeOf(mockDto), shapeOf(httpDto), `${name} adapter response shapes differ`)
  }
})

test('contribution endpoints return a year of stable daily student and cohort activity', async () => {
  const end = new Date().toISOString().slice(0, 10)
  const from = new Date(Date.parse(`${end}T00:00:00.000Z`) - 364 * 86_400_000).toISOString().slice(0, 10)
  const student = await mockAdapter.getStudentContributions('student-001', { from, to: end })
  assert.equal(student.days.length, 365)
  assert.ok(student.days.every((day) => day.total === day.commits + day.prs + day.reviews + day.issues))
  assert.deepEqual(student, await mockAdapter.getStudentContributions('student-001', { from, to: end }))

  const params = { from: '2026-11-01', to: '2026-11-07', year: '3' }
  const sum = await mockAdapter.getCohortContributions({ ...params, aggregation: 'sum' })
  const average = await mockAdapter.getCohortContributions({ ...params, aggregation: 'average' })
  assert.equal(sum.aggregation, 'sum')
  assert.equal(average.aggregation, 'average')
  assert.equal(sum.students, average.students)
  assert.equal(sum.days.length, 7)
  for (let index = 0; index < sum.days.length; index += 1) {
    assert.ok(Math.abs(average.days[index].total * sum.students - sum.days[index].total) < 1)
  }
})

function shapeOf(value) {
  if (Array.isArray(value)) return value.length ? [shapeOf(value[0])] : []
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shapeOf(item)]))
  }
  return typeof value
}
