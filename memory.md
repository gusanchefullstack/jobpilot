# Memory — Feature 16, Recent Activity on Real Data (built, PR #14 open)

Last updated: 2026-12-05

## What was built

- **Feature 15, Stats Bar on real data** (PR #13, commit `631927c`): covered by the previous memory; it is now in the stack.
- **Feature 16, Recent Activity on real data** (`feature/16-recent-activity-data`, commit `79e83e7`, PR #14, base `feature/15-stats-real-data`):
  - `migrations/20261205234411_recent-activity-function.sql`: `public.get_recent_activity(max_entries int = 5)`.
    - Returns a json array, newest first, merging completed `agent_runs` (`kind: 'run'`) with researched jobs (`kind: 'research'`).
    - The migration is **already applied** to the live InsForge project.
  - `lib/dashboard-data.ts`: `getRecentActivity()` validates rows with a zod discriminated union and writes the entry text. Researched entries get `href: /find-jobs/[id]`.
  - `lib/time-ago.ts`: `formatTimeAgo(date, now)`.
  - `components/dashboard/RecentActivity.tsx`:
    - async, fetches its own data;
    - shows an error line inside the card when the read fails;
    - researched titles are `Link`s;
    - exports `RecentActivitySkeleton`.
  - `dashboard/page.tsx`: `RecentActivity` sits in Suspense with the skeleton.
  - `ActivityEntry.href?` added. `MOCK_RECENT_ACTIVITY` removed; only the chart series in `lib/mock-dashboard.ts` remain mock.
  - **Docs updated:** `architecture.md`, `build-plan.md` §16, `progress-tracker.md` (Last = 16, Next = 17), `ui-registry.md`.

## Decisions made

- **Every dashboard read is one Postgres function:**
  - `SECURITY INVOKER` with an `auth.uid()` filter;
  - `EXECUTE` granted to `authenticated` only;
  - returns json;
  - text wording stays in TypeScript.
- **Research timestamp:** the dossier's `researchedAt` (in the jsonb), never `jobs.updated_at` or `found_at`, because re-discovery upserts touch both.
- **Entries:**
  - 5 newest;
  - failed and running runs excluded;
  - zero-result runs still shown;
  - only researched entries link (search runs have no per-run job filter to link to).
- **Time labels:** based on elapsed time; after 7 days they fall back to a UTC short date.

## Problems solved

- Checking order with a text sort is wrong: `completed_at::text` ("2026-12-05 22:…") and the ISO `researchedAt` ("2026-12-05T…") sort differently. Compare as timestamptz, which the function does.
- Forced-failure tests (a temporary `_TEMP` function name, then reverted) show as "1 issue" in the Next dev overlay. That is the logged error and is expected.

## Current state

- Everything is committed and pushed. Only this `memory.md` is uncommitted until it's committed.
- **Verified live:**
  - Correct newest-first order across both kinds.
  - The researched link opens the job page.
  - The anon key is denied (42501).
  - The error state renders.
  - `tsc`, `eslint` and `next build` pass.
- **Not checked on screen:**
  - the loading skeletons (stats and activity);
  - the empty state with real data;
  - the date fallback after 7 days;
  - narrow-width stacking.

## Next session starts with

1. Check whether PRs #7–#14 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Run `/architect feature 17`, Analytics Charts on PostHog data. Per build-plan §17, the three charts come from PostHog events for the current user:
   - **Jobs Found Over Time:** `job_found` events, last 30 days, by day.
   - **Match Score Distribution:** `job_found` `matchScore`, in buckets 50–60 … 90–100.
   - **Company Research Activity:** `company_researched` events, last 7 days, by day.

   It replaces the three remaining mock series, and empty states already exist (`ChartCard` "No data yet"). Branch from `feature/16-recent-activity-data` unless the stack has merged.

## Open questions

- **Feature 17:**
  - Which events and properties does the server actually send? Check `lib/posthog-server.ts` and the agent code.
  - How should the app query PostHog server-side (HogQL query API with a personal API key)?
  - Should we fall back to the DB (an RPC like Features 15–16) if PostHog isn't configured?
  - Note that the PostHog MCP needs re-authorization in this environment.
- The match score buckets start at 50, so scores below 50 aren't counted. Decide in Feature 17.
- Should trends come back later (via a `created_at` column on `jobs`)?
- Some paths still have no deliberate test:
  - Feature 13: timeout mid-browse, blocked site;
  - Feature 10: Adzuna down.
