# Memory — Features 05–07 Complete (Profile page, save, AI extraction)

Last updated: 2026-12-04

## What was built

- **05 Profile Page UI** (PR #3, merged) — `components/profile/*`, `lib/profile-completion.ts`, `lib/profile-options.ts`, `lib/profile-form.ts`, `ProfileFormData` types. Plus auth fix: `await io()` in `lib/auth.ts` `getCurrentUser()`.
- **06 Profile Save Logic** (PR #4, merged) — `actions/profile.ts` (`saveProfile`, `saveResume`), `lib/profile-schema.ts` (strict zod), `lib/profile-data.ts` (`getProfile`, `emptyProfileFormData`). Resume uploads from the browser to `resumes/{user_id}/resume.pdf`.
- **07 AI Profile Extraction** (PR #5, merged) —
  - `app/api/resume/extract/route.ts` → `agent/resume-extractor.ts` (pdf-parse v2 text, GPT-4o JSON). Never writes the DB.
  - `lib/extracted-profile-schema.ts` (lenient, per-field `.catch`), `lib/merge-extracted-profile.ts`.
  - `components/profile/ProfileEditor.tsx` now owns form state (Resume card + notice/Undo + form); `ProfileForm` receives `data`/`onChange` and is remounted via `key` after extract/undo.
  - Deps added: `zod`, `openai` 7.x, `pdf-parse` 2.x. `next.config.ts` has `serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"]`.
- Context docs updated every feature (`progress-tracker.md`: 05–07 checked, next = 08; `library-docs.md`, `architecture.md`, `ui-registry.md`).

## Decisions made

All in `context/progress-tracker.md`. Most relevant for Feature 08:

- Profile data shape = `ProfileFormData`; work dates are `"YYYY-MM"`, current role has `endDate: null`; education may be null.
- The stored resume is private — read it by `profiles.resume_pdf_key` with the server client (user JWT); the URL alone isn't fetchable.
- AI output is never trusted: parse with a zod schema, treat `finish_reason === "length"` as failure, use `max_completion_tokens` (not deprecated `max_tokens`), model `gpt-4o`.
- AI features return data to the UI; the user reviews before anything is persisted.

## Problems solved

- `requireUser()` must sit outside a Server Action's try/catch (its `redirect()` throws).
- `partialPrefetching` + time reads after `cookies()` → `await io()` first.
- pdf-parse v2 API is `new PDFParse({ data })` → `getText()` → `destroy()`; v1 `pdf(buffer)` example in old docs was wrong.
- Clicking a client button immediately after navigation via the browser extension can fire before hydration — wait or use a real click after load.
- Mobile checks: extension window resize doesn't change the viewport; use a same-origin 390px iframe.
- `insforge db query` prints jsonb as `[object Object]` — cast `::text`.

## Current state

- `main` in sync with `origin/main`, clean (except this file). Phase 2: 05, 06, 07 done; 08 remaining.
- `OPENAI_API_KEY` is set in `.env.local` (user-managed; restart `next dev` after env changes).
- The signed-in user's profile holds **fictional test data** ("Jane Doe", generated test resume PDF) — user will replace it.
- Not exercised: missing-key 503 path, cross-user storage denial, `saveResume` with a forged key.

## Next session starts with

Create `feature/08-resume-pdf` off `main`, then run `/architect` for **08 Resume PDF Generation from Profile** (read `context/build-plan.md` §08 and `library-docs.md` → `@react-pdf/renderer` + OpenAI resume generation first; check its current API via Context7 before coding).

## Open questions

- Feature 08: where the generated PDF goes (download only vs stored in a bucket — `resumes/{uid}/resume.pdf` is the uploaded original and must not be overwritten), and whether GPT rewrites content or only formats profile data.
- `architecture.md` / `library-docs.md` PostHog sections still describe the original plan (`lib/posthog-client.ts`, `NEXT_PUBLIC_POSTHOG_KEY`).
- Before deploy: production URL in InsForge `allowed_redirect_urls`, `NEXT_PUBLIC_APP_URL`, own Google/GitHub OAuth apps, `OPENAI_API_KEY` in the hosting env, and `serverExternalPackages` verified on the host.
- Navbar active state deferred to Feature 14.
