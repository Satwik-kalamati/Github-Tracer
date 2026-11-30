import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const appPath = path.join(root, 'client/src/App.jsx')
const app = fs.readFileSync(appPath, 'utf8')
const activity = fs.readFileSync(path.join(root, 'client/src/components/ContributionActivity.jsx'), 'utf8')
const api = fs.readFileSync(path.join(root, 'client/src/services/api/index.js'), 'utf8')
const routesDoc = fs.readFileSync(path.join(root, 'ROUTES.md'), 'utf8')
const failures = []

const documentedRoutes = [...routesDoc.matchAll(/\| `([^`]+)` \|/g)].map((match) => match[1])
const implementedRoutes = [...app.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1])

for (const route of documentedRoutes) {
  if (route.includes(':')) continue
  if (!implementedRoutes.includes(route)) failures.push(`ROUTES.md route is missing from App.jsx: ${route}`)
}

for (const route of implementedRoutes) {
  if (route === '*' || route === '404') continue
  if (!documentedRoutes.includes(route)) failures.push(`App.jsx route is missing from ROUTES.md: ${route}`)
}

if (/href\s*=\s*["']#["']/.test(app)) failures.push('Found href="#"')
if (/setRole|Student view|Switch demo view|campus-role/.test(app)) failures.push('Found a role-switching control or role state reference')
if (/onClick=\{(?:\(\)\s*=>\s*)?\{\s*\}\}/.test(app)) failures.push('Found an empty inline handler')
for (const endpoint of ['getStudentContributions', 'getCohortContributions']) {
  if (!api.includes(endpoint)) failures.push(`Contribution adapter method is missing: ${endpoint}`)
}
for (const route of ['/student/activity', '/faculty/activity']) {
  if (!implementedRoutes.includes(route)) failures.push(`Contribution activity route is missing: ${route}`)
}
if (!activity.includes('onKeyDown') || !activity.includes('aria-label={title}') || !activity.includes('Table view')) {
  failures.push('Contribution activity must include keyboard, accessible tooltip, and table support')
}
if (!app.includes("VITE_FEATURE_LEADERBOARD === 'true'")) failures.push('Leaderboard navigation and routes must remain feature-flagged')

const plainButtons = [...app.matchAll(/<button\b([^>]*)>/g)].filter((match) =>
  !match[1].includes('onClick') &&
  !match[1].includes('type="submit"') &&
  !match[1].includes('type="button"')
)
if (plainButtons.length) failures.push(`Found ${plainButtons.length} button(s) without type, onClick, or submit behavior`)

if (failures.length) {
  console.error('Frontend route audit failed:')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`Frontend route audit passed: ${documentedRoutes.length} documented routes, ${implementedRoutes.length} implemented routes.`)
