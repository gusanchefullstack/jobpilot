# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-rules.md and ui-tokens.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

---

## Components

### Shared utilities (app/globals.css)

- `bg-glow` — soft pink/blue radial glow (accent-light + info-light via color-mix). Homepage hero + bottom CTA only.
- `bg-hatch` — 135° diagonal hatch lines in `border-light` on `surface`. Bands between homepage sections.

### Logo — `components/layout/Logo.tsx`

- `/public/logo.png` (mark + wordmark) via `next/image`, `h-9 w-auto`, links to `/`. Prop `preload` for above-the-fold use.

### Navbar — `components/layout/Navbar.tsx`

- Prop `variant`: `"public"` (default — homepage, login) shows "Start for free" → `/login`; `"app"` (the `(app)` layout) shows a Sign out form button (`signOut` server action). Static — never reads the session, so pages keep their prerendered shell.

- `header`: `w-full border-b border-border bg-surface`
- Inner: `mx-auto grid h-16 max-w-360 grid-cols-[1fr_auto_1fr] items-center px-6 lg:px-20`
- Links: `text-sm font-medium text-text-dark hover:text-accent` (hidden below `md`)
- "Start for free": `rounded-md bg-text-slate px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm hover:bg-overlay-dark`
- Sign out (app variant): `inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary` + lucide `LogOut` (`size-4`)
- No active state yet — add it with the dashboard design in Feature 14.

### Footer — `components/layout/Footer.tsx`

- `flex justify-between px-6 py-12 lg:px-10`, Logo left, links `text-base text-text-dark hover:text-accent` right.

### Dark CTA button (marketing) — `components/homepage/CtaButtons.tsx`

- Primary dark: `inline-flex h-12 items-center gap-2 rounded-md bg-text-slate px-6 text-base font-medium text-accent-foreground shadow-sm hover:bg-overlay-dark` + lucide `Play` (`size-3 fill-current`)
- Secondary: `inline-flex h-12 items-center rounded-md border border-border bg-surface px-6 text-base font-medium text-text-primary shadow-sm hover:bg-surface-secondary`
- Note: marketing pages use the dark button; in-app primary buttons stay `bg-accent` per ui-rules.

### Homepage layout — `app/page.tsx`

- Page `bg-surface`; content rail `mx-auto max-w-360 lg:px-20` with `border-x border-border` wrapper.
- Display headings: `text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] text-text-slate md:leading-[1.05]`
- Section headings: `text-4xl md:text-5xl font-semibold tracking-tight text-text-slate md:leading-[1.1]`
- Two-column split sections: `grid lg:grid-cols-2`; image side `bg-background`, text side `bg-surface`.
- Dashed gutter rail: wrapper `pl-6 md:pl-12` → inner `border-l border-dashed border-border px-6`.

### FeatureItem — `components/homepage/FeatureItem.tsx`

- Row `border-t border-border pl-6 md:pl-12`; inner `py-8 md:py-10 pl-6 pr-6 md:pr-8` with dashed rail, or `border-l-2 border-solid border-accent | border-success-darker` when `highlight` set.
- Title `text-lg md:text-xl font-semibold text-text-darker`; body `mt-3 text-base leading-7 md:leading-7.5 text-text-secondary`.

### SectionDivider — `components/homepage/SectionDivider.tsx`

- `h-14 md:h-20 border-y border-border` + `bg-hatch` (default) or `bg-surface` (`hatched={false}`).

### Testimonial — `components/homepage/Testimonial.tsx`

- Eyebrow `text-sm font-medium tracking-widest text-accent uppercase`; quote `text-2xl md:text-3xl md:leading-11 font-medium text-text-darker`; avatar `size-12 rounded-lg`.

### Marketing images

- Hero preview `/public/images/dashboard-demo.png` (max-w-295, `preload`), jobs table `/public/images/jobs-lists.png` (max-w-145), agent log `/public/images/agnet-log.png` (max-w-133), avatar `/public/images/user-icon.png`. Static imports so `next/image` gets intrinsic dimensions.

### Login page — `app/(auth)/login/page.tsx`

- Public Navbar + `main` `flex flex-1 items-center justify-center bg-glow px-6 py-20` + Footer under `border-t border-border`.
- Auth card: `w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm`; centred Logo, title `mt-6 text-2xl font-semibold tracking-tight text-text-slate`, subtitle `mt-2 text-sm text-text-secondary`, fine print `text-xs text-text-muted`.

### Error banner (inline alert)

- `role="alert"` `flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error` + lucide `CircleAlert` (`mt-0.5 size-4 shrink-0`). Always human-readable copy (see `LOGIN_ERRORS` in `lib/auth-constants.ts`).

### OAuth buttons — `components/auth/OAuthButtons.tsx`

- One `<form action={signInWithProvider}>`, one submit button per provider (`name="provider"`), `useFormStatus` drives pending state.
- Button: `inline-flex h-11 w-full items-center justify-center gap-3 rounded-md border border-border bg-surface px-4 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary focus-visible:ring-1 focus-visible:ring-accent disabled:opacity-60`; icon `size-5`; pending swaps icon for lucide `LoaderCircle animate-spin` and label for "Redirecting…".
- Brand icons: `components/icons/GoogleIcon.tsx`, `GitHubIcon.tsx` — single-colour `currentColor` SVGs (no brand hex).

### App shell — `app/(app)/layout.tsx`

- `flex flex-1 flex-col bg-background` + `<Navbar variant="app" />` + `main` `mx-auto w-full max-w-360 flex-1 p-6 md:p-8`.

### PagePlaceholder — `components/layout/PagePlaceholder.tsx`

- Temporary protected-page stub: card `rounded-xl border border-border bg-surface p-6 shadow-sm`, title `text-base font-semibold text-text-primary`, `requireUser()` inside `<Suspense>`. Replace per page when its feature is built.
