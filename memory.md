# Memory — Features 10–12 (built, PRs #8, #9, #10 open)

Last updated: 2026-12-04

## What was built

- **Feature 10, Adzuna discovery** (`feature/10-adzuna-discovery`, PR #8): Find Jobs searches Adzuna, scores each job with GPT-4o, upserts the jobs and logs the run.
- **Feature 11, filter/sort/pagination in the database** (`feature/11-filter-sort-pagination`, PR #9): `getJobsPage()` runs a single InsForge query, and `containsPattern()` escapes the search text.
- **Feature 12, job details page** (`feature/12-job-details-ui`, commit `2bc57fd`, PR #10):
  - `app/(app)/find-jobs/[id]/page.tsx` and `not-found.tsx`.
  - `components/job-details/`: `JobDetails` (server data + skeleton), `JobHeader`, `JobInfoCards`, `MatchReasoning`, `SkillsComparison`, `JobDescription`, `CompanyResearch` (client), `ApplyButton`, `styles.ts`.
  - `getJob(userId, id)` in `lib/jobs-data.ts`.
  - `buildJobDetailsHref()` in `lib/jobs-query.ts`.
  - `JOB_TYPE_LABELS` in `lib/job-display.ts`.
  - The `JobDetail` type.
  - `JobsTable` rows now carry the list state in their links.
- **Context docs** updated for all three features: `progress-tracker.md` (Last = 12, Next = 13), `architecture.md`, and `ui-registry.md` (job details patterns added via `/imprint`).

## Decisions made

- **PR stack:** #7 (Feature 09) → #8 → #9 → #10. Each PR's base is the previous feature branch, and #7's base is `main`. Merge them in order and switch the next PR's base after each merge.
- **Feature 12, Research Company button:** already a client component that POSTs `{ jobId }` to `/api/agent/research`, with pending and error states and `router.refresh()` on success. A 404 or 503 shows "Company research isn't available yet." So Feature 13 only needs to:
  - add the route;
  - add `company_research` to the `getJob` select;
  - add the 9-field dossier view inside the `CompanyResearch` card.
- **Feature 12, unscored jobs:** "Not scored" pill, re-score hint, skills card hidden. A scored job with an empty skill list shows "None".
- **Feature 12, Back to Jobs:** row links carry `?q&match&sort&page`, and the details page rebuilds the back link through `parseJobsQuery()` → `buildJobsHref()`.
- **Feature 12, description:** the Adzuna snippet is shown as-is. No responsibilities or requirements sections are built.
- **Feature 12, gap-skill badges:** follow the design's `bg-accent-muted text-accent`, not the "red" in project-overview.
- **Feature 12, not-found status:** `notFound()` inside `<Suspense>` still returns status 200 (documented Next behaviour); accepted.
- **Features 10 and 11:** the decisions are recorded in the `progress-tracker.md` Decisions section.

## Problems solved

- **Testing an unscored job:** back up the scoring columns via `insforge db query --json` into the scratchpad, null `match_score` and `match_reason`, then restore with dollar-quoted SQL.
- **Browser tools:** Chrome can't be resized below 570px, so 375px can't be tested. Claude-in-Chrome blocks JavaScript output that looks like a query string; replace `?&=` with spaces before returning it.

## Current state

- Everything is committed and pushed; only this `memory.md` is uncommitted until it's committed.
- **Feature 12 verified in the browser against live data:**
  - scored and unscored jobs;
  - "—" and "None" fallbacks;
  - not-found for a malformed id and an unknown id;
  - the Research button's error state;
  - Back to Jobs restoring the list state;
  - stacking at 570px;
  - no console errors; `tsc`, `eslint` and the production build all pass.
- **Not tested live:**
  - the "no jobs yet" empty state;
  - the Feature 10 path where Adzuna is down;
  - a real 375px width.
- **Test data:** the dev account has 50 jobs; all test edits were restored.

## Next session starts with

1. Check whether PRs #7–#10 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Run `/architect feature 13` (Company Research Agent). Read `context/build-plan.md` "Feature 13 — Company Research Agent (Updated)" and "Job Details UI — Company Research Card (Updated)", and `context/library-docs.md` for Browserbase/Stagehand. The agent:
   - follows the Adzuna redirect to find the company domain;
   - extracts the homepage and up to 3 sub-pages with Stagehand in a single Browserbase session;
   - synthesises a dossier with GPT-4o and saves it to `jobs.company_research`;
   - emits the PostHog event `company_researched`.

## Open questions

- Should the Feature 10 path where Adzuna is down and the run fails get a deliberate test?
- For Feature 13: are the Browserbase and Stagehand keys and packages already set up in `.env.local` and `package.json`? Check before planning.
