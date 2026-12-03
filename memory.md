# Memory — Feature 01 Homepage

Last updated: 2026-12-02 20:48

## What was built

- `app/page.tsx` — homepage composed from components below (default export `HomePage`).
- `components/layout/` — `Logo.tsx` (uses `/public/logo.png`, mark + wordmark), `Navbar.tsx` (public navbar: logo, Dashboard/Find Jobs/Profile links, "Start for free"), `Footer.tsx`.
- `components/homepage/` — `Hero.tsx`, `CtaButtons.tsx` (shared by hero + bottom CTA), `DashboardPreview.tsx`, `HowItWorks.tsx` ("Manage Your Job Search With Ease"), `Features.tsx` ("Apply With More Confidence, Every Time"), `FeatureItem.tsx`, `Testimonial.tsx`, `BottomCta.tsx`, `SectionDivider.tsx`.
- `app/globals.css` — added `@utility bg-glow` (pink/blue radial glow from accent-light/info-light via color-mix) and `@utility bg-hatch` (diagonal hatch bands).
- Installed `lucide-react` (approved dependency).
- Updated `context/ui-registry.md` (all homepage patterns/classes) and `context/progress-tracker.md` (01 checked, notes + decisions).

## Decisions made

- Marketing visuals (dashboard preview, jobs table, agent log, testimonial avatar) are the provided PNGs in `public/images/` via static `next/image` imports — not rebuilt in HTML.
- Public Navbar is rendered in `app/page.tsx`, not the root layout — app pages (dashboard etc.) will need an auth-aware navbar with active states.
- Marketing CTA buttons use dark `bg-text-slate` (per design); in-app primary buttons stay `bg-accent` per ui-rules.
- Homepage content rail: `max-w-360 lg:px-20` with `border-x border-border`; split sections are `grid lg:grid-cols-2`, dashed gutter rail `pl-6 md:pl-12` → `border-l border-dashed`.

## Problems solved

- Next 16: `next/image` `priority` is deprecated — use `preload` (or `loading="eager"`).
- Tailwind IntelliSense flags arbitrary values that have canonical equivalents (e.g. `max-w-[1440px]` → `max-w-360`) — use canonical classes.
- chrome-devtools full-page screenshots show lazy-loaded images blank; verify with viewport screenshots after scrolling. chrome-devtools can't save screenshots into the scratchpad path (outside its workspace roots) — omit `filePath`.
- `sips --cropOffset` on the large design PNGs behaves unexpectedly (offset not from top) — crops of design files may come out from the wrong region.

## Current state

- Homepage complete and visually verified against `context/designs/landing-page.png` at 1440px and 390px. Lint, `tsc --noEmit`, and `next build` pass.
- "Get Started" / "Start for free" link to `/login` unconditionally; "Find Your First Match" → `/find-jobs`. Footer Privacy/Terms link to `#`.
- Console 404s are prefetches of not-yet-built routes (/login, /dashboard, /find-jobs, /profile) — expected.
- Nothing committed yet (all work is uncommitted on `main`).

## Next session starts with

Feature 02 Auth: load the `insforge` skill + read `context/library-docs.md` InsForge section, then build `app/(auth)/login/page.tsx`, `app/(auth)/callback/page.tsx`, `lib/insforge-client.ts`, `lib/insforge-server.ts`, and route protection (check Next 16 docs in `node_modules/next/dist/docs/` — middleware may be renamed/changed). Then make homepage CTAs auth-aware (authenticated → `/dashboard`).

## Open questions

- Should the homepage work be committed before starting Feature 02?
- InsForge project/env vars (`NEXT_PUBLIC_INSFORGE_URL`, `NEXT_PUBLIC_INSFORGE_ANON_KEY`) — not yet confirmed whether they exist in `.env.local`.
