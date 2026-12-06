# Architecture

## Stack

| Layer                          | Tool                     | Purpose                                          |
| ------------------------------ | ------------------------ | ------------------------------------------------ |
| Framework                      | Next.js 16 (App Router)  | Full stack framework                             |
| Auth + DB + Storage + Realtime | InsForge                 | Entire backend                                   |
| Cloud browser                  | Browserbase              | Company research — browsing company public pages |
| AI browser control             | Stagehand                | Company page interaction and content extraction  |
| Job Discovery                  | Adzuna API               | Job search and discovery                         |
| AI model                       | OpenAI GPT-4o            | Matching, research synthesis, extraction         |
| Analytics                      | PostHog                  | Event tracking and dashboard charts              |
| PDF generation                 | @react-pdf/renderer      | Resume PDF rendering                             |
| Styling                        | Tailwind CSS + shadcn/ui | UI components and styling                        |
| Language                       | TypeScript strict        | Throughout                                       |

---

## Folder Structure

```
/
├── AGENTS.md
├── migrations/                             → InsForge SQL migrations (schema, RLS, storage policies) — `db migrations new/up`
├── proxy.ts                                → Next 16 proxy (replaces middleware.ts) — refreshes InsForge session, guards protected routes
├── context/
│   ├── project-overview.md
│   ├── architecture.md
│   ├── ui-tokens.md
│   ├── ui-rules.md
│   ├── ui-registry.md
│   ├── code-standards.md
│   ├── library-docs.md
│   ├── build-plan.md
│   └── progress-tracker.md
├── app/
│   ├── layout.tsx                          → Root layout, PostHog provider
│   ├── page.tsx                            → Homepage
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx                   → Login page
│   ├── (app)/                             → Signed-in route group (static shell; pages call requireUser())
│   │   ├── layout.tsx                     → App navbar + main container
│   │   ├── dashboard/
│   │   │   └── page.tsx                   → Dashboard grid: banner (Suspense) + stats, activity, charts (mock until 15–17)
│   │   ├── profile/
│   │   │   └── page.tsx                   → Profile form + resume management
│   │   └── find-jobs/
│   │       ├── page.tsx                   → Find Jobs page — search controls + jobs list
│   │       └── [id]/
│   │           ├── page.tsx               → Individual job details page (JobDetails in <Suspense>)
│   │           └── not-found.tsx          → "Job not found" card
│   └── api/
│       ├── auth/
│       │   ├── callback/route.ts          → OAuth callback — exchanges insforge_code, sets session cookies
│       │   └── refresh/route.ts           → Session refresh endpoint for the browser client
│       ├── agent/
│       │   ├── find/route.ts              → Trigger Adzuna job discovery
│       │   └── research/route.ts          → Trigger company research agent
│       ├── resume/
│       │   ├── generate/route.ts          → Saved profile → one-page resume PDF bytes for preview (no writes)
│       │   └── extract/route.ts           → Extract profile data from uploaded resume PDF
├── agent/
│   ├── adzuna.ts                          → discoverJobs(): run row → Adzuna → parallel GPT-4o scoring → upsert per job → logs/events
│   ├── research.ts                        → researchCompany(): find homepage → browse (≤3 sub-pages) → GPT-4o dossier → jobs.company_research
│   ├── matcher.ts                         → scoreJob() + buildProfileContext() (GPT-4o, validated by lib/job-match-schema.ts)
│   ├── extractor.ts                       → GPT-4o job description extraction + structuring
│   ├── resume-extractor.ts                → Resume PDF text (pdf-parse) → GPT-4o profile fields (Feature 07)
│   ├── resume-generator.ts                → GPT-4o summary + bullets from profile text only (Feature 08)
│   └── types.ts                           → Agent-specific TypeScript types
├── actions/
│   ├── auth.ts                            → OAuth start + sign out (createAuthActions)
│   ├── profile.ts                         → saveProfile (zod-validated upsert) + saveResume (records browser upload)
│   └── jobs.ts                            → Job status updates
├── components/
│   ├── ui/                                → shadcn/ui components only
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   ├── NavLinks.tsx                   → client: active link via usePathname (in <Suspense>, plain links as fallback)
│   │   └── Footer.tsx
│   ├── homepage/
│   │   ├── Hero.tsx
│   │   ├── HowItWorks.tsx
│   │   └── Features.tsx
│   ├── dashboard/
│   │   ├── ProfileBanner.tsx              → server: requireUser + saved profile completion → banner (hidden at 100% / on read error)
│   │   ├── StatsBar.tsx                   → async: requireUser + getDashboardStats() → four stat cards (caption each), error card; StatsBarSkeleton fallback
│   │   ├── RecentActivity.tsx             → async: requireUser + getRecentActivity() → timeline (green jobs found / blue researched, researched titles link to the job), empty + error states; RecentActivitySkeleton fallback
│   │   ├── ChartCard.tsx                  → titled card, fixed chart height, status: ready / empty / not_connected / error / loading; hasChartData()
│   │   ├── DashboardCharts.tsx            → async server cards (research + jobs found from PostHog, scores from DB) + ChartCardSkeleton
│   │   ├── AnalyticsCharts.tsx            → client recharts: research bars, jobs-over-time area, score bars (render after mount)
│   │   └── styles.ts                      → dashboard card classes
│   ├── resume/
│   │   └── ResumeDocument.tsx             → react-pdf resume layout (server-only)
│   ├── profile/
│   │   ├── ProfileEditor.tsx              → form state, saved snapshot, extract/generate wiring
│   │   ├── ProfileForm.tsx
│   │   ├── ResumeUpload.tsx
│   │   ├── ResumePreview.tsx
│   │   └── CompletionIndicator.tsx
│   ├── find-jobs/
│   │   ├── SearchControls.tsx             → title/location form (client) → POST /api/agent/find, banner, router.refresh()
│   │   ├── JobsList.tsx                   → server: requireUser + searchParams → filters, table, pagination, Adzuna credit
│   │   ├── JobFilters.tsx                 → client: debounced text filter + match/sort selects → URL
│   │   ├── JobsTable.tsx                  → rows link to /find-jobs/[id]
│   │   ├── MatchScoreBar.tsx              → 4px bar + % (colour by score band)
│   │   ├── JobsPagination.tsx             → "Showing x to y of n" + page links
│   │   └── JobsEmptyState.tsx             → "no-jobs" / "no-matches"
│   └── job-details/
│       ├── JobDetails.tsx                 → server: requireUser + getJob → sections (notFound if missing) + skeleton
│       ├── JobHeader.tsx                  → Back to Jobs (list state), title/company, match pill, View Job Post
│       ├── JobInfoCards.tsx               → salary / location / job type / date found
│       ├── MatchReasoning.tsx             → GPT match reason (or unscored hint)
│       ├── SkillsComparison.tsx           → matched vs gap skill badges (scored jobs only)
│       ├── JobDescription.tsx             → stored Adzuna snippet
│       ├── CompanyResearch.tsx            → client: empty state / dossier view + Research Company · Research again → POST /api/agent/research
│       ├── ApplyButton.tsx                → full-width Apply Now (source_url, new tab)
│       └── styles.ts                      → shared card / icon tile / eyebrow classes
├── lib/
│   ├── insforge-client.ts                 → InsForge browser client instance
│   ├── insforge-server.ts                 → InsForge server client
│   ├── auth.ts                            → Auth DAL — getCurrentUser(), requireUser()
│   ├── auth-constants.ts                  → OAuth providers, PKCE cookie name, login error copy
│   ├── profile-data.ts                    → getProfile() (server read), emptyProfileFormData()
│   ├── profile-schema.ts                  → zod schema for saveProfile input
│   ├── profile-completion.ts              → completion % + missing fields (never stored)
│   ├── profile-options.ts                 → dropdown options, parseOption(), MAX_WORK_EXPERIENCE
│   ├── profile-form.ts                    → Profile row → ProfileFormData
│   ├── extracted-profile-schema.ts        → lenient zod schema for GPT extraction output (per-field .catch)
│   ├── merge-extracted-profile.ts         → merge extraction into form state (resume wins where found)
│   ├── resume-generation.ts               → canGenerateResume(), GPT input, caps, render model (client-safe)
│   ├── generated-resume-schema.ts         → zod schema for GPT resume text
│   ├── resume-pdf.tsx                     → renderToBuffer + one-page check (server-only)
│   ├── resume-pdf-tokens.ts               → PDF colours/sizes (documented hex exception)
│   ├── jobs-query.ts                      → Find Jobs URL state: parse/build ?q&match&sort&page, pagination items (client-safe)
│   ├── jobs-data.ts                       → getJobsPage(userId, query) — one InsForge query: filter/search/sort/page + count; containsPattern() escaping; getJob(userId, id) (server-only)
│   ├── job-display.ts                     → scoreTone(), formatFoundAt() relative dates (client-safe)
│   ├── find-jobs.ts                       → find request/response zod schemas + discoveryMessage() banner copy (client-safe)
│   ├── job-match-schema.ts                → zod schema for GPT match output (score clamped, skill lists repaired)
│   ├── dashboard-data.ts                  → getDashboardStats() / getRecentActivity() / getScoreDistribution() — rpc get_dashboard_stats / get_recent_activity / get_score_distribution, zod-validated, entries worded here (server-only)
│   ├── time-ago.ts                        → formatTimeAgo(date, now): "just now" … "Yesterday" … "Nov 28" (client-safe)
│   ├── utils.ts                           → MATCH_THRESHOLD (70) + shared helpers
│   ├── browserbase.ts                     → Stagehand v4: launchResearchBrowser() (Browserbase, 120s api_timeout) + createStagehand() (server-only)
│   ├── research-schema.ts                 → zod: Stagehand extract shapes, domain lookup, dossier (lenient), stored dossier, research API contract
│   ├── adzuna.ts                          → Adzuna client: parseLocation(), searchJobs(), toJobType(), formatSalary() (server-only)
│   ├── posthog-query.ts                   → getEventSeries(userId): one HogQL /query call (personal API key) → zero-filled daily job_found (30d) + company_researched (7d); 'use cache' ~5 min per user (server-only)
│   └── posthog-server.ts                  → createPostHogServer() — posthog-node, flushAt 1 / flushInterval 0 (null when unconfigured)
└── types/
    └── index.ts                           → Global TypeScript types
```

---

## System Boundaries

| Folder        | Owns                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `app/`        | Pages and API routes only. No business logic.                                                          |
| `agent/`      | All agent logic. Adzuna discovery, company research, matching, extraction. Nothing here touches React. |
| `actions/`    | Server Actions for UI-triggered mutations only. Profile save, profile update.                          |
| `components/` | UI only. No data fetching logic. No direct DB calls.                                                   |
| `lib/`        | Third party client initialisation and shared utilities only.                                           |
| `types/`      | TypeScript types shared across the project.                                                            |

---

## Data Flow

### UI Mutations (Server Actions)

```
User interaction in component
        ↓
Server Action in actions/
        ↓
InsForge DB write
        ↓
Revalidate or redirect
```

### Agent Operations (API Routes)

```
User clicks Find Jobs
        ↓
API route in app/api/agent/find
        ↓
Calls agent/adzuna.ts
        ↓
Adzuna API returns job listings
        ↓
GPT-4o scores each job against user profile
        ↓
Agent writes results to InsForge DB
        ↓
Page data revalidated
```

### Company Research (API Routes)

```
User clicks Research Company on job details page
        ↓
API route in app/api/agent/research
        ↓
Calls agent/research.ts
        ↓
Find homepage: Adzuna redirect (rarely works) → GPT-4o domain lookup → name guess (each must answer)
        ↓
Single Browserbase session (Stagehand v4): homepage (+ matchesCompany check) → up to 3 sub-pages
        ↓
Browser closed — GPT-4o synthesizes dossier from website research + job + profile
        ↓
Dossier saved to jobs.company_research (sources + researchedAt set by the server)
        ↓
Client router.refresh()

One synchronous request (~20–60s; browsing capped at ~115s). Any browser-side
failure degrades to a dossier from the job + profile alone.
```

### Resume Operations (API Routes)

```
Upload:   browser → Storage resumes/{uid}/resume.pdf → saveResume() records url + key
Extract:  POST /api/resume/extract → pdf-parse + GPT-4o → fields returned to the form (user saves)
Generate: POST /api/resume/generate → saved profile → GPT-4o summary/bullets → @react-pdf/renderer
          → PDF bytes returned for preview (no writes)
          → "Use as my resume" → same browser upload + saveResume() as Upload
```

---

## InsForge Database Schema

Source of truth: `migrations/` (applied with `npx -y @insforge/cli db migrations up --all`). Row types live in `types/index.ts`. Every owner column references `auth.users(id) ON DELETE CASCADE`; RLS is owner-only via `auth.uid()`, with explicit grants (anon has none).

| Table        | `authenticated` may          |
| ------------ | ---------------------------- |
| `profiles`   | select, insert, update       |
| `agent_runs` | select, insert, update       |
| `jobs`       | select, insert, update, delete |
| `agent_logs` | select, insert (append-only) |

**Functions** (called with `insforge.database.rpc()`; `SECURITY INVOKER`, so RLS still applies, plus an explicit `auth.uid()` filter; `EXECUTE` for `authenticated` only):

| Function                | Returns                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `get_dashboard_stats()` | json `{ total_jobs, avg_match_rate (int, null if none scored), companies_researched, jobs_this_week }` — Feature 15 |
| `get_recent_activity(max_entries int = 5)` | json array, newest first (limit clamped 1–20): `{ kind: 'run', id, occurred_at = completed_at, jobs_found, job_title }` for completed runs and `{ kind: 'research', id (job), occurred_at = dossier researchedAt, job_title, company }` for researched jobs — Feature 16 |
| `get_score_distribution()` | json array of six `{ bucket, count }` (`<50`, `50-60` … `90-100`, lower-inclusive; zeros included), scored jobs only — Feature 17 |

`jobs.found_at` is "last seen by a search": re-discovery upserts refresh it, so "jobs this week" includes re-found jobs, and past totals can't be rebuilt from it (no `created_at` on `jobs`).

### `profiles`

| Column              | Type        | Notes                                        |
| ------------------- | ----------- | -------------------------------------------- |
| id                  | uuid        | PK, references auth.users — row created lazily by the profile save upsert |
| full_name           | text        |                                              |
| email               | text        | Pre-filled from auth                         |
| phone               | text        |                                              |
| location            | text        | City, country                                |
| current_title       | text        | Most recent job title                        |
| experience_level    | text        | junior / mid / senior / lead                 |
| years_experience    | integer     |                                              |
| skills              | text[]      | Array of skill tags                          |
| industries          | text[]      | Industries worked in                         |
| work_experience     | jsonb       | Array of up to 3 roles                       |
| education           | jsonb       | Degree, field, institution, year             |
| job_titles_seeking  | text[]      | Roles they want                              |
| remote_preference   | text        | remote / onsite / hybrid / any               |
| preferred_locations | text[]      | Optional preferred locations                 |
| salary_expectation  | text        | Optional                                     |
| cover_letter_tone   | text        | formal / casual / enthusiastic               |
| linkedin_url        | text        |                                              |
| portfolio_url       | text        |                                              |
| work_authorization  | text        | citizen / permanent_resident / visa_required |
| resume_pdf_url      | text        | InsForge Storage URL (record only — bucket is private) |
| resume_pdf_key      | text        | Storage key in `resumes` — use for download / signed URL |
| is_complete         | boolean     | True when all required fields filled. Completion % and missing fields are computed in `lib/`, not stored |
| created_at          | timestamptz |                                              |
| updated_at          | timestamptz |                                              |

### `agent_runs`

| Column             | Type        | Notes                        |
| ------------------ | ----------- | ---------------------------- |
| id                 | uuid        |                              |
| user_id            | uuid        | References auth.users        |
| status             | text        | running / completed / failed |
| job_title_searched | text        |                              |
| location_searched  | text        |                              |
| jobs_found         | integer     | Total jobs discovered        |
| started_at         | timestamptz |                              |
| completed_at       | timestamptz |                              |

### `jobs`

| Column             | Type        | Notes                                          |
| ------------------ | ----------- | ---------------------------------------------- |
| id                 | uuid        |                                                |
| run_id             | uuid        | References agent_runs (same user) — null if from URL input or run deleted |
| user_id            | uuid        | References auth.users                          |
| source             | text        | search / url                                   |
| adzuna_id          | text        | Adzuna listing id — `UNIQUE (user_id, adzuna_id)` dedupes repeat searches |
| source_url         | text        | Adzuna `redirect_url` (View Job Post / Apply Now) |
| external_apply_url | text        | Employer page — unused (Adzuna redirects can't be followed server-side) |
| title              | text        |                                                |
| company            | text        |                                                |
| location           | text        |                                                |
| salary             | text        | If available                                   |
| job_type           | text        | fulltime / parttime / contract                 |
| description        | text        | Raw Adzuna description                         |
| about_role         | text        | 2-3 sentence summary                           |
| responsibilities   | text[]      | Bullet points                                  |
| requirements       | text[]      | Bullet points                                  |
| nice_to_have       | text[]      | Optional                                       |
| benefits           | text[]      | Optional                                       |
| about_company      | text        | Brief company description                      |
| match_score        | integer     | 0-100 scored against main profile (CHECK)      |
| match_reason       | text        | GPT-4o explanation                             |
| matched_skills     | text[]      | Skills user has that match                     |
| missing_skills     | text[]      | Skills user lacks                              |
| company_research   | jsonb       | Company dossier from research agent            |
| found_at           | timestamptz |                                                |
| updated_at         | timestamptz | Trigger-maintained                             |

### `agent_logs`

| Column     | Type        | Notes                            |
| ---------- | ----------- | -------------------------------- |
| id         | uuid        |                                  |
| run_id     | uuid        | References agent_runs — null for company research logs |
| user_id    | uuid        | References auth.users            |
| message    | text        | Human readable log entry         |
| level      | text        | info / success / warning / error |
| job_id     | uuid        | Optional — related job (same user) |
| created_at | timestamptz |                                  |

---

## InsForge Storage

| Bucket  | Path                         | Contents                  |
| ------- | ---------------------------- | ------------------------- |
| resumes | resumes/{user_id}/resume.pdf | Current active resume PDF |

Bucket is private. Object keys are `{user_id}/resume.pdf` (bucket name is not part of the key). `storage.objects` policies are path-scoped: the first folder must equal the caller's `sub` (migration `resumes-storage-policies`). Save both `url` and `key`; read the file by key (download or signed URL) — the URL alone is not publicly fetchable.

---

## Authentication

- Provider: InsForge Auth
- Methods: Google OAuth, GitHub OAuth
- Protected routes: /dashboard, /profile, /find-jobs, /find-jobs/[id]
- Public routes: /, /login
- `proxy.ts` (Next 16 — `middleware.ts` is deprecated) runs `updateSession()` on every request and redirects unauthenticated users away from protected routes
- OAuth is server-side: a Server Action starts it (`createAuthActions().signInWithOAuth`, PKCE verifier in an httpOnly cookie); `app/api/auth/callback/route.ts` exchanges `insforge_code` and sets the session cookies
- Session cookies: `insforge_access_token` (browser-readable, short-lived) + `insforge_refresh_token` (httpOnly) — managed only by the SDK helpers
- `app/api/auth/refresh/route.ts` (`createRefreshAuthRouter()`) lets the browser client refresh the access token
- Verified checks use the DAL in `lib/auth.ts`: `requireUser()` in every protected page, Server Action and Route Handler. With Cache Components on, call it inside a `<Suspense>` boundary. Never gate auth in a layout.
- On login → redirect to /dashboard
- OAuth providers (Google, GitHub) are enabled in the InsForge backend; every `redirectTo` URL must be in `allowedRedirectUrls`

---

## InsForge Client Pattern

Two separate InsForge instances — never mix them:

```typescript
// lib/insforge-client.ts
// Browser-side — client components, Storage uploads, realtime (read-only auth)
import { createBrowserClient } from "@insforge/sdk/ssr";
export const insforge = createBrowserClient();

// lib/insforge-server.ts
// Server-side — Server Components, API routes, Server Actions, agent code
import { cookies } from "next/headers";
import { createServerClient } from "@insforge/sdk/ssr";

export const createInsforgeServer = async () =>
  createServerClient({ cookies: await cookies() });
```

Both read `NEXT_PUBLIC_INSFORGE_URL` / `NEXT_PUBLIC_INSFORGE_ANON_KEY` automatically. Auth mutations use `createAuthActions()` from `@insforge/sdk/ssr` on the server. See `library-docs.md` → InsForge for full patterns.

---

## Browserbase Session Pattern

See `lib/browserbase.ts` — Stagehand v4 launches the session itself:
`browserbase.launch({ apiKey, projectId, api_timeout: 120 })` → `Stagehand.create({ browser, model })`.
One session per research run; close both handles in `finally`.

---

## Job Discovery Pattern

**Adzuna API — job search**

```typescript
const response = await fetch(
  `https://api.adzuna.com/v1/api/jobs/us/search/1?` +
    `app_id=${process.env.ADZUNA_APP_ID}&` +
    `app_key=${process.env.ADZUNA_APP_KEY}&` +
    `what=${encodeURIComponent(jobTitle)}&` +
    `where=${encodeURIComponent(location)}&` +
    `category=it-jobs&` +
    `results_per_page=10&` +
    `content-type=application/json`,
);
const data = await response.json();
// data.results — array of job listings
// Each job: title, company.display_name, location.display_name,
//           salary_min, salary_max, description, redirect_url, created
```

---

## Company Research Pattern

Implemented in `agent/research.ts` (Feature 13) — the code is the reference. Outline:

```typescript
const browser = await launchResearchBrowser();          // lib/browserbase.ts
const stagehand = await createStagehand(browser);
try {
  const [page] = await browser.context.pages();
  await page.goto(homepageUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
  const { data } = await stagehand.extract(instruction, homepageExtractSchema, { timeout });
  // matchesCompany false or empty → stop browsing; else up to 3 sub-pages
} finally {
  await stagehand.close();
  await browser.close();
}
```

---

## Invariants

Rules the AI agent must never violate:

- API routes contain no UI logic. Components contain no DB logic.
- Agent code in `/agent` never imports from `/components` or `/actions`.
- Server Actions never call agent functions. Agent functions are only called from API routes.
- All InsForge server-side writes use `createInsforgeServer()` — never the browser client.
- No hardcoded hex values or raw Tailwind color classes in components — use CSS variables from ui-tokens.md. Recharts gets colours as `var(--color-…)` strings.
- Recharts charts render only after mount (it calls Math.random() while rendering, which breaks the Cache Components prerender); their card reserves a fixed height.
- PostHog is read only server-side (`lib/posthog-query.ts`) with the personal API key — never from the browser and never with `NEXT_PUBLIC_` variables. The user id goes into HogQL as a `values` placeholder, never spliced into the string. Cached functions take the user id as an argument and never read cookies.
- Every Stagehand action is wrapped in try/catch. Failures are logged to agent_logs, never thrown to crash the run.
- Company research always returns a dossier when the browser side fails — GPT-4o synthesizes from the job posting and profile alone. Only a failed synthesis (or missing keys) is an error, and then nothing is saved.
- Browserbase sessions are always closed (stagehand.close() + browser.close() in finally) — never leave sessions open.
- Always scope InsForge queries to the current user_id — never query without a user filter. Database functions filter on `auth.uid()` (they run as the caller) and are granted to `authenticated` only.
- Adzuna API always includes category=it-jobs — never search without this filter.
- jobs.source is always 'search' or 'url' — never any other value.
