# Campus Atlas frontend plan

## Page map

| Route | Audience | Purpose |
| --- | --- | --- |
| `/` | Student | Personal dashboard, activity, skills, repositories, projects, and sync status |
| `/onboarding` | Student | GitHub sign-in demo, academic details, eligibility, consent, repository selection, first sync |
| `/journey` | Student | Growth journey, weekly focus goal, and Sunday brief |
| `/skills` | Student | Skill constellation and evidence by detected, declared, and verified state |
| `/repositories` | Student | Shared repository selection, repository analytics, and health checklist |
| `/projects` | Student, faculty | Projects, milestones, and mentor feedback |
| `/portfolio` | Student | Opt-in public showcase controls and resume summary |
| `/privacy` | Student | Data passport, visibility, access history, and data requests |
| `/department` | Faculty, coordinator | Department analytics and technology skyline |
| `/students` | Faculty, coordinator | Searchable, filterable, paginated student directory |
| `/support` | Faculty, coordinator | Explainable support suggestions and check-in templates |
| `/cohorts` | Faculty, coordinator | Cohort-level technology and project comparison |
| `/reports` | Faculty, coordinator | Weekly/monthly reports and audited export preview |
| `/club` | Coordinator | Opt-in club events, challenges, and participation |
| `/sync` | System administrator | Sync status and actionable operational errors |

## Component map

- `AppShell`: responsive sidebar/bottom navigation, role switcher, command palette, notification center, and theme controls.
- `PageHeader`, `Panel`, `MetricCard`, `StatusPill`, `EmptyState`, `ErrorState`: shared UI kit.
- `ContributionCity`, `SkillConstellation`, `DepartmentSkyline`: lazy 3D views with 2D/table fallbacks, reset controls, and accessible summaries.
- `TrendChart`, `CommitList`, `RepositoryList`, `MilestoneList`, `EvidenceList`: data-focused reusable views.
- `OnboardingFlow`, `FocusGoalForm`, `PrivacyControls`, `ReportBuilder`, `SupportRadar`: task-specific accessible interfaces.

## Design tokens

CSS custom properties in `client/src/index.css` are the single source for the cool-stone / navy / brass light theme and lifted-navy dark theme. The UI uses Public Sans/system fallbacks for controls, Newsreader/system fallbacks for display text, slate secondary text, teal for healthy/verified states, brick for warnings, an 8px spacing rhythm, thin borders, and restrained radii/shadows. Data states always include labels and shapes in addition to color.

## Contract and data boundaries

- `shared/openapi.yaml` defines versioned `/api/v1` routes before frontend data access.
- `shared/schemas.js` validates DTO responses; it contains no MongoDB documents or token fields.
- `client/src/services/api/` is the only frontend data gateway. Mock and HTTP adapters implement the same contract; hooks validate adapter outputs.
- `VITE_DATA_SOURCE=mock` is the default. `VITE_API_BASE_URL` configures the future HTTP adapter.
- Synthetic data is used for the demo. No real GitHub access, AI provider, leaderboard, or backend is enabled.

## Frontend folder tree

```text
client/src/
  components/       shared shell, charts, cards, and accessible states
  features/         dashboard, onboarding, projects, privacy, and staff screens
  hooks/            TanStack Query hooks over the API gateway
  services/api/     mockAdapter, httpAdapter, and adapter selection
  state/            UI-only Zustand state
  App.jsx
  index.css
shared/
  openapi.yaml
  schemas.js
```

## Delivery order

1. Contract, route/page map, component map, tokens, and folder plan.
2. Design system, application shell, themes, and common UI states.
3. Mock adapter, shared response validation, and 60 synthetic students.
4. Onboarding flow.
5. Student dashboard and contribution/skill analytics.
6. Growth, goals, repo health, portfolio, privacy/data passport, and weekly digest.
7. Projects, milestones, feedback, and time-based repository view.
8. Faculty/coordinator dashboards, directory, support radar, reports, cohorts, and club.
9. Command palette, notifications, PWA shell, accessibility modes, and performance polish.

The backend is intentionally not part of this delivery; it starts only after frontend approval.
