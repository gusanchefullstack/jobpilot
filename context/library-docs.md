# Library Docs

Project-specific usage patterns for every third party library in this project. This file only covers how we use each library in this specific project — rules, patterns, and constraints specific to JobPilot.

Read the relevant section before implementing any feature that touches these libraries.

---

## Before Using Any Library

Before implementing any feature that uses a third party library:

1. **Check AGENTS.md** at the project root — it lists every skill installed for this project and how to use them. Skills contain up-to-date API documentation, usage patterns, and best practices specific to this codebase.

2. **Check if an MCP server is configured** for that library. Some tools have MCP servers that give the AI agent direct access to documentation, logs, and debugging tools. If an MCP server is available — use it before falling back to general knowledge.

3. **Read this file** for project-specific patterns that override general library knowledge.

The order of authority is:

```
MCP server (real-time docs) → Skills via AGENTS.md → This file (project rules) → General training knowledge
```

Never rely on general training knowledge alone for library APIs — they change frequently and training data may be outdated.

---

## InsForge

**Check first:** Load the installed `insforge` skill (app code, especially `auth/ssr-integration.md`) and `insforge-cli` skill (backend/infra). If an InsForge MCP server is configured, use it; otherwise pull current docs with `npx -y @insforge/cli docs <feature> typescript`.

Last verified against InsForge docs + `@insforge/sdk` 1.5.2 on 2026-12-02.

**Package:** `@insforge/sdk` only. SSR helpers come from `@insforge/sdk/ssr`; the proxy helper from `@insforge/sdk/ssr/middleware`. There is no `@insforge/ssr` package.

**Env vars (`.env.local`):**

- `NEXT_PUBLIC_INSFORGE_URL` — backend URL
- `NEXT_PUBLIC_INSFORGE_ANON_KEY` — anon key (`npx -y @insforge/cli secrets get ANON_KEY`)
- `NEXT_PUBLIC_APP_URL` — app origin, used for OAuth `redirectTo` (`http://localhost:3000` in dev)

The SSR helpers read `NEXT_PUBLIC_INSFORGE_URL` / `NEXT_PUBLIC_INSFORGE_ANON_KEY` automatically. The admin API key (`.insforge/project.json`) is never used in app code.

### Client vs Server

Two separate instances — never mix them:

```typescript
// lib/insforge-client.ts — browser context only ("use client" modules)
import { createBrowserClient } from "@insforge/sdk/ssr";

export const insforge = createBrowserClient();
```

```typescript
// lib/insforge-server.ts — server context only
import { cookies } from "next/headers";
import { createServerClient } from "@insforge/sdk/ssr";

export const createInsforgeServer = async () =>
  createServerClient({ cookies: await cookies() });
```

**Rules:**

- Browser client — Client Components, Storage uploads, realtime subscriptions. Its auth surface is read-only (`getCurrentUser()`, `getProfile()`); never sign in/out from the browser.
- Server client — Server Components, Route Handlers, Server Actions, agent functions
- Never use browser client in server context
- Never use server client in browser context

---

### Auth

Session = two cookies managed by the SDK helpers — never set or rename them by hand:

| Cookie                   | httpOnly | Purpose                                       |
| ------------------------ | -------- | --------------------------------------------- |
| `insforge_access_token`  | no       | Short-lived JWT for server + browser SDK calls |
| `insforge_refresh_token` | yes      | Long-lived, server-owned refresh credential   |

```typescript
// Get current user in server context — always via the DAL in lib/auth.ts
import { getCurrentUser, requireUser } from "@/lib/auth";

const user = await requireUser(); // redirects to /login when signed out
const maybeUser = await getCurrentUser(); // SessionUser | null
```

`cacheComponents` is enabled: anything that calls these (they read `cookies()`) must render inside `<Suspense>`, or the build fails with "uncached or runtime data during prerendering". Do auth checks in pages/actions/route handlers, never in layouts.

**Auth mutations** (OAuth start/exchange, sign-out) run on the server with `createAuthActions()` so cookies can be written:

```typescript
// Server Action — start OAuth (provider: "google" | "github")
const cookieStore = await cookies();
const auth = createAuthActions({ cookies: cookieStore });
const { data, error } = await auth.signInWithOAuth(provider, {
  redirectTo: new URL("/api/auth/callback", process.env.NEXT_PUBLIC_APP_URL).toString(),
  skipBrowserRedirect: true,
});
// store data.codeVerifier in an httpOnly `insforge_code_verifier` cookie (maxAge 600), then redirect(data.url)

// Route Handler GET /api/auth/callback — InsForge appends ?insforge_code=
const response = NextResponse.redirect(new URL("/dashboard", request.url));
const auth = createAuthActions({ requestCookies: request.cookies, responseCookies: response.cookies });
await auth.exchangeOAuthCode(code, codeVerifier); // sets session cookies on `response`
response.cookies.delete("insforge_code_verifier");

// Sign out — Server Action
await createAuthActions({ cookies: await cookies() }).signOut();
```

```typescript
// app/api/auth/refresh/route.ts — browser client refreshes through this
import { createRefreshAuthRouter } from "@insforge/sdk/ssr";
export const { POST } = createRefreshAuthRouter();
```

```typescript
// proxy.ts (Next 16 — `middleware.ts` is deprecated) — refresh cookies before render
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@insforge/sdk/ssr/middleware";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  await updateSession({ requestCookies: request.cookies, responseCookies: response.cookies });
  return response;
}
```

**Rules:**

- OAuth callback is a Route Handler (`app/api/auth/callback/route.ts`), not a page — it must write response cookies
- Never call auth mutations from Client Components
- Server Actions return only safe data (user id/email), never token-bearing responses
- Only redirect to internal paths after auth
- Every `redirectTo` URL must be in the backend's `allowedRedirectUrls` (`npx -y @insforge/cli config ...`)

---

### DB Queries

All table access goes through `insforge.database`:

```typescript
// Read
const { data, error } = await insforge.database
  .from("jobs")
  .select("*")
  .eq("user_id", user.id)
  .order("found_at", { ascending: false });

// Insert — always pass an array
const { data, error } = await insforge.database
  .from("jobs")
  .insert([{ user_id: user.id, title, company, match_score }])
  .select()
  .single();

// Update
const { error } = await insforge.database
  .from("jobs")
  .update({ company_research: dossier })
  .eq("id", jobId)
  .eq("user_id", user.id); // always scope to user
```

**Rules:**

- Always scope queries to `user_id` — never query without user filter
- Reference users with `auth.users(id)`; RLS policies use `auth.uid()`
- Always handle the `error` return — never assume success
- Use `.single()` when expecting exactly one row; `.maybeSingle()` when the row may not exist yet (e.g. `profiles` before first save)
- Upsert: `.upsert([row], { onConflict: "id" })` (postgrest-js) — only the columns in `row` are written on conflict
- Never splice user text into `.or()` / `.ilike()` raw — use `containsPattern()` (`lib/jobs-data.ts`): LIKE-escape `\ % _`, drop `*`, double-quote with `\` and `"` escaped
- Paged lists: `.select(cols, { count: "exact" }).range(from, to)`; a range past the last row errors with `PGRST103` (not an empty list) — handle it. Counts only: `{ count: "exact", head: true }`
- `null` scores: Postgres sorts NULL first on DESC — pass `nullsFirst: false`

---

### Storage

```typescript
// Upload file
const { data, error } = await insforge.storage
  .from("resumes")
  .upload(`${userId}/resume.pdf`, file);

// Save BOTH url and key — url for display, key for download/delete
// data.url, data.key
```

**Storage paths:**

- Base resume: bucket `resumes`, key `{user_id}/resume.pdf`
- The bucket is private — store `key` in `profiles.resume_pdf_key` and read the file by key (download / signed URL); the returned `url` is not publicly fetchable

**Rules:**

- Base resume uploads overwrite by re-uploading to the same key — SDK 1.5.2 `upload()` has PUT semantics and no `upsert` option (verified in Feature 06: one object remains after a replace)
- The base resume is uploaded from the browser client (Client Component), not a Server Action — Server Action bodies are capped at 1MB by default and resumes can be 5MB. The DB write of `resume_pdf_url/key` still goes through a Server Action that checks the key is `{user.id}/resume.pdf`
- Always save both `url` and `key` back to the DB after upload
- Never write files to disk — always upload buffer directly to storage

---

## Adzuna API

**Check first:** Check AGENTS.md for an installed Adzuna skill. If none exists — use this file and the official Adzuna API docs (https://developer.adzuna.com/docs/search).

Last verified against the Adzuna docs + a live `us` search on 2026-12-04.

**Env vars (`.env.local`, server-only):** `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` (matches Adzuna's `app_key` param — never `ADZUNA_API_KEY`).

### Job Search

```typescript
// lib/adzuna.ts
export type AdzunaCountry = "us" | "gb" | "au" | "ca";

export async function searchJobs(
  jobTitle: string,
  location: string,
  country: AdzunaCountry = "us",
): Promise<AdzunaJob[]> {
  const params = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID!,
    app_key: process.env.ADZUNA_APP_KEY!,
    what: jobTitle,
    category: "it-jobs", // always filter to IT jobs
    results_per_page: "10",
    "content-type": "application/json",
  });

  // Only add where if location is provided
  if (location.trim()) {
    params.set("where", location.trim());
  }

  const response = await fetch(
    `https://api.adzuna.com/v1/api/jobs/${country}/search/1?${params}`,
  );

  if (!response.ok) {
    // never include the URL in the error — it carries app_key
    throw new Error(`Adzuna API error: ${response.status}`);
  }

  const data = await response.json();
  return data.results || [];
}
```

### Response Shape

Top level: `{ results: AdzunaJob[], count: number, mean: number }` — `count` is total matches across all pages.

Each Adzuna job result contains:

```typescript
type AdzunaJob = {
  id: string; // numeric string, e.g. "5635308680" → jobs.adzuna_id
  adref: string;
  title: string;
  company?: { display_name?: string }; // can be missing — guard it
  location?: { display_name?: string; area?: string[] }; // can be missing
  description: string; // snippet only (~500 chars) — not the full description
  redirect_url: string; // Adzuna tracking URL → redirects to actual job
  salary_min?: number; // may be fractional (e.g. 94489.19)
  salary_max?: number; // equals salary_min when the salary is predicted
  salary_is_predicted: "0" | "1" | 0 | 1; // live API sends a string, docs show a number
  contract_type?: "permanent" | "contract"; // often missing (3/10 in a live search)
  contract_time?: "full_time" | "part_time"; // full- vs part-time lives HERE
  created: string; // ISO date string
  category: { tag: string; label: string };
};
```

### Mapping helpers

```typescript
// job_type — DB CHECK allows only 'fulltime' | 'parttime' | 'contract' (or null).
// Never pass contract_type through: "permanent" violates the CHECK and fails the insert.
function toJobType(job: AdzunaJob): JobType | null {
  if (job.contract_type === "contract") return "contract";
  if (job.contract_time === "full_time") return "fulltime";
  if (job.contract_time === "part_time") return "parttime";
  return null;
}

const CURRENCY: Record<AdzunaCountry, string> = { us: "$", ca: "$", au: "$", gb: "£" };

// salary display string — single value when min === max (predicted salaries),
// either bound alone when only one is present, null when neither.
function formatSalary(job: AdzunaJob, country: AdzunaCountry): string | null {
  const c = CURRENCY[country];
  const k = (n: number) => `${c}${Math.round(n / 1000)}k`;
  const { salary_min: min, salary_max: max } = job;
  if (min == null && max == null) return null;
  if (min == null) return `Up to ${k(max!)}`;
  if (max == null || Math.round(min / 1000) === Math.round(max / 1000)) return k(min);
  return `${k(min)} - ${k(max)}`;
}

const isPredictedSalary = (job: AdzunaJob) => String(job.salary_is_predicted) === "1";
```

### Saving Jobs to DB

```typescript
// Map Adzuna result to jobs table
const jobRecord = {
  user_id: userId,
  run_id: runId,
  source: "search", // always 'search' for Adzuna jobs
  adzuna_id: job.id, // dedupe key — UNIQUE (user_id, adzuna_id)
  source_url: job.redirect_url, // View Job Post / Apply Now
  // external_apply_url: NOT set here — filled by company research later
  title: job.title,
  company: job.company?.display_name?.trim() || "Unknown company", // column is NOT NULL
  location: job.location?.display_name ?? null,
  salary: formatSalary(job, country),
  job_type: toJobType(job),
  description: job.description, // raw Adzuna snippet → `description`, not `about_role`
  match_score: scoredJob.matchScore,
  match_reason: scoredJob.matchReason,
  matched_skills: scoredJob.matchedSkills,
  missing_skills: scoredJob.missingSkills,
  found_at: new Date().toISOString(),
};

// Upsert so a repeat search refreshes the row instead of failing on the unique key
const { data, error } = await insforge.database
  .from("jobs")
  .upsert([jobRecord], { onConflict: "user_id,adzuna_id" })
  .select()
  .single();
```

**Rules:**

- Always include `category=it-jobs` — never search Adzuna without this filter
- Never pass `where` if location is empty — omit the parameter entirely
- `source` is always `'search'` for Adzuna jobs — never any other value
- Always set `adzuna_id` and upsert on `(user_id, adzuna_id)` — a plain insert fails on a repeat search
- `job_type` goes through `toJobType()` — never store `contract_type` raw
- Snippet goes to `description`; `about_role` / responsibilities / requirements are the structured breakdown (job details features)
- Leave `external_apply_url` empty — `source_url` holds `redirect_url`
- `salary_is_predicted` `"1"` means Adzuna estimated the salary — this is normal; compare with `String(v) === "1"`
- Adzuna description is a snippet — GPT-4o scores from it, not a full description
- Default country to `'us'` — support `gb`, `au`, `ca` as alternatives; the currency symbol follows the country
- Location → `parseLocation()` in `lib/adzuna.ts` (Feature 10, keyword-based, no GPT): "remote" is removed from `where` and appended to `what` (live: `where=Remote` → 0 results, `what="… remote"` → 24); country from country names → trailing state/province code (`, ON`, `, NSW`, `, TX`) → major cities, else `us` (so "London, ON" → ca, "Birmingham, AL" → us); a bare country name ("UK") omits `where` (as `where` it only matches listings literally located "UK")
- Outside us/gb/ca/au (e.g. "Berlin") the search runs in `us` and usually finds nothing — the zero-results message names the four countries
- Never log or return the request URL — it contains `app_key`

---

## Browserbase

**Check first:** Check AGENTS.md for an installed Browserbase skill. If a Browserbase MCP server is configured — use it. The skill/MCP will have the latest session management and API patterns.

### Session Creation — Company Research

```typescript
import Browserbase from "@browserbasehq/sdk";

const bb = new Browserbase({ apiKey: process.env.BROWSERBASE_API_KEY! });

// Single session for company research — sequential page visits
const session = await bb.sessions.create({
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  timeout: 120, // 2 minute session — visits 3-4 pages max
});
```

**Important — Browserbase runs independently from your Next.js server:**
Browserbase sessions run on Browserbase's cloud infrastructure, not inside your Next.js API route. The API route triggers the Browserbase session and returns a response while the session continues running independently on Browserbase's platform. Do not add `maxDuration` or any timeout configuration to Next.js API routes to accommodate Browserbase session length.

**Rules:**

- Always use single sessions — never parallel sessions (free plan limit)
- Session timeout is 120 seconds — sufficient for 3-4 page visits
- Always end sessions cleanly — call stagehand.close() when done
- Project ID always from `process.env.BROWSERBASE_PROJECT_ID` — never hardcode
- Browserbase client lives in `lib/browserbase.ts` — always import from there

---

## Stagehand

**Check first:** Check AGENTS.md for an installed Stagehand skill. If a Stagehand MCP server is configured — use it. The skill/MCP will have the latest act() and extract() patterns.

### Initialisation

```typescript
import { Stagehand } from "@browserbasehq/stagehand";

const stagehand = new Stagehand({
  env: "BROWSERBASE",
  apiKey: process.env.BROWSERBASE_API_KEY!,
  projectId: process.env.BROWSERBASE_PROJECT_ID!,
  browserbaseSessionID: session.id,
  model: { modelName: "openai/gpt-4o", apiKey: process.env.OPENAI_API_KEY! },
  disablePino: true,
});

await stagehand.init();
const page = stagehand.context.activePage()!;
```

### extract()

```typescript
import { z } from "zod";

const result = await stagehand.extract({
  instruction:
    "Extract the company overview, main product description, and any technology mentions from this page.",
  schema: z.object({
    companyOverview: z.string().optional(),
    mainProduct: z.string().optional(),
    techMentions: z.array(z.string()).optional(),
    navLinks: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
  }),
});
```

### act()

```typescript
// Always wrap in try/catch
try {
  await stagehand.act({
    action: "Click the About link in the navigation",
  });
} catch (error) {
  await logAgentError(jobId, null, error);
}
```

## Company Research Section

Replace the existing Stagehand "Company Research Pattern" section in library-docs.md with this:

---

### Company Research Pattern

Three-step process: homepage extraction → sub-page extraction → GPT-4o synthesis.
Job description and user profile come from DB — never re-fetch what you already have.
Browser's only job is the company website.

```typescript
// Step 1 — Homepage extraction
const homepageData = await stagehand.extract({
  instruction:
    "This is a company's homepage. Capture what the company actually does, who it's for, and any concrete signals (funding, customers, scale, mission, recent launches). Then find the internal links most worth visiting to research them as an employer.",
  schema: z.object({
    oneLiner: z.string().describe("What the company does in one sentence"),
    productSummary: z
      .string()
      .describe("What they build/sell and who it's for"),
    signals: z
      .array(z.string())
      .describe("Funding, notable customers, scale, mission, recent news"),
    pageLinks: z
      .array(
        z.object({
          url: z.string(),
          kind: z.enum([
            "about",
            "careers",
            "blog",
            "engineering",
            "product",
            "team",
            "other",
          ]),
        }),
      )
      .describe("Internal links worth visiting"),
  }),
});

// If oneLiner and productSummary are empty — wrong site or parked domain
// Skip to synthesis with job description and profile only
if (!homepageData.oneLiner && !homepageData.productSummary) {
  await stagehand.close();
  // proceed to synthesis with empty companyResearch
}

// Step 2 — Sub-page extraction (max 3, prefer about/blog/engineering/product over careers)
const subPageData = await stagehand.extract({
  instruction:
    "Extract substance that helps a candidate understand this company before applying: what they do, their values and how they work, the specific technologies and tools they use, notable projects or customers, and how the team operates. Ignore nav, footers, cookie banners, and generic marketing copy.",
  schema: z.object({
    keyPoints: z.array(z.string()),
    technologies: z
      .array(z.string())
      .describe("Specific languages, frameworks, tools, platforms"),
    valuesOrCulture: z
      .array(z.string())
      .describe("Stated values, working style, team norms"),
    notable: z
      .array(z.string())
      .describe("Customers, funding, scale, projects, awards"),
  }),
});

// Step 3 — GPT-4o synthesis (after browser closes)
// Feed three data sources: company research + job from DB + profile from DB
const systemPrompt = `You are a sharp career strategist preparing a candidate to apply for a specific role. You are given (a) research collected from the company's own website, (b) the job posting, and (c) the candidate's profile. Produce a concise, concrete briefing that gives this specific candidate an edge for this specific role.

Rules:
- Ground every company claim in the provided research or job posting. Never invent funding, customers, headcount, or facts. If research was thin, infer carefully from the job posting and say what's inferred.
- Be specific to THIS candidate. Connect their actual skills and past work to this company's stack, product, and values. No generic advice that would apply to anyone.
- Turn the candidate's missing skills into a strategy: how to frame the gap honestly and what adjacent experience to lean on.
- Talking points and questions must reference real things from the research, the kind of detail that signals the candidate did their homework.
- Keep every item tight: one or two sentences. No fluff.

Return ONLY valid JSON matching this shape:
{
  "companyOverview": string,
  "techStack": string[],
  "culture": string[],
  "whyThisRole": string,
  "yourEdge": string[],
  "gapsToAddress": string[],
  "smartQuestions": string[],
  "interviewPrep": string[],
  "sources": string[]
}`;

const userPrompt = `COMPANY RESEARCH (from their website):
${JSON.stringify(companyResearch)}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description}
Matched skills (already computed): ${job.matched_skills.join(", ")}
Missing skills (already computed): ${job.missing_skills.join(", ")}

CANDIDATE PROFILE:
Current title: ${profile.current_title}
Experience: ${profile.years_experience} years, level ${profile.experience_level}
Skills: ${profile.skills.join(", ")}
Work history: ${JSON.stringify(profile.work_experience)}`;

const response = await openai.chat.completions.create({
  model: "gpt-4o",
  response_format: { type: "json_object" },
  temperature: 0.4,
  messages: [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ],
});
```

**Dossier fields:**

| Field           | Type     | Purpose                                             |
| --------------- | -------- | --------------------------------------------------- |
| companyOverview | string   | What the company does                               |
| techStack       | string[] | Technologies they use                               |
| culture         | string[] | Values and working style                            |
| whyThisRole     | string   | Why this role exists                                |
| yourEdge        | string[] | Specific links between THIS candidate and this role |
| gapsToAddress   | string[] | Missing skills reframed as strategy                 |
| smartQuestions  | string[] | Questions that show real research                   |
| interviewPrep   | string[] | Topics to prepare for this role                     |
| sources         | string[] | Pages the company info came from                    |

**Rules:**

- Always use `extract()` with a Zod schema — never parse raw HTML or use regex
- Always wrap every `act()` and `extract()` in try/catch
- Always call `await stagehand.close()` when done — ends the Browserbase session
- Model is always `gpt-4o` — never use other models
- Temperature is `0.4` for synthesis — grounded but flexible enough to make real connections
- Max 3 sub-pages — never exceed this on free plan
- Always close session in finally block — never leave sessions open even if research fails
- Job description and profile always come from DB — never re-fetch via browser
- If browser research returns empty — still run synthesis with job + profile only
- yourEdge, gapsToAddress, and smartQuestions are the most valuable fields — never skip them

## OpenAI GPT-4o

**Check first:** Check AGENTS.md for an installed OpenAI skill. The skill will have the latest API patterns and model capabilities.

### Structured JSON Response

```typescript
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const response = await openai.chat.completions.create({
  model: "gpt-4o",
  response_format: { type: "json_object" },
  temperature: 0.3,
  messages: [
    {
      role: "system",
      content: "You are a job matching assistant. Return only valid JSON.",
    },
    {
      role: "user",
      content: `Your prompt here`,
    },
  ],
});

const result = JSON.parse(response.choices[0].message.content!);
```

**Temperature settings:**

- `0.3` — matching, scoring, extraction, research synthesis — deterministic results
- `0.7` — resume generation — natural variation

**SDK:** `openai` 7.x — use `max_completion_tokens` (`max_tokens` is deprecated in the SDK types). If `finish_reason === "length"` the JSON is truncated: treat as a failure. `OPENAI_API_KEY` lives in `.env.local` (server-only, never `NEXT_PUBLIC_`).

**Max tokens:**

- Job matching + scoring: `400` (300 truncated a full reason + both skill lists — Feature 10)
- Company research synthesis: `800`
- Resume generation: `1000`
- Profile extraction from resume: `800`

**Rules:**

- Model string is always `'gpt-4o'` — never use other model names
- Always use `response_format: { type: 'json_object' }` for structured data
- Always parse `response.choices[0].message.content` as string — even with json_object it returns a string
- Always validate parsed JSON before using — wrap in try/catch
- Match threshold is always `MATCH_THRESHOLD` from `lib/utils.ts` — never hardcode 70
- Company research synthesis must always return a complete dossier — never return empty even if browser research failed

---

## PostHog

**Check first:** Check AGENTS.md for an installed PostHog skill. If a PostHog MCP server is configured — use it. The skill/MCP will have the latest client and server patterns.

### Client Setup (Browser)

```typescript
// lib/posthog-client.ts
import posthog from "posthog-js";

export function initPostHog() {
  if (typeof window !== "undefined") {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST!,
      capture_pageview: false, // manual pageview tracking
    });
  }
}

// Capture event client-side
posthog.capture("job_found", {
  userId,
  source: "search",
  matchScore: score,
});
```

### Server Setup

```typescript
// lib/posthog-server.ts
import { PostHog } from "posthog-node";

export const createPostHogServer = () =>
  new PostHog(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST!,
    flushAt: 1, // send immediately
    flushInterval: 0, // no batching — Next.js functions are short-lived
  });

// Always use and shutdown in the same function
const posthog = createPostHogServer();
posthog.capture({
  distinctId: userId,
  event: "company_researched",
  properties: { userId, jobId, company },
});
await posthog.shutdown(); // required — ensures event is sent
```

**Rules:**

- Always call `await posthog.shutdown()` in server-side functions — events are lost without it
- `flushAt: 1` and `flushInterval: 0` always set on server client
- Event names must match exactly the list in `code-standards.md`
- Always include `userId` as a property on every server-side event
- Call `posthog.identify(userId)` after login on client side
- Call `posthog.reset()` on logout on client side

---

## @react-pdf/renderer

**Check first:** Check AGENTS.md for an installed react-pdf skill. PDF generation APIs can differ from general training knowledge.

### Resume PDF Generation

```typescript
import { renderToBuffer } from '@react-pdf/renderer'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica' },
  section: { marginBottom: 10 },
  heading: { fontSize: 14, fontWeight: 'bold' },
  text: { fontSize: 10 },
})

const ResumePDF = ({ profile }: { profile: Profile }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.section}>
        <Text style={styles.heading}>{profile.fullName}</Text>
        <Text style={styles.text}>{profile.email}</Text>
      </View>
    </Page>
  </Document>
)

// Generate buffer
const buffer = await renderToBuffer(<ResumePDF profile={profile} />)

// Upload directly to InsForge Storage
await insforge.storage
  .from('resumes')
  .upload(`${userId}/resume.pdf`, buffer, {
    contentType: 'application/pdf',
    upsert: true
  })
```

**Supported CSS properties:**
Only use these — others are silently ignored:
`padding, margin, fontSize, color, fontFamily, flexDirection, alignItems, justifyContent, borderRadius, width, height, fontWeight, textAlign, lineHeight`

**Rules:**

- Server-side only — never import in client components
- Always use `renderToBuffer` — not `renderToStream` or `PDFDownloadLink`
- PDF generation only in `app/api/resume/` routes
- Generated buffer is never written to disk
- **Project flow (Feature 08):** the route returns the PDF bytes for preview and does NOT upload. Keeping it goes through the browser upload + `saveResume()` path (the snippet's server-side `upload(..., { upsert: true })` is not used; the SDK has no upsert flag — same key overwrites)
- Keep to one page by checking the page count (pdf-parse v2 `getInfo().total`) and re-rendering with tighter caps — never `wrap={false}` on the Page (it clips overflow)
- Next 16 already lists `@react-pdf/renderer` in its built-in `serverExternalPackages` — no config needed
- Colours must be literals (no CSS variables in a PDF) — only in `lib/resume-pdf-tokens.ts`
- Bold: `fontWeight: "bold"` with the built-in Helvetica works. Disable hyphenation with `Font.registerHyphenationCallback((word) => [word])`

---

## pdf-parse

**Check first:** Check AGENTS.md for an installed pdf-parse skill.

### Extract Text from Uploaded Resume

Installed: `pdf-parse` 2.4.5 — **v2 API** (class-based; the v1 `pdf(buffer)` default export is gone). Used in `agent/resume-extractor.ts`.

```typescript
import { PDFParse } from "pdf-parse";

const parser = new PDFParse({ data: pdfBytes }); // Uint8Array from storage download
try {
  const { text } = await parser.getText();
} finally {
  await parser.destroy(); // always free pdfjs resources
}
```

**Rules:**

- Server-side only — never import in client components
- `next.config.ts` must keep `serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"]` (pdfjs worker + native canvas binding can't be bundled)
- The resume is read from storage by `profiles.resume_pdf_key` with the user's JWT (`storage.from("resumes").download(key)` → Blob) — never re-uploaded through the route
- Always handle parse errors — some PDFs are image-based and return empty text
- If the trimmed text is under ~100 characters — return error to user: "Could not extract text from this PDF. Please try a different file." (no GPT call)
