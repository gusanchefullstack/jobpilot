# Memory — Features 05 + 06 Complete (Profile page UI + save logic)

Last updated: 2026-12-04

## What was built

- **05 Profile Page UI** — merged via PR #3. `components/profile/*` (banner, ring, resume upload, form + 5 sections, form primitives), `lib/profile-completion.ts`, `lib/profile-options.ts`, `lib/profile-form.ts`, `ProfileFormData` / `ProfileFieldUpdater` in `types/index.ts`.
- **Auth fix** (in PR #3): `lib/auth.ts` `getCurrentUser()` calls `await io()` after the cookie check.
- **06 Profile Save Logic** — merged via PR #4.
  - `actions/profile.ts`: `saveProfile(data)` (zod-validated upsert on `profiles.id`, email from session, `is_complete` from `getProfileCompletion()`) and `saveResume({ url, key })` (checks key is `{user.id}/resume.pdf`, records url + key).
  - `lib/profile-schema.ts` (zod schema), `lib/profile-data.ts` (`getProfile()` with `.maybeSingle()`, `emptyProfileFormData()`).
  - `ResumeUpload` uploads from the browser client on file pick; `ProfileForm` saves via `useTransition` with inline success/error; page shows an error card if the read fails. `lib/mock-profile.ts` deleted. `zod` 4.6.7 added.
- Context docs updated each feature: `progress-tracker.md` (05 + 06 checked, next = 07), `ui-registry.md`, `library-docs.md`, `architecture.md`.

## Decisions made

All recorded in `context/progress-tracker.md`. Most load-bearing for upcoming features:

- Resume file lives at `resumes/{user_id}/resume.pdf` (private bucket); read it by `profiles.resume_pdf_key` (download / signed URL) — the stored URL isn't publicly fetchable. Feature 07 extraction must fetch it server-side by key with the user's JWT.
- Resume upload happens in the browser (5MB files vs 1MB Server Action body limit); DB writes stay in Server Actions.
- Profile writes are partial upserts — only columns sent are written. Feature 07 auto-fill should fill the form state (client) and let the user Save, rather than writing the DB directly (not decided yet — confirm in /architect).
- Profile enums validated by the zod schema (not DB CHECKs), so GPT output must pass `profileFormSchema` before saving.

## Problems solved

- `requireUser()` inside a Server Action's try/catch swallows its `redirect()` — call it before `try`.
- With `partialPrefetching`, any time/random read after `cookies()` needs `await io()` (fixed once in the auth DAL).
- SDK `storage.upload()` overwrites the same key (no upsert flag); `database.from()` is postgrest-js, so `.upsert(..., { onConflict })` and `.maybeSingle()` exist.
- Chrome window resize via the extension didn't change the viewport; a same-origin 390px iframe works for mobile checks.
- `insforge db query` prints jsonb as `[object Object]` — cast with `::text`.

## Current state

- `main` in sync with `origin/main`, clean tree (except this file). Phase 2: 05 + 06 done.
- Signed-in user's profile row contains **test data** ("Test User", Acme, State University, placeholder resume PDF) — user will overwrite via the form.
- Not exercised: cross-user storage write denial and `saveResume` with a forged key.
- Generate Resume button still inert (Feature 08); no view/download link for the stored resume.

## Next session starts with

Create `feature/07-ai-extraction` off `main`, then run `/architect` for **07 AI Profile Extraction from Resume** (read `context/build-plan.md` §07 and `library-docs.md` → OpenAI + pdf-parse first; load the relevant skills before using those libraries).

## Open questions

- Feature 07: does extraction write to the DB or only pre-fill the form for the user to review and save? How to map GPT output onto `profileFormSchema` (unknown enum values → null)?
- `architecture.md` / `library-docs.md` PostHog sections still describe the original plan (`lib/posthog-client.ts`, `NEXT_PUBLIC_POSTHOG_KEY`).
- Before deploy: production URL in InsForge `allowed_redirect_urls`, set `NEXT_PUBLIC_APP_URL`, own Google/GitHub OAuth apps.
- Navbar active state deferred to Feature 14.
