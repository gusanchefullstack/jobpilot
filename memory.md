# Memory — Feature 17, Analytics Charts (built, PR #15 open) — build plan complete

Last updated: 2026-12-06

## What was built

- **Feature 17, Analytics Charts** (`feature/17-analytics-charts`, commit `939deff`, PR #15, base `feature/16-recent-activity-data`):
  - `lib/posthog-query.ts` (server-only): `getEventSeries(userId)` runs one HogQL query (`POST /api/projects/{id}/query/`) and returns:
    - `job_found` per UTC day for 30 days;
    - `company_researched` per UTC day for 7 days.

    Both are zero-filled. Results are cached about 5 minutes per user (`'use cache'` + `cacheLife`). `isPostHogQueryConfigured()` is checked outside the cache.
  - `migrations/20261206001313_score-distribution-function.sql`: `get_score_distribution()` returns six buckets (`<50` … `90-100`). It is **already applied** to live InsForge.
  - `lib/dashboard-data.ts`: `getScoreDistribution()`.
  - `components/dashboard/DashboardCharts.tsx`: one async server card per chart, plus `ChartCardSkeleton`.
  - `ChartCard`: `status` of ready / empty / not_connected / error / loading. It replaces `hasData`.
  - `dashboard/page.tsx`: every section sits in its own Suspense.
  - `lib/mock-dashboard.ts` deleted; nothing on the dashboard is mock any more.
  - **Docs updated:** `architecture.md`, `build-plan.md` §17, `code-standards.md` (env vars), `library-docs.md` (PostHog query API section), `progress-tracker.md` (all 17 done), `ui-registry.md`.
- **Earlier this session:** Feature 15 (PR #13, stats via `get_dashboard_stats()`) and Feature 16 (PR #14, activity via `get_recent_activity()`).

## Decisions made

- **Split chart sources:**
  - Jobs Found Over Time and Company Research Activity come from PostHog (event history).
  - Match Score Distribution comes from the DB. Events would count a job once per time it was found.
- **Score buckets** include `<50`, are lower-inclusive, and count scored jobs only.
- **PostHog access:**
  - Uses `/query`, not PostHog Endpoints, so the queries stay in the repo.
  - Server-only variables: `POSTHOG_PERSONAL_API_KEY` (`query:read`), `POSTHOG_PROJECT_ID`, `POSTHOG_API_HOST` (the app host, not the ingestion host).
  - The user id is passed as a HogQL `values` placeholder.
- **Personal API keys are created by the user, never by the agent.** The PostHog connector can't create them, and the key must not pass through the agent.
- **Every dashboard DB read** is a `SECURITY INVOKER` Postgres function, granted to `authenticated` only.

## Problems solved

- `.env.local` once held only bare variable names (no `=`), so the app correctly treated PostHog as "not connected". Inspect it with the key masked (`sed` to the first 4 characters).
- `.env.example` is ignored by git (the `.env*` rule in `.gitignore`), so new variable names are documented in `code-standards.md`.
- Inside `'use cache'`, thrown errors are rebuilt as generic errors. Log details before throwing, and do the configuration check outside the cache. In dev, editing the file resets the cache (HMR hash), which is handy for forced-failure tests.
- PostHog's raw `execute-sql` (via the connector) doesn't apply the test-account filter. It matches the app's raw HogQL, so it's the right thing to verify against.
- There are two PostHog MCPs. The claude.ai connector is connected. The `posthog` plugin server needs `/mcp` authorization in an interactive session; it isn't needed.

## Current state

- All 17 build-plan features are built. Everything is committed and pushed; only this `memory.md` is uncommitted until it's committed.
- **Verified live:**
  - Charts match PostHog (100 + 50 `job_found`, 4 `company_researched`) and SQL (buckets 1 / 5 / 16 / 42 / 3 / 3).
  - The not-connected and error states work.
  - `tsc`, `eslint` and `next build` pass.
- `.env.local` has all three `POSTHOG_*` values set (I filled in the project id and host; the user added the key).
- **Not checked visually:** the loading skeletons, narrow-width stacking, the empty states with real data, the activity date fallback.

## Next session starts with

1. Merge the PR stack in order: #7 (Feature 09, base `main`) → #8 → #9 → #10 → #11 → #12 → #13 → #14 → #15. After each merge, switch the next PR's base to `main` (or rebase it). Check with `gh pr list`.
2. Before deploying:
   - add production URLs to InsForge `allowed_redirect_urls`;
   - set up your own OAuth apps;
   - set all environment variables, including the 3 `POSTHOG_*` ones, in the hosting environment.

   See the notes in `progress-tracker.md`.

## Open questions

- Should `.env.example` be tracked (adjust the `.gitignore` `.env*` rule)?
- Should trends come back (via `jobs.created_at` or snapshots)?
- On serverless hosting, the in-memory `'use cache'` may not persist between requests. Consider `'use cache: remote'` if PostHog rate limits become a problem.
- These paths still have no deliberate test:
  - Feature 13: timeout mid-browse, blocked site;
  - Feature 10: Adzuna down;
  - narrow-width dashboard layout.
