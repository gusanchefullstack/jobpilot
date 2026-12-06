# Memory — Feature 14, Dashboard UI (built, PR #12 open)

Last updated: 2026-12-05

## What was built

- **Feature 14, Dashboard UI on mock data** (`feature/14-dashboard-ui`, commit `62f29c9`, PR #12, base `feature/13-company-research`):
  - `app/(app)/dashboard/page.tsx`, top to bottom:
    - the profile banner (in Suspense);
    - `StatsBar`;
    - Recent Activity next to the Company Research Activity chart;
    - Jobs Over Time (3/5 width) next to Score Distribution (2/5).
  - `components/dashboard/`:
    - `StatsBar`;
    - `RecentActivity`, a timeline with an empty state;
    - `ChartCard`, a card shell with a "No data yet" state and `hasChartData()`;
    - `AnalyticsCharts` (client), which holds the three recharts charts;
    - `ProfileBanner` (async server component, real profile data);
    - `styles.ts`, the shared card classes.
  - `lib/mock-dashboard.ts`: `MOCK_DASHBOARD_STATS`, `MOCK_RECENT_ACTIVITY`, `MOCK_RESEARCH_ACTIVITY`, `MOCK_JOBS_OVER_TIME`, `MOCK_SCORE_DISTRIBUTION`.
  - `types/index.ts`: `DashboardStats`, `ActivityKind`, `ActivityEntry`, `ChartPoint`.
  - `components/layout/NavLinks.tsx` (client) highlights the active nav link (`text-accent`, `aria-current`). `Navbar` renders it in Suspense, with the plain list as the fallback.
  - Deleted `components/layout/PagePlaceholder.tsx` (no longer used).
  - `package.json`: added `recharts` ^3.11.3, which the user approved.
- **Context docs updated:**
  - `code-standards.md`: the approved-libraries list.
  - `build-plan.md` §14.
  - `ui-tokens.md`: activity-dot kinds.
  - `library-docs.md`: new Recharts v3 section.
  - `architecture.md`.
  - `progress-tracker.md`: Last = 14, Next = 15.
  - `ui-registry.md`: dashboard and Navbar entries.

## Decisions made

- **Mock data:** each later feature replaces one export of `lib/mock-dashboard.ts`.
  - Feature 15: stats.
  - Feature 16: recent activity.
  - Feature 17: the charts.
  - Delete the file once it is empty.
- **Stat cards:** "Jobs This Week" replaces "Applications". The research chart is "Company Research Activity", not applications, because the app has no application tracking.
- **Activity kinds:** only two, `jobs_found` (success colour) and `company_researched` (info colour).
- **Profile banner:** uses real data now. It is hidden when the profile is 100% complete or the profile read fails.
- **Chart colours:** passed as `var(--color-…)` strings, never hex values. Charts use the chart-level `responsive` prop inside a fixed-height parent, not `ResponsiveContainer`.
- **Average match rate:** shows "—" when it is null (no scored jobs). Trend badges hide when the trend is null.

## Problems solved

- **Recharts `Math.random()` during prerender:** caused a Next 16 "Blocking Route" error. Fixed by rendering the charts only on the client: the `useIsClient()` hook uses `useSyncExternalStore`, and the charts return null on the server.
- **`usePathname` under Cache Components:** it suspends on dynamic routes such as `/find-jobs/[id]` and breaks the build unless it is wrapped in Suspense. Hence `NavLinks` sits in a Suspense boundary.
- **Browser window resize:** doesn't work with the Chrome tools, so narrow-width layouts can't be checked that way.

## Current state

- Everything is committed and pushed. Only this `memory.md` is uncommitted until it's committed.
- **Verified live:**
  - The dashboard matches the design, and tooltips work.
  - The banner shows when forced and is hidden for a complete profile.
  - The active nav link is correct on the dashboard, find-jobs and job details pages.
  - `tsc`, `eslint` and `next build` pass. `/dashboard` is a partial prerender.
- **Not tested:** how the layout stacks at narrow widths.

## Next session starts with

1. Check whether PRs #7–#12 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Run `/architect feature 15`, Stats Bar on real data:
   - COUNT of jobs;
   - AVG `match_score`;
   - COUNT of researched jobs;
   - jobs in the last 7 days;
   - the trends.

   It replaces `MOCK_DASHBOARD_STATS`. Branch from `feature/14-dashboard-ui` unless the stack has merged.

## Open questions

- How should the stat trends ("vs last week") be computed with real data? Decide this in Feature 15.
- Narrow-width stacking needs a manual check in a resized browser.
- Untested Feature 13 paths (timeout mid-browse, blocked site) and the Feature 10 path where Adzuna is down still have no deliberate test.
