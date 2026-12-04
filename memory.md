# Memory — Feature 08 Resume PDF Generation (built, PR #6 open)

Last updated: 2026-12-04

## What was built

- Feature 08 is committed (`3705369`) on `feature/08-resume-pdf` and pushed. PR #6 against `main` is open, not merged.
- New files:
  - `app/api/resume/generate/route.ts` (POST, returns PDF bytes for preview)
  - `agent/resume-generator.ts` (GPT-4o rewrite of the summary and bullets)
  - `lib/resume-generation.ts` (gating, GPT input, caps, render model)
  - `lib/generated-resume-schema.ts`
  - `lib/resume-pdf.tsx` (render, page count, tight re-render)
  - `lib/resume-pdf-tokens.ts`
  - `components/resume/ResumeDocument.tsx`
- Modified:
  - `ProfileEditor` tracks the saved state (`saved` / `isDirty` / `generateBlockedReason`).
  - `ProfileForm` gets an `onSaved` prop.
  - `ResumeUpload` gets the Generate button, a preview panel and the keep path, which reuses the Feature 06 upload.
- Added dependency `@react-pdf/renderer` ^4.9.2.
- Context docs updated: `architecture.md`, `library-docs.md`, `build-plan.md` §08, `progress-tracker.md` and `ui-registry.md`. Status is Phase 3, next = 09.

## Decisions made

- **Preview-then-replace:** the generate route writes nothing; "Use as my resume" / "Replace my resume" uploads the blob from the browser to `{uid}/resume.pdf` and calls `saveResume()`.
- **Source:** the generated resume comes only from the SAVED profile. Generate is disabled while the form is dirty.
- **Minimum:** name + phone; email comes from the session.
- **GPT's job:** it writes only the summary and the per-role bullets. Each role's bullets come only from that role's description, and `summaryContext` feeds the summary only. Separate facts are never merged, and tense follows `isCurrent`.
- **One page:** caps → pdf-parse page count → one re-render with TIGHT caps → `ResumeTooLongError`. Never `wrap={false}`, because it clips.
- **Colours:** PDF colours are hex in `lib/resume-pdf-tokens.ts`, a documented exception to the no-hex rule.

## Problems solved

- First live GPT run invented facts: skills moved into bullets, separate figures merged, and the current role in past tense. Fixed by splitting the GPT input into summaryContext and roles, and with stricter prompt rules.
- A stray "·-" appeared at line ends in skills. Fixed by joining skills with ", ".
- InsForge CLI: `npx -y @insforge/cli db query ...`. The `npx insforge` form fails.
  - `storage.objects` uses `uploaded_at`; it has no `updated_at` column.
- Chrome's PDF viewer can't be screenshotted. Render pages locally with pdf-parse `getScreenshot` instead.

## Current state

- **Verified:**
  - live Generate returns a one-page PDF;
  - Discard leaves storage untouched;
  - the dirty-form gating works;
  - signed-out requests get 401;
  - test renders fit one page, including a profile that needed the tight re-render;
  - tsc, lint and build pass.
- **Not verified:** the keep path ("Use as my resume"), because it overwrites the user's real CV. The server 422 path is also unexercised, because the client gating blocks it.
- **Expected behaviour:** Extract on a name+phone-only generated PDF returns the "<100 chars" 422.

## Next session starts with

1. If the user approves (after they keep a copy of their CV), test the keep path:
   - the storage object's size and `uploaded_at` change;
   - `resume_pdf_key` stays `{uid}/resume.pdf`;
   - Extract works on the generated PDF.
2. Get PR #6 merged, then start Feature 09 (see `context/build-plan.md`) with `/architect`.

## Open questions

- Should the keep path be tested on the live profile, or with a throwaway test account?
