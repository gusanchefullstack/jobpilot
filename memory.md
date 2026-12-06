# Memory — Features 10 + 11 (built, PRs #8 and #9 open)

Last updated: 2026-12-04

## What was built

- **Feature 10 (Adzuna discovery):** committed as `53fa277` on `feature/10-adzuna-discovery`; the memory file was committed after it as `7bafc1f`. Open as **PR #8**.
  - Find Jobs searches Adzuna, scores each job with GPT-4o, upserts the jobs and logs the run (`agent_runs` / `agent_logs`).
  - The table reads real jobs from the database.
- **Feature 11 (filter, sort, pagination in the database):** committed as `fe41427` on `feature/11-filter-sort-pagination`. Open as **PR #9**.
  - Only `lib/jobs-data.ts` changed in code: `getJobsPage(userId, query)` now runs one InsForge query covering the match band, the `.or()` ilike search, the sort and a 20-row `.range()`, with `count: "exact"`.
  - Also added `containsPattern()`, which escapes the search text.
- **Context docs** are updated for both features: `progress-tracker.md` (Last = 11, Next = 12; Phase 4), `architecture.md` and `library-docs.md`.

## Decisions made

- **PR stack:** #7 (Feature 09, base `main`) → #8 (Feature 10, base `feature/09-find-jobs-ui`) → #9 (Feature 11, base `feature/10-adzuna-discovery`). Merge them in order and switch the next PR's base after each merge.
- **Feature 11 filters and sort:**
  - Unscored jobs appear only under All Matches, never under Low.
  - The score sort puts nulls last (`nullsFirst: false`).
  - Every sort ends on `id`, so pages stay stable.
- **Feature 11 search:** `.or()` + `ilike`, with no migration and no index (fine at per-user scale). A literal `*` is dropped from searches.
- **Feature 11 counts and paging:**
  - A page past the end (PostgREST `PGRST103`) quietly shows the last page, and the URL is left unchanged.
  - The total ignoring filters is queried only when a filtered result is empty and a filter is active.
- **Feature 10:** the decisions are recorded in `progress-tracker.md`.
  - The search is one synchronous request.
  - A profile with at least one skill is required, otherwise 422.
  - Jobs that fail scoring are saved without a score.
  - Location parsing is keyword-based.

## Problems solved

- **PostgREST escaping order:**
  1. LIKE-escape `\`, `%` and `_`.
  2. Drop `*`.
  3. Wrap the value in double quotes, escaping `\` and `"`.

  Verified live against a temporary job whose title contained every special character (since deleted).
- **Ordering:** PostgREST answers a range past the last row with an error, not an empty list, and Postgres sorts NULL first in DESC order. Both are handled in `lib/jobs-data.ts`.
- **Adzuna (Feature 10):**
  - `where=Remote` returns 0 results, so "remote" goes into `what` instead.
  - A location that is only a country name omits `where`.
- **Browser tool:** Claude-in-Chrome blocks JavaScript output that looks like query-string data. Return compact strings instead of query strings or URLs.

## Current state

- **Everything is committed and pushed.** Nothing is uncommitted except this `memory.md`, until it's committed.
- **Feature 11 verified against SQL:**
  - the counts for All / High / Low;
  - all three sorts, row for row across pages;
  - the page-past-the-end fallback;
  - special-character searches;
  - the "no matches" empty state;
  - `tsc`, `eslint` and the production build all pass.
- **Not tested live:**
  - the "no jobs yet" empty state (the test account has jobs);
  - the Feature 10 path where Adzuna is down and the run fails.
- **Test data:** the dev account has 50 real jobs.

## Next session starts with

1. Check whether PRs #7, #8 and #9 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Run `/architect feature 12`: the full UI for the Job Details page (`/find-jobs/[id]`). Real job data and match sections are wired immediately; the company research section shows only an empty state. Read `context/build-plan.md` Phase 4 first.

## Open questions

- Should the Feature 10 path where Adzuna is down and the run fails get a deliberate test (for example, a bad `ADZUNA_APP_ID` locally)?
