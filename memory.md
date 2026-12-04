# Memory — Feature 08 Resume PDF Generation (architected, not built)

Last updated: 2026-12-04

## What was built

- No code yet. Branch `feature/08-resume-pdf` created off `main` (clean).
- `/architect` session for Feature 08 completed; blueprint below agreed term-by-term, **final plan awaiting the user's explicit confirmation** before building.
- Features 05–07 are done and merged (PRs #3–#5); see `context/progress-tracker.md`.

## Decisions made (Feature 08 — not yet in context docs)

These override `build-plan.md` §08 and the `library-docs.md` react-pdf upload snippet (both must be amended during the build):

- **Preview-then-replace.** `POST /api/resume/generate` returns PDF bytes only — writes nothing to storage or DB. Resume card shows preview (blob URL: Open / Download) with **Use as my resume** + **Discard**.
- **"Use as my resume" reuses the Feature 06 path exactly:** wrap blob in `File` (`application/pdf`) → existing browser upload to `{uid}/resume.pdf` → `saveResume({ url, key })`. No new server-side storage write. Button label warns when it replaces an existing resume. One active resume per user (project-overview: multiple versions out of scope).
- **Source of truth = saved profile row (option A).** Generate never reads the uploaded CV. Experience/education come from the profile (typically filled via 07 Extract + Save). Empty sections omitted; nothing padded.
- **Gating:** Generate disabled while form is dirty, hint text: "Save your profile to include your latest changes." Minimum = name + phone (email from session), checked against the **last saved snapshot** (needs `onSaved(data)` from `ProfileForm` → `ProfileEditor`). Server re-checks → 422. After Extract the form is dirty, so Save is required first — intended.
- **GPT contract narrow:** GPT returns only `summary` + `bullets[]` per role keyed by input index; zod-validated with length bounds; `gpt-4o`, JSON mode, `max_completion_tokens`, `finish_reason === "length"` = failure. Rewrite existing descriptions only — never invent facts. Factual fields (contact, company, title, dates, education, skills) rendered verbatim from the row. Roles with empty description skipped. No material → skip GPT entirely (works without `OPENAI_API_KEY`; 503 only when GPT is needed).
- **One page:** hard caps in code (roles, bullets/role, chars/bullet, summary, skills); render with normal wrapping, count pages via pdf-parse v2; if >1 re-render once with tighter caps (no second GPT call). **Do not use `wrap={false}`** — docs say it clips overflowing content.
- **Hex exception:** react-pdf can't read CSS vars → single `lib/resume-pdf-tokens.ts` mirroring `ui-tokens.md`; log exception in tracker. Use only the style whitelist in `library-docs.md`.

## Planned files

`lib/resume-pdf-tokens.ts`, `lib/resume-generation.ts` (min-data check shared client/server, GPT input builder, caps), `lib/generated-resume-schema.ts`, `agent/resume-generator.ts`, `components/resume/ResumeDocument.tsx` (`import "server-only"`), `app/api/resume/generate/route.ts`; edits to `ProfileEditor`, `ProfileForm`, `ResumeUpload.tsx`; docs (tracker, library-docs, build-plan §08, architecture, ui-registry; `/imprint` for preview panel).

## Problems solved (research)

- `@react-pdf/renderer` latest 4.9.2 (peer React ^19 OK). Next 16 auto-externalizes it (listed in `node_modules/next/dist/docs/.../serverExternalPackages.md`) — no `next.config.ts` change.
- Return PDF from route as `new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/pdf" } })` — raw Buffer can fail `BodyInit` typing.

## Current state

- On `feature/08-resume-pdf`, no changes. Plan written, not confirmed.
- Carried over: `OPENAI_API_KEY` in `.env.local` (user-managed); signed-in profile holds fictional "Jane Doe" test data; not exercised: missing-key 503, cross-user storage denial, `saveResume` with forged key.

## Next session starts with

Get the user's confirmation of the Feature 08 plan (re-present the decisions above if needed), then `npm i @react-pdf/renderer` and build in the planned order: tokens → generation lib + schema → agent → ResumeDocument → route → ProfileEditor/ProfileForm snapshot + `onSaved` → ResumeUpload wiring + preview panel → docs → browser verification (dirty-disable, 422, name+phone-only render without GPT, full profile fits one page, Discard leaves stored object untouched, Extract reads generated PDF after replace), lint + typecheck.

## Open questions

- Which pdf-parse v2 method exposes page count (verify during build).
- Helvetica is Latin-1 only; confirm bold renders in first real output.
- Carried over: `architecture.md` / `library-docs.md` PostHog sections outdated; pre-deploy checklist (InsForge `allowed_redirect_urls`, `NEXT_PUBLIC_APP_URL`, own OAuth apps, `OPENAI_API_KEY` in host env, `serverExternalPackages` on host); navbar active state deferred to Feature 14.
