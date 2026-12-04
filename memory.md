# Memory — Feature 10 Adzuna Job Discovery (built, PR #8 open)

Last updated: 2026-12-04

## What was built

- Feature 10 is committed as `53fa277` on `feature/10-adzuna-discovery` and pushed.
- **PR #8** targets `feature/09-find-jobs-ui`, because it is stacked on **PR #7** (Feature 09), which is still open against `main`. When #7 merges, retarget #8 to `main` (rebase if needed).
- New files:
  - `lib/adzuna.ts`: Adzuna client (server-only), `parseLocation`, `formatSalary`, `toJobType`.
  - `agent/matcher.ts`: GPT-4o scoring.
  - `lib/job-match-schema.ts`: zod schema for GPT output.
  - `agent/adzuna.ts`: `discoverJobs`, which manages the run lifecycle, scoring and upserts.
  - `lib/find-jobs.ts`: request/response schemas and banner copy (client-safe).
  - `lib/posthog-server.ts`: server-side PostHog client.
  - `app/api/agent/find/route.ts`: the POST endpoint.
- Changed:
  - `lib/jobs-data.ts` reads real rows; its signature is now `getJobsPage(userId, query)`.
  - `SearchControls` calls the API, then `router.refresh()`.
  - `JobsList` and `JobsTable`; `JobListItem` added in `types/index.ts`.
- `lib/mock-jobs.ts` was deleted. `posthog-node` was added as a dependency.
- Context docs updated: `progress-tracker.md` (Last = 10, Next = 11), `architecture.md`, `library-docs.md`, `ui-registry.md`.

## Decisions made

- **Runs and jobs:**
  - One Find Jobs click = one `agent_runs` row (`running` → `completed`/`failed`).
  - `jobs_found` = listings saved this run (at most 10), not Adzuna's `count`.
- **Strong match** = `match_score >= MATCH_THRESHOLD` (70). Every job is saved whatever its score.
- **Repeat jobs:** upsert on `(user_id, adzuna_id)` refreshes the score, `run_id` and `found_at`.
- **Request model:** one synchronous request; parallel scoring with `Promise.allSettled`; each job is upserted as soon as it is scored; no server-side lock.
- **Profile required:** a profile with at least one skill, otherwise 422 with a profile link. Checked before creating a run or calling Adzuna.
- **Failures:**
  - Scoring fails: the job is saved unscored with a `warning` log that carries its `job_id`.
  - Adzuna fails, or every save fails: run `failed` and a generic 500.
  - Zero results: run `completed` with a "No jobs found" message.
- **Location parsing** is keyword-based, with no GPT call:
  - Country detection order: country names, then a trailing region code, then cities, then the default `us`.
  - "remote" moves into `what`.
  - A location that is only a country name omits `where`.
- **Data loading:** the DB read was pulled forward from Feature 11. Filtering, sorting and paging are still done in memory (limit 1000). Feature 11 should move them into the query.

## Problems solved

- Adzuna behaviour:
  - `where=Remote` returns 0 results; appending "remote" to `what` works.
  - `where=UK` only matches listings whose location is literally "UK".
  - "London" searched in `us` matches a place in California, so country detection matters.
- A global regex `.test()` kept its `lastIndex` between calls, so remote detection now uses a non-global regex.
- Adzuna titles can have leading spaces, so they are trimmed before saving and logging.
- A GPT `max_completion_tokens` limit of 300 truncated replies; raised to 400, and `finish_reason === "length"` is treated as a failure.

## Current state

- **Verified against the live APIs:**
  - searches for New York, Remote, London (£ salaries) and Toronto, ON;
  - repeat searches update rows instead of duplicating them;
  - the 422 banner and its profile link;
  - the unscored path (forced, then reverted);
  - PostHog event counts;
  - `tsc`, `eslint` and `next build` all pass.
- **Not tested:** the run failing because Adzuna is down.
- **Test data:** the dev account has about 40 real jobs and 5 runs.
- **Uncommitted:** only this `memory.md`.

## Next session starts with

1. Check whether PR #7 and PR #8 have merged. If #7 merged, retarget #8 to `main`.
2. Then run `/architect feature 11`: read `context/build-plan.md` and `progress-tracker.md` for its scope. It likely includes moving the filtering, sorting and paging into the DB query.

## Open questions

- Should the Adzuna-down / failed-run path get a deliberate test (for example a bad `ADZUNA_APP_ID` locally)?
