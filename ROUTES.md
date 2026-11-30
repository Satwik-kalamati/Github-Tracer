# Campus Atlas routes

Public routes are outside role guards. Student routes require `student`; faculty routes require `faculty` or `coordinator`. Shared routes render for either role.

| Route | Page | Interactive elements | Destination or result |
|---|---|---|---|
| `/` | Landing | Campus Atlas brand, Sign in | `/`; `/login` |
| `/login` | Login | Student/faculty tabs, GitHub sign-in, demo sign-ins, faculty form, forgot-password dialog, data passport link | `/student` or `/faculty`; `/student/data-passport` |
| `/styleguide` | Styleguide | Developer token and typography reference | Styleguide |
| `/dashboard` | Dashboard redirect | Redirects authenticated user to student or faculty home | `/student` or `/faculty` |
| `/403` | Forbidden | Go to my home | Role home |
| `/404` | Not found | Go back | Browser history |
| `/student` | Student overview | Sidebar, breadcrumbs, theme, search, privacy, range, chart info, View all commits | Linked student routes |
| `/student/activity` | Contribution activity | Year and URL-synced range, heatmap day details, table view, contribution charts | Daily activity, contribution detail drawer |
| `/student/journey` | Growth journey | Sidebar links, breadcrumb links | Student route links |
| `/student/skills` | Skills and evidence | Skill rows, mentor review dialog, request form | Opens dialog; adapter action |
| `/student/repositories` | Repositories | Search, range, repository links, share toggles | Repository detail; adapter action |
| `/student/repositories/:id` | Repository detail | Back link | `/student/repositories` |
| `/student/projects` | Projects | Create project, project cards | Opens 3-step dialog; created project detail |
| `/student/project-tracker` | Project progress tracker | List/Kanban toggle, tasks/deadlines, progress override, mentor comments/review, inactivity threshold and date context | Project API and browser-local tracker state |
| `/student/projects/:id` | Project detail | Mentor feedback dialog, milestone drawer | Adapter action; drawer state |
| `/student/portfolio` | Portfolio | Inclusion checkboxes, public sharing, save | Adapter action and saved toast |
| `/student/insights` | Developer insights | Explainable rule, Why am I seeing this, Dismiss, Not accurate | Local dismissal and feedback state |
| `/student/roadmap` | Learning roadmap | Suggested steps, edit status, hide steps | Local roadmap state |
| `/student/weekly-report` | Weekly report | Activity summary, PDF export request | Report export adapter action |
| `/student/collaboration` | Collaboration network | Student opt-in, table fallback | Opt-in stored locally in demo mode |
| `/student/leaderboard` | Developer leaderboard | Off-by-default opt-in, scoring formula, own breakdown | Only registered when `VITE_FEATURE_LEADERBOARD=true` |
| `/student/data-passport` | Data passport | Visibility checkbox, save | Adapter action |
| `/student/connect-github` | Connect GitHub | Connect or disconnect | Adapter action and visible state |
| `/student/preferences` | Preferences | Theme toggle, email preference, save | Persisted state; adapter action |
| `/student/notifications` | Notifications | Mark all read, notification links | State change; project or commit route |
| `/student/commits` | Commits | Commit table | No mutation |
| `/faculty` | Faculty overview | Range, chart info, view students | `/faculty/students` |
| `/faculty/activity` | Cohort contribution activity | Aggregate sum/average, date range, accessible heatmap/table | Contribution aggregate endpoint |
| `/faculty/students` | Student directory | Search, year filter, student links | Student detail routes |
| `/faculty/students/:id` | Student profile | Send check-in drawer | Adapter action |
| `/faculty/projects` | Faculty projects | Project cards | Faculty project detail |
| `/faculty/project-tracker` | Project progress tracker | List/Kanban toggle, tasks/deadlines, progress override, mentor comments/review | Project API and browser-local tracker state |
| `/faculty/skills` | Skill development matrix | Aggregate skill-state table | Dashboard and student directory |
| `/faculty/insights` | Department insights | Explainable rule, Why am I seeing this, Dismiss, Not accurate | Local dismissal and feedback state |
| `/faculty/weekly-report` | Weekly report | Activity summary, export request | Report export adapter action |
| `/faculty/collaboration` | Collaboration participation | Table fallback; no unconsented connections | Student directory API |
| `/faculty/leaderboard` | Developer leaderboard | Opt-in state and transparent breakdown | Only registered when `VITE_FEATURE_LEADERBOARD=true` |
| `/faculty/projects/:id` | Faculty project detail | Milestone rows | Detail state |
| `/faculty/support-radar` | Support radar | Send check-in buttons | Adapter action and toast |
| `/faculty/cohorts` | Cohort compare | Sidebar, breadcrumb links | Linked faculty routes |
| `/faculty/reports` | Reports | Period select, export | Adapter action and toast |
| `/faculty/club` | Coding club | Create event, join/leave event | Toast or adapter action |
| `/faculty/audit-log` | Audit log | Audit table | No mutation |
| `/faculty/preferences` | Faculty preferences | Theme toggle, email preference, save | Persisted state; adapter action |
| `/faculty/notifications` | Faculty notifications | Mark read, notification links | State change; linked route |
