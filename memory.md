# Memory — Feature 15, Stats Bar on Real Data (built, PR #13 open)

Last updated: 2026-12-05

## What was built

- **Feature 15, Stats Bar on real data** (`feature/15-stats-real-data`, commit `631927c`, PR #13, base `feature/14-dashboard-ui`):
  - `migrations/20261205231919_dashboard-stats-function.sql`: `public.get_dashboard_stats()` returns json:
    - `total_jobs`;
    - `avg_match_rate` (int, null when nothing is scored);
    - `companies_researched`;
    - `jobs_this_week`.
  - The migration is **already applied** to the live InsForge project.
  - `lib/dashboard-data.ts` (server-only): `getDashboardStats()` calls `rpc("get_dashboard_stats")` and validates with zod. It takes no user id, because the function is scoped by the caller's JWT.
  - `components/dashboard/StatsBar.tsx`:
    - async: calls `requireUser()`, then fetches the data;
    - shows captions only, no trend badges;
    - shows an error card when the read fails;
    - exports `StatsBarSkeleton`.
  - `app/(app)/dashboard/page.tsx`: `StatsBar` sits in `<Suspense fallback={<StatsBarSkeleton />}>`.
  - Trend fields are removed from `DashboardStats`. `MOCK_DASHBOARD_STATS` is removed from `lib/mock-dashboard.ts`.
- **Docs updated:**
  - `architecture.md`: function table, `found_at` note, invariant.
  - `build-plan.md` §15.
  - `library-docs.md`: RPC aggregate pattern.
  - `progress-tracker.md`: Last = 15, Next = 16.
  - `ui-registry.md`: stat captions, skeleton, error card.

## Decisions made

- **One Postgres function, not SDK queries:**
  - `SECURITY INVOKER` with an `auth.uid()` filter.
  - `EXECUTE` revoked from public/anon and granted to `authenticated` only.
  - Reuse this pattern for any future aggregate.
- **Trend badges dropped.** `jobs.found_at` is reset on every re-discovery upsert, and `jobs` has no `created_at`, so past totals can't be rebuilt. To bring trends back, add `created_at` or daily snapshots.
- **Definitions:**
  - Avg. Match Rate covers scored jobs only.
  - Companies Researched counts rows with a dossier, not distinct companies.
  - Jobs This Week is a rolling 7 days by `found_at`, in UTC, so re-found jobs count.

## Problems solved

- `insforge db query` prints json columns as `[object Object]`; cast with `::text` to see them.
- The anon key calling the function gets `42501` permission denied, which is expected and confirmed.
- The dev session expired mid-verification. Ask the user to sign in; never sign in for them.

## Current state

- Everything is committed and pushed. Only this `memory.md` is uncommitted until it's committed.
- **Verified live:**
  - The cards show 70 / 71% / 3 / 70, matching SQL.
  - The error card renders when the read fails.
  - For a user with no jobs, SQL returns zeros and a null average (checked in SQL, not on screen).
  - `tsc`, `eslint` and `next build` pass.
- **Not checked visually:** the loading skeleton, and narrow-width stacking (still open from Feature 14).

## Next session starts with

1. Check whether PRs #7–#13 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Run `/architect feature 16`, Recent Activity on real data. Per build-plan §16:
   - merge completed `agent_runs` ("Found X jobs for [title]") with jobs that have a `company_research` dossier ("Researched [company]");
   - sort newest first and take 5–10;
   - work out `timeLabel` on the server;
   - replace `MOCK_RECENT_ACTIVITY`.

   Branch from `feature/15-stats-real-data` unless the stack has merged.

## Open questions

- **Feature 16, research timestamp:** use the dossier's `researchedAt` (inside the jsonb), `jobs.updated_at`, or the `agent_logs` entries? `found_at` is not suitable.
- Should trends come back later (via a `created_at` column on `jobs`)?
- Some paths still have no deliberate test:
  - Feature 13: timeout mid-browse, blocked site;
  - Feature 10: Adzuna down.
