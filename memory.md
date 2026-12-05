# Memory — Feature 13, Company Research Agent (built, PR #11 open)

Last updated: 2026-12-04

## What was built

- **Feature 13, Company Research Agent** (`feature/13-company-research`, commit `5b9b053`, PR #11, base `feature/12-job-details-ui`):
  - `app/api/agent/research/route.ts`: POST `{ jobId }`. Responses: 401, 400, 404, 422 (profile incomplete), 503 (Browserbase not configured), 500, or 200 `{ success, data: { researchedAt } }`. Synchronous: the route waits for the whole run.
  - `agent/research.ts`, `researchCompany()`:
    - finds the website (Adzuna redirect → GPT-4o domain guess → guess from the name);
    - browses the homepage plus up to 3 same-domain sub-pages in one Browserbase session;
    - has GPT-4o write the dossier and saves it to `jobs.company_research`;
    - logs to `agent_logs` (`run_id: null`) and sends the PostHog event `company_researched`.
  - `lib/browserbase.ts` (server-only): launches the browser and creates Stagehand.
  - `lib/research-schema.ts`: zod schemas for extraction, the dossier, the stored dossier (adds `sources`, `researchedAt`) and the request/response.
  - `components/job-details/CompanyResearch.tsx`: dossier view, "Research again", and a fallback note when no website was used.
  - `JobDetails.tsx` parses the stored dossier with `storedDossierSchema`.
  - `getJob()` now selects `company_research`.
  - `types/index.ts`: `CompanyResearch.researchedAt`, and `JobDetail` includes `company_research`.
  - `next.config.ts`: `serverExternalPackages` includes `@browserbasehq/stagehand`.
  - `package.json`: Stagehand ^4.5.0, plus `overrides` so Stagehand uses the project's zod.
- **Context docs updated:**
  - `progress-tracker.md`: Last = 13, Next = 14, Phase 5.
  - `architecture.md`.
  - `library-docs.md`: Stagehand v4 section rewritten; Company Research Pattern.
  - `ui-registry.md`: dossier view, via `/imprint`.

## Decisions made

- **PR stack:** #7 (Feature 09, base `main`) → #8 → #9 → #10 → #11. Merge them in order, switching each next PR's base after each merge.
- **Finding the website:** Adzuna redirects are unreliable (403 or Adzuna's own page), so a GPT-4o domain lookup is the main path. The user approved this.
- **Site check:** the homepage extraction returns `matchesCompany`. If it's false or the page is empty, skip browsing and write the dossier from the job posting and the profile only. Then `sources` is empty and the card says so.
- **Synchronous research:** no background job; a run takes about 20–45s.
- **Re-runs:** "Research again" overwrites the dossier and stamps `researchedAt`. A failed re-run keeps the old dossier.
- **Tech stack:** must come only from the research or the job posting, never from the candidate's skills (a prompt rule).

## Problems solved

- **Stagehand version:** it is 4.5, not v3; read the API from the package types.
  - `Stagehand.create({ browser, model, logging })` after `browserbase.launch({ apiKey, projectId, api_timeout })`.
  - `page.goto` takes `timeout`, not `timeoutMs`.
  - Session length is set with `api_timeout`; `timeout` isn't accepted.
  - Close both `stagehand` and `browser`.
- **Element IDs instead of URLs:** Stagehand returns element IDs for link fields unless they are declared `z.url()`. Links must also match `^(https?://|/)`.
- **zod type conflicts:** Stagehand's nested zod copy caused TS errors; fixed with npm `overrides` (`"zod": "$zod"`).
- **Sign-in:** when the dev session expires, ask the user to sign in; never sign in on their behalf.

## Current state

- Everything is committed and pushed. Only this `memory.md` is uncommitted until it's committed.
- **Verified live:**
  - Capital One: dossier from 4 real pages in about 43s.
  - Obscure company: fallback dossier in about 11s.
  - "Research again" keeps the old dossier visible, then replaces it.
  - 503, 404 and 400 responses.
  - `agent_logs` entries and PostHog events.
  - `tsc`, `eslint` and the build pass.
- **Not tested:** a timeout mid-browse, the 422 from this route, a site that blocks the browser.

## Next session starts with

1. Check whether PRs #7–#11 have merged, and switch each next PR's base to `main` as earlier ones merge.
2. Read `context/build-plan.md` for Feature 14 and run `/architect feature 14`. Create its branch from `feature/13-company-research` unless the stack has merged.

## Open questions

- Should the untested Feature 13 paths (timeout mid-browse, blocked site) get a deliberate test?
- Should the Feature 10 path where Adzuna is down and the run fails get a deliberate test?
