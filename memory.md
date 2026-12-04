# Memory — Feature 05 Profile Page UI (PR #3 open)

Last updated: 2026-12-04

## What was built

- **05 Profile Page — Full UI** on branch `feature/05-profile-ui`, PR #3 (https://github.com/gusanchefullstack/jobpilot/pull/3) — open, not merged.
  - `app/(app)/profile/page.tsx` — `requireUser()` inside `<Suspense>`; email from session, everything else from `lib/mock-profile.ts`.
  - `components/profile/`: `CompletionIndicator`, `CompletionRing`, `ResumeUpload`, `ProfileForm`, `PersonalInfoSection`, `ProfessionalInfoSection`, `WorkExperienceSection`, `WorkExperienceItem`, `EducationSection`, `JobPreferencesSection`, plus primitives `FormField` (exports `inputClassName`), `SelectInput`, `FormSection`, `TagInput`, `CommaListInput`.
  - `lib/profile-completion.ts` (`getProfileCompletion()`), `lib/profile-options.ts` (dropdown options, `parseOption()`, `MAX_WORK_EXPERIENCE`), `lib/profile-form.ts` (`toProfileFormData()`), `lib/mock-profile.ts`.
  - `types/index.ts`: `ProfileFormData`, `ProfileFieldUpdater`.
  - `context/ui-registry.md` and `context/progress-tracker.md` updated (05 checked, decisions recorded).
- **Auth bug fix** (separate commit in PR #3): `lib/auth.ts` `getCurrentUser()` now calls `await io()` (from `next/cache`) after the cookie check.

## Decisions made

All recorded in `context/progress-tracker.md`. The ones Feature 06 depends on:

- Form state is one controlled `useState<ProfileFormData>` in `ProfileForm`; Feature 06's `saveProfile()` should take that typed object (not raw `FormData`).
- Completion banner reflects the **saved** profile (server-computed), not live edits; hidden at 100%. Required fields list lives in `lib/profile-completion.ts` — `is_complete` in 06 should use the same function (`missing.length === 0`).
- Work-experience dates are `"YYYY-MM"`; current role → `endDate: null`; max 3 roles.
- Empty text inputs map to `null`; fully empty education maps to `null`.
- Cover Letter Tone was added to Job Preferences (in build plan, not in design).

## Problems solved

- Signed-in users saw every protected page stuck on its Suspense fallback: with `partialPrefetching` on, `cookies()` resolves during runtime prerender and the InsForge SDK's `Date.now()` errors. Fix: `await io()` before any SDK/time read after request data. Any new helper doing that needs the same.
- Browser testing needs a real session in the Claude Chrome tab group — the user must sign in via OAuth in that specific tab (cookies are per profile).

## Current state

- PR #3 open with 2 commits (`fix(auth)` + `feat(profile)`); lint, tsc, `next build` pass; verified in browser (banner 75%, tags, Enter doesn't submit, 3-role cap, current-role checkbox, PDF type/5MB checks).
- Not verified: mobile layout at phone width.
- Save Profile, Generate Resume, and resume upload are intentionally inert.
- `memory.md` is uncommitted on the branch.

## Next session starts with

Merge PR #3 (after a quick mobile-width check), pull `main`, create `feature/06-profile-save`, then run `/architect` for **06 Profile Save Logic**: `actions/profile.ts` `saveProfile(data: ProfileFormData)` upsert on `id`, resume upload to `resumes/{user_id}/resume.pdf` (persist url + key), `is_complete` from `getProfileCompletion()`, pre-fill from the DB row, delete `lib/mock-profile.ts`.

## Open questions

- Feature 06 is the first behavioral test of profiles RLS and the path-scoped `resumes` storage policies — watch for denials.
- `architecture.md` / `library-docs.md` still describe the original PostHog plan (`lib/posthog-client.ts`, `NEXT_PUBLIC_POSTHOG_KEY`) — not aligned with what was built.
- Before deploy: production URL in InsForge `allowed_redirect_urls`, set `NEXT_PUBLIC_APP_URL`, own Google/GitHub OAuth apps.
- Navbar active state still deferred to Feature 14 (design shows it).
