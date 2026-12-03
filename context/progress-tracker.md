# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** 1 — Foundation
**Last completed:** 01 Homepage (UI)
**Next:** 02 Auth

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [ ] 02 Auth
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

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._

- 01 Homepage: "Get Started" / "Start for free" currently link straight to `/login`. The auth-aware redirect (authenticated → `/dashboard`) needs InsForge sessions — wire it in 02 Auth.
- 01 Homepage: Footer "Privacy Policy" and "Terms & Condition" point to `#` — no pages exist and they are out of scope.
- 01 Homepage: Dashboard preview, jobs table, agent log and avatar are the provided PNGs in `public/images/`, not rebuilt in HTML.
- Next 16: `next/image` `priority` is deprecated — use `preload`.
