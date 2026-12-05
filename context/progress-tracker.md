# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** 4 — Job Details Page
**Last completed:** 12 Job Details Page — Full UI
**Next:** 13 Company Research Agent

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [x] 02 Auth
- [x] 03 PostHog Initialization
- [x] 04 Database Schema

### Phase 2 — Profile Page

- [x] 05 Profile Page — Full UI
- [x] 06 Profile Save Logic
- [x] 07 AI Profile Extraction from Resume
- [x] 08 Resume PDF Generation from Profile

### Phase 3 — Find Jobs Page

- [x] 09 Find Jobs Page — Full UI
- [x] 10 Adzuna Job Discovery
- [x] 11 Filter + Sort + Pagination

### Phase 4 — Job Details Page

- [x] 12 Job Details Page — Full UI
- [ ] 13 Company Research Agent

### Phase 5 — Dashboard

- [ ] 14 Dashboard Page — Full UI
- [ ] 15 Stats Bar — Real Data
- [ ] 16 Recent Activity — Real Data
- [ ] 17 Analytics Charts — PostHog Data

---

## Decisions Made During Build

- 2026-12-02 — Tailwind v4 tokens set up in `app/globals.css` (pre-Feature 01). Default Tailwind palette disabled via `--color-*: initial`. Added tokens `chart-axis`, `logo-start`, `logo-end` for hex values that had no token. Inter wired via `--font-inter` + `@theme inline`; Geist removed from root layout.
- 2026-12-02 — Added `lucide-react` (approved list). Added `bg-glow` / `bg-hatch` `@utility` classes in globals.css (token colors only). Homepage uses a dark `bg-text-slate` CTA button per design; the public Navbar lives in `app/page.tsx`, not the root layout, because app pages will need an auth-aware variant.

- 2026-12-04 — 02 Auth: `@insforge/sdk` 1.5.2 SSR helpers (`@insforge/sdk/ssr`), not the nonexistent `@insforge/ssr`. OAuth runs server-side (Server Action + PKCE cookie → `app/api/auth/callback/route.ts`); browser refresh via `app/api/auth/refresh/route.ts`. Next 16 `proxy.ts` replaces middleware (refresh + optimistic cookie guard).
- 2026-12-04 — Cache Components is on, so session reads must sit in `<Suspense>`. Auth is verified per page with `requireUser()` (lib/auth.ts DAL), not in `(app)/layout.tsx` — Next docs: layouts don't re-run on navigation. Protected pages live in the `(app)` route group.
- 2026-12-04 — Homepage stays fully static: CTAs/"Start for free" always link to `/login`, and `/login` redirects verified users to `/dashboard`.
- 2026-12-04 — Google icon is single-colour (`currentColor`) to keep the no-hex rule.
- 2026-12-04 — 03 PostHog: browser client initialised in `instrumentation-client.ts` (Next 16 client instrumentation hook) instead of a provider in the root layout or a `lib/posthog-client.ts` module. Components import `posthog` from `posthog-js` directly. Env vars are `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` + `NEXT_PUBLIC_POSTHOG_HOST` (not `NEXT_PUBLIC_POSTHOG_KEY`).
- 2026-12-04 — 03 PostHog: `posthog.identify(user.id, { email, name })` runs in the app-variant `Navbar` (client effect via the InsForge browser client), so it fires on every signed-in page, not only right after login. `posthog.reset()` + `user_logged_out` capture on the sign-out form submit.
- 2026-12-04 — 03 PostHog: server-side logging goes through OpenTelemetry → PostHog Logs (`instrumentation.ts` exports `posthogLogProvider` / `getPostHogLogger()`); the OAuth callback emits `oauth_callback_*` log records and flushes them in `after()`.
- 2026-12-04 — 04 Schema: managed as CLI migrations in `migrations/` (`init-schema`, `resumes-storage-policies`); never edit applied files — add a new migration. Owner columns reference `auth.users(id)` (not `profiles`) with `ON DELETE CASCADE`. Child→parent links are composite FKs on `(id, user_id)` so a job/log can only point at the same user's run/job; `ON DELETE SET NULL (col)`.
- 2026-12-04 — 04 Schema: `jobs` adds `description`, `adzuna_id` (`UNIQUE (user_id, adzuna_id)` — Feature 10 should upsert on it), `updated_at`. `source_url` holds Adzuna `redirect_url`; `external_apply_url` stays empty until research. CHECKs on `source`, `job_type`, `match_score`, `agent_runs.status`, `agent_logs.level`; profile dropdown enums are validated in the app (so GPT extraction can't break inserts).
- 2026-12-04 — 04 Schema: `profiles` adds `resume_pdf_key`; completion % / missing fields are computed in `lib/`, not stored; row is created lazily by Feature 06's upsert on `id`. `agent_logs.run_id` is nullable (research logs have only `job_id`). Grants: profiles/agent_runs S/I/U, jobs full CRUD, agent_logs S/I (append-only), anon nothing. Accepted: users can edit their own job rows (incl. `match_score`).
- 2026-12-04 — 04 Storage: private `resumes` bucket (created via `storage create-bucket resumes --private` — not tracked by migrations). Replaced InsForge's default bucket-agnostic `storage_objects_owner_*` policies with path-scoped `resumes_owner_*` (first folder = `sub`); the defaults let a user insert into another user's folder. A new bucket needs its own policies.
- 2026-12-04 — 05 Profile UI: one controlled `useState<ProfileFormData>` in `ProfileForm` (client). `ProfileFormData` = `Profile` minus `id`, timestamps, `is_complete`, `resume_pdf_url/key` (`types/index.ts`); sections get `data` + a typed `ProfileFieldUpdater`. Feature 06's `saveProfile()` takes this object.
- 2026-12-04 — 05 Profile UI: completion banner (`CompletionIndicator`) is a Server Component fed by `getProfileCompletion()` (`lib/profile-completion.ts`) on the **saved** profile — not live while typing; hidden at 100%. Required: full name, email, phone, location, current title, experience level, years, skills (≥1), work experience (≥1 role with company + title), education (degree + field + institution), job titles seeking, remote preference.
- 2026-12-04 — 05 Profile UI: work-experience dates are `<input type="month">` → `"YYYY-MM"`; "Currently working here" sets `endDate: null`. Max 3 roles (`MAX_WORK_EXPERIENCE`). Skills/Industries are tag inputs; Job Titles Seeking / Preferred Locations are comma-separated text → `string[]`. Empty text fields map to `null`; empty education maps to `null`.
- 2026-12-04 — 05 Profile UI: email comes from the session (`requireUser()`), read-only; everything else from `lib/mock-profile.ts` (delete in 06). Dropdowns are styled native `<select>` (`SelectInput`, `parseOption()` narrows without `as`). Degree options are app-side (`DEGREE_OPTIONS`), column stays free text. Cover Letter Tone added to Job Preferences (in build plan, missing from design).

- 2026-12-04 — 06 Save: `actions/profile.ts` — `saveProfile(data: ProfileFormData)` validates with zod (`lib/profile-schema.ts`, added `zod` from the approved list), takes email from the session, sets `is_complete` from `getProfileCompletion()`, and `.upsert([...], { onConflict: "id" })` with the user's JWT. PostgREST upsert writes only the columns sent, so form saves never touch resume columns and vice versa (verified).
- 2026-12-04 — 06 Resume: uploaded **from the browser** (`lib/insforge-client.ts`) to `resumes/{user_id}/resume.pdf` as soon as a valid file is picked — keeps the 5MB file off the 1MB Server Action body limit. SDK `upload()` has PUT semantics (same key overwrites; no upsert flag). Then `saveResume({ url, key })` checks `key === \`${user.id}/resume.pdf\`` and upserts `resume_pdf_url/key`. Independent of Save Profile.
- 2026-12-04 — 06 Read: `lib/profile-data.ts` `getProfile()` uses `.maybeSingle()` (no row → blank form via `emptyProfileFormData(email)`); a real read error renders an error card instead of a blank form so users can't save over their data. `requireUser()` is called outside the actions' try/catch so its `redirect()` isn't swallowed.

- 2026-12-04 — 07 Extract: `POST /api/resume/extract` reads the stored resume by `resume_pdf_key` (server client, user JWT), pdf-parse v2 → text (<100 chars → "Could not extract text…" 422, no GPT call), GPT-4o `json_object` / temp 0.3 / `max_completion_tokens` 800 (truncation = failure) in `agent/resume-extractor.ts`. Never writes the DB — returns data for the form; user saves via `saveProfile()`.
- 2026-12-04 — 07 Validation: `lib/extracted-profile-schema.ts` is lenient — every field repairs or falls back via `.catch()` (unknown enums → null, "2022" → "2022-01", "Present" → current role, max 3 roles, degree matched to `DEGREE_OPTIONS`); only a non-object response fails. Client re-validates the route response with the same schema (no `as`).
- 2026-12-04 — 07 Merge: `lib/merge-extracted-profile.ts` — resume wins where it found a value; null/empty keeps the user's value; skills/industries unioned; job titles / preferred locations / work experience / education replaced when present; email never touched. Form state lifted into `ProfileEditor` (client) so the Resume card can fill it; `ProfileForm` remounts via `key` after extract/undo so comma-list inputs resync. Undo restores the pre-extraction snapshot.

- 2026-12-04 — 08 Generate (deviates from build-plan §08, agreed in /architect): **preview, then replace.** `POST /api/resume/generate` reads the SAVED profile row, renders a PDF and returns the bytes (`application/pdf`; errors keep the JSON shape) — it never writes storage or the DB. The Resume card shows Open preview / Download (blob URL, revoked on discard/replace/unmount) + Discard / "Use as my resume" ("Replace my resume" when one exists). Keeping it reuses the 06 path exactly: `File` → browser upload to `resumes/{uid}/resume.pdf` → `saveResume()`. One active resume per user, so it replaces the uploaded original.
- 2026-12-04 — 08 Source & gating: the profile is the only source (Generate never reads the uploaded CV — fill experience via Extract + Save). `ProfileEditor` keeps a last-saved snapshot (`ProfileForm` `onSaved`); Generate is disabled while the form is dirty ("Save your profile to include your latest changes.") or when the saved profile lacks name + phone (`canGenerateResume()` in `lib/resume-generation.ts`, re-checked by the route → 422). Empty sections are omitted, never padded.
- 2026-12-04 — 08 GPT: `agent/resume-generator.ts` returns only `summary` + `bullets[]` per role, keyed by input index (`lib/generated-resume-schema.ts`, strict structure); gpt-4o JSON mode, temp 0.4, `max_completion_tokens` 900, truncation = failure. It rewrites existing role descriptions only; facts (contact, company, title, dates, education, skills) are rendered verbatim from the row. Roles with no description aren't sent and get no bullets; bullets for indexes not sent are dropped. No material (e.g. name + phone only) → no GPT call, so that path works without `OPENAI_API_KEY`.
- 2026-12-04 — 08 One page: `lib/resume-pdf.tsx` renders with normal wrapping (not `wrap={false}`, which clips), counts pages with pdf-parse v2 `getInfo().total`, and re-renders once with `TIGHT_RESUME_CAPS` if >1 page (no second GPT call); still >1 → 500. Worst case (3 roles × 4 bullets × 180 chars, 480-char summary, 24 skills) fits with the default caps.
- 2026-12-04 — 08 PDF styling — **documented exception to the no-hex rule:** react-pdf can't read CSS variables, so `lib/resume-pdf-tokens.ts` holds literal colours mirroring `ui-tokens.md` (one file only). Built-in Helvetica (WinAnsi: `•`, `–`, `·` render fine; non-Latin text would not). Hyphenation disabled (`Font.registerHyphenationCallback`); skills are comma-separated because react-pdf breaks lines after `·` with a stray hyphen. `components/resume/ResumeDocument.tsx` and `lib/resume-pdf.tsx` import `server-only` (resolved by Next; no package needed).
- 2026-12-04 — 09 Find Jobs UI: list state lives in the URL (`?q=&match=all|high|low&sort=score|newest|oldest&page=N`, defaults omitted) — `lib/jobs-query.ts` parses (bad values → defaults) and builds hrefs. `JobsList` (server) reads `requireUser()` + `searchParams` inside `<Suspense>` and passes the parsed query to the client `JobFilters` as props, so no `useSearchParams`. Selects push, debounced text replaces, every change resets to page 1.
- 2026-12-04 — 09 Data seam: `getJobsPage(query, now)` in `lib/jobs-data.ts` (server-only) filters/sorts/pages `lib/mock-jobs.ts` (24 rows, `found_at` = now − offset). Feature 11 keeps the signature and swaps the body for an InsForge query scoped to the user, then deletes `mock-jobs.ts`. Page size 20 (`JOBS_PAGE_SIZE`); page beyond the last clamps to the last. Score sort puts unscored (`match_score` null) last.
- 2026-12-04 — 09 Thresholds: High/Low Match split at `MATCH_THRESHOLD` (70, new `lib/utils.ts`); bar colours follow ui-rules (80/60, `scoreTone()` in `lib/job-display.ts`) — the design's 72%-orange is ignored. SOURCE column dropped (URL import is out of scope, every job is `search`); "Jobs by Adzuna" credit kept under the table.
- 2026-12-04 — 09 Search card: simulated in 09 — title required ("Enter a job title to search."), ~1.2s "Finding jobs…" pending, then the success banner with a mock message; the table doesn't change. Banner hidden until a search runs. Error state already built — Feature 10 replaces `simulateSearch()` with `POST /api/agent/find` and uses the response text.
- 2026-12-04 — Docs: Adzuna section of `library-docs.md` re-verified against the API (live `us` search). Fixed the `job_type` mapping (`contract_type` is `permanent`/`contract`; full/part time is `contract_time` → `toJobType()`), `adzuna_id` + upsert on `(user_id, adzuna_id)`, snippet → `description`, `external_apply_url` left empty, `formatSalary()` (min = max for predicted salaries, currency by country), and the env var is `ADZUNA_APP_KEY` (`.env.local` renamed by the user).
- 2026-12-04 — 10 Discovery (agreed in /architect): `POST /api/agent/find` is **one synchronous request** — `requireUser`-style 401, zod body (title 1–100, location ≤100), then a saved profile with **≥1 skill** or 422 (checked before any run row or Adzuna call). `agent/adzuna.ts` `discoverJobs()` opens an `agent_runs` row, searches, scores all results with `Promise.allSettled` (no limiter), upserts each job on `(user_id, adzuna_id)` as soon as it's scored, then closes the run (`completed` + `jobs_found`, or `failed`). Response `{ success, data: { message, jobsFound, strongMatches } }`; missing OpenAI/Adzuna keys → 503.
- 2026-12-04 — 10 Terms: "found" = listings saved this run (≤10, = `jobs_found`, not Adzuna's `count`); "strong match" = `match_score >= MATCH_THRESHOLD`; every job is saved whatever its score. A job found again is refreshed (new score, `run_id`, `found_at`) — no duplicates.
- 2026-12-04 — 10 Failures: a job whose scoring fails is still saved unscored (null score, empty skill arrays) + a `warning` log with `job_id`; it counts as found, not strong. All saves failing / Adzuna failing → run `failed` + `error` log + generic 500. Zero results → `completed`, `jobs_found` 0, "No jobs found … we search the US, UK, Canada and Australia." Logs: `info` at start, `success` at the end ("Searched "X" in Y — found N jobs, M strong matches.") — Feature 16 can read these.
- 2026-12-04 — 10 Matching: GPT gets current title, level/years, skills, titles seeking, remote preference, role titles/companies (empty fields omitted) — `buildProfileContext()`. gpt-4o JSON, temp 0.3, `max_completion_tokens` **400** (deviation from 300 — truncation risk). `lib/job-match-schema.ts`: score coerced/rounded/clamped 0–100, reason required, skill lists deduped/capped at 10.
- 2026-12-04 — 10 Location: keyword `parseLocation()` (see library-docs → Adzuna). Live-verified: "Remote" (was 0 results with `where=Remote`) → 10 jobs; "London" → gb with £ salaries.
- 2026-12-04 — 10 Table on real data (pulled forward from 11): `getJobsPage(userId, query)` selects only the list columns (`JobListItem` in `types/index.ts`) for the user, bounded at 1000 rows, and keeps the in-memory filter/sort/page; `lib/mock-jobs.ts` deleted. `SearchControls` calls `router.refresh()` after a successful search.
- 2026-12-04 — 10 PostHog: `posthog-node` installed; `lib/posthog-server.ts` (`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`). Route fires `job_search_started`; the agent fires `job_found` per saved job (`matchScore` may be null); both `shutdown()` before returning.
- 2026-12-04 — 11 Query (agreed in /architect): `getJobsPage(userId, query)` filters, sorts and pages in InsForge — one query on the normal path (`count: "exact"` + `.range()`), 20 rows per page. High/Low = `gte`/`lt` `MATCH_THRESHOLD` (unscored only in All). Score sort = `match_score` desc `nullsFirst: false`, then `found_at` desc; every sort ends with `id` asc so pages are stable. The 1000-row in-memory pass is gone.
- 2026-12-04 — 11 Search: case-insensitive "contains" on company OR title via `.or("company.ilike.…,title.ilike.…")`, no migration. `containsPattern()` escapes for LIKE (`\`, `%`, `_` literal), drops `*` (PostgREST's wildcard, not escapable), then double-quotes the value with `\` and `"` escaped so `,` `.` `:` `()` can't break the `or=` list. Unindexed — fine at per-user scale.
- 2026-12-04 — 12 Details (agreed in /architect): `/find-jobs/[id]` reads `getJob(userId, id)` (`lib/jobs-data.ts`, `JobDetail` columns, `.maybeSingle()`, malformed uuid → null without querying) inside `<Suspense>`; no job → `notFound()` (route `not-found.tsx`; inside Suspense the status stays 200 per Next docs — fine for a signed-in page). Description = the stored Adzuna snippet as-is (no responsibilities/requirements sections). View Job Post + Apply Now both open `source_url`; hidden if null.
- 2026-12-04 — 12 States: match pill coloured by `scoreTone()` (80/60); unscored → "Not scored" pill, re-score hint in AI Match Reasoning, Skills card hidden; scored with an empty list → "None". Gap-skill badges follow the design (accent-muted), not the "red tags" in project-overview.
- 2026-12-04 — 12 Back link: `JobsTable` rows link via `buildJobDetailsHref(id, query)` (list state incl. the clamped page); the details page runs its searchParams through `parseJobsQuery()` → `buildJobsHref()`, so Back to Jobs restores filters/sort/page and can only point at `/find-jobs`.
- 2026-12-04 — 12 Research button: `CompanyResearch` (client) already POSTs `{ jobId }` to `/api/agent/research` with pending/error states and `router.refresh()` on success; 404/503 → "Company research isn't available yet." Feature 13 adds the route + the 9-field dossier view (and `company_research` to the `getJob` select).
- 2026-12-04 — 11 Counts/clamp: a page past the end gets PostgREST `PGRST103`; caught → head count → last page fetched, URL unchanged (same quiet clamp as 09). The unfiltered count (empty-state choice) runs only when the filtered result is empty and a filter is active.
---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._

- 01/02: "Get Started" / "Start for free" link to `/login`; signed-in users are forwarded to `/dashboard` by the login page.
- 02 Auth: backend `allowed_redirect_urls` = `http://localhost:3000`, `http://localhost:3000/api/auth/callback` (managed in `insforge.toml` → `npx -y @insforge/cli config apply`). Add the production URL before deploying, and set `NEXT_PUBLIC_APP_URL` per environment.
- 02 Auth: OAuth currently uses InsForge's shared dev OAuth apps (consent screen says "InsForge Platform"). Configure our own Google/GitHub OAuth apps in the InsForge dashboard before launch.
- 05 Profile UI (bug fix in `lib/auth.ts`): with `partialPrefetching` on, `cookies()` can resolve during a runtime prerender, and the InsForge SDK's `Date.now()` (token expiry) then raised "unstable value `Date.now()` while prerendering" on every protected page once a user was signed in. Fixed with `await io()` (from `next/cache`) after the cookie check in `getCurrentUser()`. Any new helper that reads time/randomness after request data needs the same.
- 05/06 Profile: no view/download link for the stored resume yet (private bucket → needs `createSignedUrl`); the generated preview can be opened/downloaded before it is kept. Navbar active state still deferred to Feature 14.
- 07: `OPENAI_API_KEY` must be in `.env.local` (restart `next dev` after adding). Without it the route returns 503 "Resume extraction isn't available right now…". GPT output varies slightly between runs on ambiguous resumes (e.g. senior vs lead) — the review-then-save step is the guard.
- 08: verified in the browser — Generate → one-page preview from the saved profile; Discard leaves the stored object untouched (same size/`uploaded_at`); unsaved edit disables Generate with the hint and reverting re-enables it. Fixture renders: worst case and name/phone-only (no GPT) fit one page; an overflow fixture at schema max lengths spills on the first pass and fits after the tight-caps re-render (so the too-long 500 is a guard only). **Not yet exercised:** "Use as my resume" against the live profile (overwrites the user's real CV — needs their go-ahead) and the server 422 (client gating blocks it first).
- 08 GPT accuracy: the first live run put skills ("React and Node.js") into a role's bullets and merged FY23–FY25 with the FY21 figure. Fixed by splitting the input into `summaryContext` (summary only) vs per-role `description` (+ `isCurrent` for tense) and prompt rules against moving or merging facts; re-run traced every bullet to its own role. GPT output can still vary — the preview is the guard.
- 08: Extract on a generated name + phone-only PDF will likely hit the <100-character "Could not extract text…" 422 — expected, there is nothing to extract.
- 06: first behavioral RLS check passed — owner upsert on `profiles` and owner upload/overwrite in `resumes/{uid}/` work with the user's JWT. Cross-user denial was not exercised from the browser.
- 02 Auth: `/dashboard`, `/profile`, `/find-jobs`, `/find-jobs/[id]` are `PagePlaceholder` stubs until their features land. New protected pages/actions/route handlers must call `requireUser()`.
- Next 16 + Cache Components: run `npx next typegen` after adding routes so `PageProps<"/route">` types exist for `tsc`.
- 01 Homepage: Footer "Privacy Policy" and "Terms & Condition" point to `#` — no pages exist and they are out of scope.
- 01 Homepage: Dashboard preview, jobs table, agent log and avatar are the provided PNGs in `public/images/`, not rebuilt in HTML.
- Next 16: `next/image` `priority` is deprecated — use `preload`.
- 04 Schema: `npx -y @insforge/cli db query` refuses `set_config`/`SET ROLE` ("Changing SQL session configuration is not allowed"), so RLS can't be impersonation-tested from the CLI. Policies/grants were verified structurally; the first real behavioral check happens with a signed-in user in Feature 06.
- 04 Schema: `system.update_updated_at()` is InsForge's built-in trigger function — reuse it for any new `updated_at` columns.
- 03 PostHog: `lib/posthog-server.ts` was built in Feature 10 (see Decisions).
- 03 PostHog: client events so far — `marketing_cta_clicked` (homepage CTAs), `oauth_sign_in_started` (login buttons), `user_logged_out`. `Navbar` and `CtaButtons` became Client Components for this.
- 09: verified in the browser — simulated search (empty-title error, pending, banner); text filter → `?q=` with focus kept; High filter + Newest sort + back/forward; "zzz" → no-matches state → Clear filters resets URL and input; page 2 ("21 to 24 of 24", Next disabled, unscored last); bar colours by band; "No jobs yet" state (via a temporary empty mock); whole-row click → `/find-jobs/[id]`; 375px → table scrolls inside its card, no page overflow. No console errors. Navbar active state still deferred to Feature 14.
- 10: verified in the browser against the live APIs — "Frontend Engineer" in New York (10 jobs, 7 strong), Remote (10/10), London (10/7, £ salaries), New York again (dedupe: 30 rows / 30 unique `adzuna_id` after 4 runs; repeat re-scored 7 → 5 strong — normal GPT variance); table refreshes under the banner; 4 `agent_runs` `completed` with `jobs_found` 10; 8 `agent_logs` rows; 422 banner + profile link (by temporarily forcing the check — reverted) and no run created; no console errors. Unscored path forced (temporary `max_completion_tokens: 5`, reverted): "Backend Engineer" in "Toronto, ON" (ca) → "Found 10 jobs — none are strong matches yet.", 10 null scores sorted last, 10 `warning` logs with `job_id`, run `completed`; re-running re-scored all 10 (6 strong). PostHog received exactly 4 `job_search_started` + 40 `job_found` for the first four runs. **Not exercised:** the Adzuna-down / failed-run path.
- 10: Adzuna titles can carry leading spaces — `discoverJobs()` trims title and company before saving.
- 11: verified against live data (51 jobs incl. a temporary `ZZTEST a,b (c) "q" 50%_off back\slash C++` row, deleted afterwards): All/High/Low = 51/34/17 matching SQL; Match Score, Newest and Oldest orders identical to SQL `ORDER BY` across all 3 pages, unscored last (and excluded from Low → 16); `?page=9` → "41–51 of 51"; `?match=low&page=9` → page 1; searches `a,b`, `(c)`, `"q"`, `_`, `50%_off`, `back\slash`, `\`, `C++`, `ZZTEST CO` each match only the test row, `%` matches only the 2 titles with a literal `%`, `*` = no filter, `C#`/unknown text → no-matches state. No console errors; tsc/eslint/build pass.
- 12: verified in the browser against live data — scored job (80%, green pill, matched + gap badges), 75% → blue pill, salary/job type null → "—", empty gap list → "None", unscored (score + reason nulled via SQL, then restored from a backup) → "Not scored" + hint + no Skills card, `not-a-uuid` and an unknown uuid → "Job not found", Research Company → pending then "Company research isn't available yet.", High + Newest + page 2 → row → Back to Jobs restored "21 to 34 of 34". Narrowest Chrome window (570px) stacks with no horizontal overflow (375px not reachable). No console errors; tsc/eslint/build pass.
