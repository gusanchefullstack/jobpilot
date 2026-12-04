# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** 1 — Foundation
**Last completed:** 02 Auth
**Next:** 03 PostHog Initialization

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [x] 02 Auth
- [ ] 03 PostHog Initialization
- [ ] 04 Database Schema

### Phase 2 — Profile Page

- [ ] 05 Profile Page — Full UI
- [ ] 06 Profile Save Logic
- [ ] 07 AI Profile Extraction from Resume
- [ ] 08 Resume PDF Generation from Profile

### Phase 3 — Find Jobs Page

- [ ] 09 Find Jobs Page — Full UI
- [ ] 10 Adzuna Job Discovery
- [ ] 11 Filter + Sort + Pagination

### Phase 4 — Job Details Page

- [ ] 12 Job Details Page — Full UI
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

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._

- 01/02: "Get Started" / "Start for free" link to `/login`; signed-in users are forwarded to `/dashboard` by the login page.
- 02 Auth: backend `allowed_redirect_urls` = `http://localhost:3000`, `http://localhost:3000/api/auth/callback` (managed in `insforge.toml` → `npx -y @insforge/cli config apply`). Add the production URL before deploying, and set `NEXT_PUBLIC_APP_URL` per environment.
- 02 Auth: OAuth currently uses InsForge's shared dev OAuth apps (consent screen says "InsForge Platform"). Configure our own Google/GitHub OAuth apps in the InsForge dashboard before launch.
- 02 Auth: `/dashboard`, `/profile`, `/find-jobs`, `/find-jobs/[id]` are `PagePlaceholder` stubs until their features land. New protected pages/actions/route handlers must call `requireUser()`.
- Next 16 + Cache Components: run `npx next typegen` after adding routes so `PageProps<"/route">` types exist for `tsc`.
- 01 Homepage: Footer "Privacy Policy" and "Terms & Condition" point to `#` — no pages exist and they are out of scope.
- 01 Homepage: Dashboard preview, jobs table, agent log and avatar are the provided PNGs in `public/images/`, not rebuilt in HTML.
- Next 16: `next/image` `priority` is deprecated — use `preload`.
