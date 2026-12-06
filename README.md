# JobPilot

An AI job-search copilot. It finds jobs that fit your profile, scores each one against your skills, researches the company by browsing its website, and turns your profile into a one-page resume PDF.

![License](https://img.shields.io/badge/license-MIT-blue)
![Next.js](https://img.shields.io/badge/Next.js-16.5-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript)
![InsForge](https://img.shields.io/badge/backend-InsForge-22c55e)

![JobPilot dashboard](assets/dashboard.png)

## Table of Contents

- [Why JobPilot?](#why-jobpilot)
- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Contributing](#contributing)
- [Tests](#tests)
- [Roadmap](#roadmap)
- [What I Learned](#what-i-learned)
- [License](#license)
- [Credits](#credits)
- [Screenshots](#screenshots)
- [Author](#author)

## Why JobPilot?

Job boards give you hundreds of listings and no idea which ones fit. Before applying you still have to read each posting, compare it with your own experience, and dig through the company's website. JobPilot does that work for you: every job gets a match score with the skills you have and the ones you're missing, and one click produces a company dossier written for your profile.

## Features

- **Sign in with Google or GitHub** through InsForge Auth.
- **Profile**: upload a resume PDF and GPT-4o fills in the profile form. You review the fields before anything is saved.
- **Resume generator**: builds a one-page PDF from your saved profile, with a preview before it replaces your current resume.
- **Find Jobs**: searches Adzuna (US, UK, Canada and Australia), then scores every result against your skills. You can filter, sort and page through the results, and the URL keeps your view.
- **Job details**: match score, matched skills and skill gaps.
- **Company research agent**: Browserbase and Stagehand browse the company's site, then GPT-4o writes a nine-part dossier with sources. If browsing fails, it still writes the dossier from the job posting and your profile.
- **Dashboard**: live stats, recent activity, and charts. The job and research activity charts come from PostHog; the match-score distribution comes from Postgres.

## Architecture

![JobPilot system architecture](docs/architecture.png)

The source diagram is [docs/architecture.drawio](docs/architecture.drawio). Open it in [diagrams.net](https://app.diagrams.net) or the draw.io VS Code extension to edit it.

- **Next.js 16 (App Router, Cache Components)**: Server Components render every page. Each dashboard section streams in its own `<Suspense>` boundary. Mutations go through Server Actions.
- **API routes** handle the long-running work: job discovery, company research, and resume extraction and generation.
- **Agents (`/agent`)** call OpenAI, Adzuna and Browserbase, and save their results through the data layer.
- **InsForge** provides auth, Postgres with row-level security, and private storage for resumes. Dashboard numbers come from `SECURITY INVOKER` Postgres functions called with `rpc()`, so RLS still applies to every row.
- **PostHog**: `posthog-js` captures page views, and `posthog-node` captures agent events (`job_found`, `company_researched`). The dashboard reads those events back with HogQL through the `/query` API and caches the result for about 5 minutes.

## Installation

**Prerequisites**

- Node.js 20.9 or newer (developed on Node 26)
- An [InsForge](https://insforge.dev) project with Google and/or GitHub OAuth enabled
- API keys for [OpenAI](https://platform.openai.com), [Adzuna](https://developer.adzuna.com), [Browserbase](https://www.browserbase.com) and [PostHog](https://posthog.com)

**Steps**

```bash
# 1. Clone and install
git clone https://github.com/gusanchefullstack/jobpilot.git
cd jobpilot
npm install

# 2. Link the InsForge CLI to your project (writes .insforge/project.json)
npx -y @insforge/cli link

# 3. Apply the database migrations (tables, RLS, storage policies, dashboard functions)
npx -y @insforge/cli db migrations up --all

# 4. Create .env.local and fill in the variables listed below
touch .env.local
```

## Quick Start

```bash
npm run dev
```

1. Open <http://localhost:3000> and click **Start for free**.
2. Sign in with Google or GitHub.
3. On **Profile**, upload your resume (or fill in the form) and save. Scoring needs at least one skill.
4. On **Find Jobs**, search for a title such as `Frontend Engineer` in `New York`. The search takes about 20–40 seconds while each job is scored.
5. Open a job and click **Research Company**. The dossier takes about 45–90 seconds.
6. Open **Dashboard** to see your stats and charts.

For a production build, run `npm run build && npm start`.

## Environment Variables

Put these in `.env.local`. It is ignored by git, so never commit it.

| Variable | Description | Required | Default |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_INSFORGE_URL` | InsForge project URL (`oss_host` in `.insforge/project.json`) | Yes | — |
| `NEXT_PUBLIC_INSFORGE_ANON_KEY` | InsForge anon key (`npx -y @insforge/cli secrets get ANON_KEY`) | Yes | — |
| `OPENAI_API_KEY` | GPT-4o for scoring, dossiers, resume parsing and rewriting | Yes | — |
| `ADZUNA_APP_ID` | Adzuna application ID | Yes | — |
| `ADZUNA_APP_KEY` | Adzuna application key | Yes | — |
| `BROWSERBASE_API_KEY` | Browserbase key for company research | Yes | — |
| `BROWSERBASE_PROJECT_ID` | Browserbase project | Yes | — |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | PostHog project token, used to send events | No | analytics off |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog ingestion host | No | — |
| `POSTHOG_PERSONAL_API_KEY` | Personal API key with the `query:read` scope. Server-only; it powers the dashboard charts | No | charts show "not connected" |
| `POSTHOG_PROJECT_ID` | Numeric PostHog project ID | No | — |
| `POSTHOG_API_HOST` | PostHog **app** host (e.g. `https://us.posthog.com`), not the ingestion host | No | — |

Only variables that are safe to expose start with `NEXT_PUBLIC_`. Never add that prefix to a secret.

## API Reference

All routes need a signed-in session cookie. Errors share one shape: `{ "success": false, "error": "<message for the user>" }`.

### `POST /api/agent/find`

Searches Adzuna, scores every job against the user's profile, and saves the results. The call returns once every job is saved.

**Request:**

```json
{ "jobTitle": "Frontend Engineer", "location": "New York" }
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "message": "Found 10 jobs and saved 7 strong matches.",
    "jobsFound": 10,
    "strongMatches": 7
  }
}
```

Errors: `400` when the job title is missing, `401` when the user isn't signed in, `422` when the profile has no skills, `503` when the job search isn't configured.

### `POST /api/agent/research`

Browses the company's website and saves a dossier on the job.

**Request:**

```json
{ "jobId": "3f6c2a9e-8d41-4b7a-9c55-1e2f0a7b6d13" }
```

**Response (200):**

```json
{ "success": true, "data": { "researchedAt": "2026-12-05T18:42:10.512Z" } }
```

Errors: `400`, `401`, `404` (the job isn't found), `422`, `503`.

### `POST /api/resume/extract`

Reads the user's stored resume PDF and returns suggested profile fields. It never writes to the database.

**Response (200):**

```json
{
  "success": true,
  "data": {
    "full_name": "Jane Doe",
    "current_title": "Senior Frontend Engineer",
    "experience_level": "senior",
    "skills": ["React", "TypeScript", "Next.js"],
    "work_experience": [
      { "company": "Acme", "title": "Frontend Engineer", "startDate": "2022-01", "endDate": null, "isCurrent": true, "responsibilities": "Led the design-system migration…" }
    ]
  }
}
```

The response is abridged: the full payload has every profile field.

### `POST /api/resume/generate`

Renders a one-page resume from the saved profile. On success it returns `application/pdf` bytes for preview; nothing is stored.

`/api/auth/callback` and `/api/auth/refresh` handle the OAuth redirect and refresh the session token. They are internal routes, not meant to be called directly.

## Project Structure

```
app/
├── (app)/            # Signed-in pages: dashboard, find-jobs, find-jobs/[id], profile
├── (auth)/login/     # Sign-in page
├── api/              # agent/find, agent/research, resume/*, auth/*
└── page.tsx          # Marketing homepage
actions/              # Server Actions (auth, profile)
agent/                # AI agents: Adzuna discovery, matcher, company research, resume extract/generate
components/           # UI by area: homepage, dashboard, find-jobs, job-details, profile, layout
lib/                  # Data layer: InsForge clients, queries, zod schemas, PostHog query, PDF render
migrations/           # SQL migrations: schema + RLS, storage policies, dashboard functions
context/              # Project docs: architecture, UI tokens/rules, build plan, progress tracker
docs/                 # Architecture diagram (.drawio + .png)
proxy.ts              # Session refresh and route protection
```

## Contributing

1. Fork the repo and create a branch from `main`: `feature/<number>-<short-name>` for features, `fix/<short-name>` for fixes, `docs/<short-name>` for docs.
2. Read `AGENTS.md` and the `context/` docs first. They hold the architecture, the UI tokens, and the code standards. In particular, components use design tokens, never raw hex values or raw Tailwind colour classes.
3. Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:`), with one feature per pull request.
4. Make sure lint, type check and build pass (see [Tests](#tests)), then open a PR against `main` that describes what you changed and how you verified it.

## Tests

There is no automated test suite yet. Each feature was checked by hand in the browser against the live services, and the steps are recorded in `context/progress-tracker.md`. Before every PR, run:

```bash
npm run lint        # ESLint (eslint-config-next)
npx tsc --noEmit    # TypeScript strict mode
npm run build       # Production build, including Cache Components prerender checks
```

## Roadmap

- [x] Homepage, OAuth sign-in, PostHog setup
- [x] Database schema with RLS and private resume storage
- [x] Profile page: save, AI extraction from a resume, resume PDF generation
- [x] Find Jobs: Adzuna discovery with GPT-4o match scoring, plus filters, sort and pagination
- [x] Job details and the company research agent (Browserbase + Stagehand)
- [x] Dashboard: live stats, recent activity, PostHog and Postgres charts
- [ ] Automated tests (unit tests for `lib/`, Playwright for the main flows)
- [ ] CI workflow on GitHub Actions running lint, type check and build
- [ ] Background jobs for discovery and research instead of synchronous requests
- [ ] Tailored resume and cover letter for each job
- [ ] Deploy to production

## What I Learned

**Architecture**

- **Server-first Next.js 16.** Pages are async Server Components. Each data section has its own `<Suspense>` boundary and skeleton, so one slow query never blocks the page.
- **Cache Components.** `'use cache'` with an inline `cacheLife` holds the PostHog charts for 5 minutes. A cached function can't read `cookies()`, so the user ID is passed in as an argument, and that argument becomes part of the cache key. Errors thrown inside a cached function aren't cached, so a failed fetch retries on the next request.
- **Postgres functions instead of client-side aggregation.** The dashboard stats, recent activity and score buckets are each one `SECURITY INVOKER` SQL function. RLS still applies, `anon` has no `EXECUTE` permission, and the app makes one round trip per card instead of fetching every row.
- **Agents that degrade, not fail.** If browsing a company's site fails, the research agent still writes a dossier from what it has and records a warning. If scoring one job fails, that job is saved without a score instead of failing the whole search.
- **Split data sources on purpose.** The event charts come from PostHog, because events are the source of truth for activity over time. The score chart comes from Postgres, because the scores live there.

**Stack and docs**

- [Next.js docs](https://nextjs.org/docs) (version-matched copies ship in `node_modules/next/dist/docs/`), plus [Cache Components](https://nextjs.org/docs/app/getting-started/cache-components)
- [InsForge docs](https://docs.insforge.dev) for the SDK, SSR auth, RLS and `rpc()`
- [PostHog Query API (HogQL)](https://posthog.com/docs/api/queries)
- [Adzuna API](https://developer.adzuna.com/docs/search), [Browserbase](https://docs.browserbase.com), [Stagehand](https://docs.stagehand.dev)
- [OpenAI structured outputs](https://platform.openai.com/docs/guides/structured-outputs) with [zod](https://zod.dev)
- [Recharts](https://recharts.org), [@react-pdf/renderer](https://react-pdf.org)

**Errors solved**

- **"Unstable `Date.now()` while prerendering".** The InsForge SDK checks token expiry with `Date.now()` after the request's cookies have been read. The fix was `await io()` in `getCurrentUser()`.
- **Recharts blocking the prerender.** Recharts calls `Math.random()` during render, so the charts render only after mount, using a `useSyncExternalStore` client check.
- **Wrong order in recent activity.** Two timestamp formats were sorted as text. The fix was to cast both to `timestamptz` before ordering.
- **GPT moving facts between resume roles.** The fix was to send the summary and each role's description as separate inputs, and to add prompt rules against moving or merging facts.
- **Research agent inventing links and tech stacks.** The fix was `z.url()` validation, a check on link shape, and a prompt rule that the tech stack must come from the company's own pages.
- **The PostHog API host.** HogQL `/query` calls go to the app host (`us.posthog.com`), not the ingestion host (`us.i.posthog.com`).

## License

Distributed under the MIT License. See [LICENSE](./LICENSE) for details.

## Credits

- [InsForge](https://insforge.dev): auth, Postgres, storage
- [OpenAI](https://openai.com): GPT-4o scoring and writing
- [Adzuna](https://www.adzuna.com): job listings API
- [Browserbase](https://www.browserbase.com) and [Stagehand](https://www.stagehand.dev): headless browsing
- [PostHog](https://posthog.com): product analytics and HogQL
- [Recharts](https://recharts.org), [Lucide](https://lucide.dev), [Tailwind CSS](https://tailwindcss.com), [zod](https://zod.dev), [@react-pdf/renderer](https://react-pdf.org)
- Built with [Claude Code](https://claude.com/claude-code)

## Screenshots

| Homepage | Dashboard |
| --- | --- |
| ![JobPilot homepage](assets/homepage.png) | ![JobPilot dashboard](assets/dashboard.png) |

## Author

**Gustavo Sanchez** · [gustavosanchez.dev](https://www.gustavosanchez.dev)

- <img src="https://cdn.simpleicons.org/github" width="16" height="16" alt="" /> GitHub: [@gusanchefullstack](https://github.com/gusanchefullstack)
- <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/linkedin/linkedin-original.svg" width="16" height="16" alt="" /> LinkedIn: [gustavosanchezgalarza](https://www.linkedin.com/in/gustavosanchezgalarza/)
- <img src="https://cdn.simpleicons.org/x" width="16" height="16" alt="" /> X: [@gusanchedev](https://x.com/gusanchedev)
- <img src="https://cdn.simpleicons.org/bluesky" width="16" height="16" alt="" /> Bluesky: [@gusanchedev.bsky.social](https://bsky.app/profile/gusanchedev.bsky.social)
- <img src="https://cdn.simpleicons.org/devdotto" width="16" height="16" alt="" /> DEV: [@gusanchedev](https://dev.to/gusanchedev)
- <img src="https://cdn.simpleicons.org/frontendmentor" width="16" height="16" alt="" /> Frontend Mentor: [gusanchefullstack](https://www.frontendmentor.io/profile/gusanchefullstack)
- 🌐 Master.dev: [gustavosanchezdev](https://master.dev/u/gustavosanchezdev/)
- ✉️ Email: [hello@gustavosanchez.dev](mailto:hello@gustavosanchez.dev)
