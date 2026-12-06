# Memory — Build plan complete, all PRs merged to main

Last updated: 2026-12-06

## What was built

- **All 17 build-plan features are on `main`.** The last merge is `0100f0e` (PR #15).
- **This session:**
  - Feature 15: stats from `get_dashboard_stats()` (PR #13).
  - Feature 16: recent activity from `get_recent_activity()` (PR #14).
  - Feature 17: analytics charts (PR #15). Jobs Found and Research Activity come from PostHog via `lib/posthog-query.ts`; Score Distribution comes from `get_score_distribution()`.
- **PR stack #7–#15 merged in order** with merge commits (the same method as #1–#6). Each PR's base was switched to `main` right before its merge.
- **All nine `feature/09…17` branches deleted**, on GitHub and locally, after confirming each was fully merged. Only `main` exists now.
- **All three dashboard migrations are applied** to live InsForge:
  - `20261205231919` (stats);
  - `20261205234411` (activity);
  - `20261206001313` (scores).

## Decisions made

- **Dashboard DB reads** are `SECURITY INVOKER` Postgres functions with an `auth.uid()` filter, granted to `authenticated` only; display text is worded in TypeScript.
- **Chart sources:** PostHog for event histories (jobs found, research runs) and the DB for current state (score distribution). Score buckets include `<50`.
- **PostHog reads:**
  - server-only, through `/query` with a personal API key (`query:read`), with the user id as a HogQL `values` placeholder;
  - cached about 5 minutes per user with `'use cache'`;
  - personal API keys are always created by the user, never the agent.
- **Trend badges dropped**, because `jobs.found_at` resets on re-discovery and there is no `created_at`.
- **Merging:** use merge commits (not squash), so stacked branches can be retargeted to `main` without conflicts.

## Problems solved

- In zsh, `B="a b c"; git cmd $B` passes one argument, because zsh doesn't word-split. Use an array: `B=(a b c); git cmd "${B[@]}"`.
- `.env.local` once had bare variable names without `=`. Inspect it with the key masked (`sed` to the first 4 characters).
- `.env.example` is ignored by git (`.env*`), so new variable names are documented in `context/code-standards.md`.
- `'use cache'`: log errors before throwing (they're rebuilt as generic errors), and check configuration outside the cached function.

## Current state

- `main` is clean and up to date. There are no open PRs and no other branches.
- **Verified live:** all dashboard sections on real data, the not-connected and error states, and `tsc`, `eslint` and `next build` passing.
- `.env.local` has all `POSTHOG_*` values set.
- **Not checked visually:** loading skeletons, narrow-width stacking, empty states with real data, the activity date fallback.
- **Not deployed yet.**

## Next session starts with

1. Decide what's next. The build plan is complete, so the options are:
   - deploy;
   - test the untested paths;
   - polish (narrow-width layout, skeletons);
   - new features beyond the build plan.
2. **Before deploying:**
   - add production URLs to InsForge `allowed_redirect_urls` (`insforge.toml`, then `config apply`);
   - set up your own Google/GitHub OAuth apps (it currently uses InsForge's shared dev apps);
   - set every environment variable in the host, including `NEXT_PUBLIC_APP_URL` and the 3 `POSTHOG_*`.
   
   See the notes in `context/progress-tracker.md`.

## Open questions

- Should `.env.example` be tracked (adjust the `.env*` rule in `.gitignore`)?
- Should trends come back (via `jobs.created_at` or daily snapshots)?
- On serverless hosting, the in-memory `'use cache'` may not persist. Consider `'use cache: remote'` if PostHog rate limits become a problem.
- These paths still have no deliberate test:
  - Feature 13: timeout mid-browse, blocked site;
  - Feature 10: Adzuna down;
  - the narrow-width dashboard.
