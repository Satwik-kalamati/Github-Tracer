# UX enhancement pass

## What changed and how to disable it

| Section | Implemented | Where | Disable or adjust |
|---|---|---|---|
| 1. Activation | Added a four-step getting-started card with completion ring and direct links; it collapses when complete. Reworked the sync notice to be non-blocking and added clearer text-led empty states. | `client/src/App.jsx`, `client/src/App.css` | Dismiss the getting-started card with its close button. |
| 2. Navigation and speed | Expanded the command palette to search pages, students (staff roles), repositories, projects, and report/share actions; recent pages appear first. Added arrow-key selection, `/`, `?`, `G` then `O`/`P`, previous-page navigation, scroll restoration, directory filter/sort query parameters, and persisted role/theme/density. Repository sharing, weekly goals, and notification settings update optimistically and roll back on failure. | `client/src/App.jsx`, `client/src/hooks/useCampusData.js`, `client/src/state/uiStore.js` | Change stored preferences in Preferences; use browser history/back and clear URL query parameters to reset context. |
| 3. Data clarity | Added chart takeaways, calculation/limits details, URL-synced date ranges, personal trend comparisons where trend data exists, accessible chart tables, contribution-week filtering, 3D interaction hints, camera presets, fullscreen, and theme-aware scene colors. | `client/src/App.jsx`, `client/src/components/AtlasCharts.jsx`, `client/src/components/ContributionActivity.jsx`, `client/src/App.css` | Use Table view or the reduced-motion preference. Reset `range`, `from`, and `to` query parameters to restore the default range. |
| 4. Personal dashboard | Added a four-item Today strip, dismissible insight card, and a student dashboard layout editor with keyboard move controls, hide/show, sizing, and local-device persistence. | `client/src/App.jsx`, `client/src/App.css` | Use **Edit layout** and **Done editing**; restore hidden widgets in the editor. Dismiss insights with **Dismiss** or **Not accurate**. |
| 5. Tables, forms, feedback | Added directory filters/preset/sort and column controls, saved filter URLs, mobile card rows, bulk selection, arrow-key row navigation from Quick view controls, and a focus-managed quick-view drawer. Project drafts autosave locally and warn before leaving; save/error states are clearer. Added Undo for repository sharing and a read-only interaction guard while offline. | `client/src/App.jsx`, `client/src/App.css` | Clear the project draft in Preferences/browser storage; reconnect to leave offline read-only mode. |
| 6. Notifications and trust | Added notification type tabs and mark-all-read, per-type preferences and quiet hours, a persistent privacy summary link, and pre-view/export audit notices. | `client/src/App.jsx`, `client/src/App.css` | Adjust notification options in Preferences; reopen the Data Passport for full access details. |
| 7. Visual polish | Centralized three elevation tokens, retained reduced-motion support, improved dark 3D chart colors, and added high-contrast and larger-text preferences. 3D scenes remain lazy-loaded behind an explicit launch action. | `client/src/index.css`, `client/src/App.css`, `client/src/components/AtlasCharts.jsx`, `client/src/state/uiStore.js` | Preferences controls theme, contrast, text size, and density. |
| 8. Mobile | Kept four primary bottom tabs and added More navigation; raised mobile action targets, made charts launch into a compact preview with “Tap to explore,” and converted the student directory table to cards. The install prompt is deferred until a repeat visit and can be dismissed. | `client/src/App.jsx`, `client/src/App.css` | Dismiss the install prompt; mobile navigation remains available from More. |
| 9. Accessibility and quality | Added skip-to-content, visible focus styling, dialog focus management, live toasts/status, chart summaries/tables, and persistent contrast/text-size options. | `client/src/App.jsx`, `client/src/App.css`, `client/src/index.css` | Turn off high contrast or larger text in Preferences. |

## Deferred and limitations

- The existing API only reports sync completion; it does not expose per-repository progress or stream contribution data. The live-growing city and “Reading 2 of 3 repositories” screen are therefore not simulated.
- No preference/layout-save API exists in the current adapter contract. Dashboard layout, display preferences, dismissed insights, and notification read state are stored in browser storage, not synchronized between devices. The staff dashboard does not yet have the student layout editor.
- Historical chart annotations (milestones, first language commits, deadlines) and exact custom date-range comparisons require time-series/annotation data not present in the current DTOs. Custom date filters are available for trends; unsupported comparisons are labeled as unavailable rather than compared with peers.
- Notification tabs/read state are local because the current contract has no mark-read operation. Quiet hours are saved locally; delivery scheduling is not implemented.
- Mobile filter bottom sheets, swipe date navigation, and full table-card conversion beyond the student directory remain deferred.
- Route-level page splitting/prefetching, compact/relative-time formatting, animation polish across every control, and staff layout editing remain deferred. The optional 3D chart chunk is still large.
- Automated axe component tests, Lighthouse CI budgets, and visual-regression snapshots were not added because this workspace has no component-test/browser-audit/snapshot harness. WCAG AA contrast and keyboard traversal across every route still need a dedicated audit. The current manual viewport checks cover the dashboard for student and faculty roles at 360, 768, and 1440 px in light and dark themes, plus onboarding, reports, and directory smoke tests.

## Before / after

- **Dashboard:** Before, the home view had metrics and charts but no setup path or compact daily summary. After, it has Getting started, Today, weekly insight, and a locally customizable student widget layout.
- **Navigation:** Before, search only matched static page names. After, it supports role-appropriate data search, recent pages, actions, keyboard shortcuts, and back/scroll context.
- **Student directory:** Before, rows opened a full profile directly. After, staff receive a logged-view notice, filters/sort persist in the URL, and rows open a keyboard-accessible quick-view drawer; mobile rows render as cards.
- **Charts:** Before, 3D views exposed only a generic explanation and table toggle. After, the UI explains the data and its limits, offers date ranges and personal comparisons where possible, and adds 3D controls and accessible tables.

## Phase 10 — analytics and differentiators

Added date-based student contribution and cohort aggregate contracts, including deterministic synthetic daily contributions for the existing demo students. Activity pages provide date-range/year controls, a 52-week-scale keyboard-operable heatmap, accessible table mode, day details, contribution summaries, daily/weekly charts, weekday/hour strips, and language summaries. Faculty heatmaps aggregate or average and do not rank individual students. A mini-heatmap is included on student profiles.

Added navigation for project tracking, skills matrix, insights, roadmap, weekly report, collaboration, and a leaderboard gated by `VITE_FEATURE_LEADERBOARD=true`. Insight rules are deterministic; dismissals, roadmap edits, and demo opt-ins are stored locally.

The API adapters, OpenAPI contract, Zod schemas, and adapter contract tests were extended for student and cohort contributions. No `server/` implementation was changed.

### Phase 10 limitations

- The project tracker supports task and deadline edits, completion-derived or manual progress, overdue labels, comments, and review requests. These edits are browser-local until project task/comment endpoints are implemented; the Kanban toggle currently changes the presentation layout rather than organizing task cards into status columns.
- Per-project inactivity thresholds (default 7 days) and break/outside-GitHub date notes are browser-local. They do not yet notify authorized mentors or feed Support Radar and notification tabs; those require shared service state.
- The weekly report UI uses contribution and dashboard sample data for commits, PRs, active days, projects, and four-week deltas. PDF generation/audit logging and milestone completion timestamps require service support.
- The skills matrix is a current-sample table, not a historical timeline or radar plot. The insights page currently has one simple rule and local feedback state; no LLM provider is configured.
- The roadmap is a short local list of explainable suggestions, not a synchronized planning service.
- Collaboration currently offers opt-in and a safe table fallback. Shared-repository/PR/review edges and a force-directed graph require an authorized opt-in relationship DTO.
- The feature-flagged leaderboard is off by default and shows only the current opted-in account; cohort opt-in storage and coordinator controls require a server-side participation contract.
- Hour and language contribution breakdowns are shown when contribution entries include those optional details. Cohort aggregates intentionally omit entry-level details.

