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

### Profile page — `app/(app)/profile/page.tsx`

- Column `mx-auto flex w-full max-w-3xl flex-col gap-6`; `requireUser()` + data inside `<Suspense>` (skeleton card "Loading your profile…").
- App card (profile): `rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8`. Card title `text-base font-semibold text-text-primary` (form card `text-xl`), subtitle `mt-1 text-sm text-text-secondary`.

### Form primitives — `components/profile/FormField.tsx`, `SelectInput.tsx`, `FormSection.tsx`

- `inputClassName` (export of FormField): `w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-text-secondary` — use for every text/number/month input and textarea.
- Field label: `mb-1.5 block text-xs font-medium tracking-wide text-text-dark uppercase`.
- `SelectInput<T>`: native select + `appearance-none pr-9`, lucide `ChevronDown` `absolute right-3 size-4 text-text-secondary`; empty option "Select…" ↔ `null`.
- `FormSection`: `fieldset border-t border-border pt-8`, legend `text-base font-semibold text-text-primary`, optional right-side action. Field grids `grid gap-5 md:grid-cols-2`, full-width fields `md:col-span-2`.

### TagInput — `components/profile/TagInput.tsx`

- Input + Add button `shrink-0 rounded-md bg-surface-tertiary px-4 py-2 text-sm font-medium text-text-primary hover:bg-border`; Enter adds (no form submit), case-insensitive dedupe.
- Chip: `inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-secondary px-2.5 py-1 text-sm font-medium text-text-primary` + lucide `X` `size-3.5 text-text-muted`.
- `CommaListInput` — plain input stored as `string[]` (split on commas, keeps its own text).

### CompletionIndicator + CompletionRing — `components/profile/`

- Banner card uses `border-error/30` on `bg-surface` (never a coloured card surface); title `text-lg font-semibold` + `CircleAlert size-5 text-error`.
- Missing-field tag: `rounded-sm bg-error/10 px-2 py-0.5 text-xs font-medium tracking-wide text-error uppercase`.
- Ring: SVG `size-28`, r=42, stroke 8, track `stroke-error/15`, progress `stroke-error` round cap, rotated `-rotate-90`; centred `text-2xl font-semibold`.

### ResumeUpload — `components/profile/ResumeUpload.tsx`

- Dropzone `rounded-xl border border-dashed px-6 py-10 text-center`, idle `border-border-muted`, dragging `border-accent bg-accent-muted`; icon bubble `size-12 rounded-full border border-border shadow-sm` + `CloudUpload text-accent`.
- Selected-file row `rounded-md border border-border bg-surface-secondary px-3 py-2.5` + `FileText text-accent`. Errors use the Error banner pattern.
- States (06): uploading swaps `CloudUpload` for `LoaderCircle animate-spin`, title → "Uploading…", dropzone `cursor-wait opacity-70` + `aria-busy`; button label "Replace Resume" once a resume exists; file row meta `text-xs text-text-muted` ("3 KB · Uploaded" / "Resume on file").
- In-app primary button: `rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark` (+ icon `size-4 gap-2`). Secondary: `rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary`.

### Work experience — `WorkExperienceSection.tsx` / `WorkExperienceItem.tsx`

- Role card `rounded-xl border border-border bg-surface-secondary p-5` (nested inside the 16px card — 2 radius levels max). "Add role" text button `text-sm font-medium text-accent hover:text-accent-dark` + `Plus size-4`. Remove `Trash2 size-4 text-text-muted hover:text-error`. Empty state dashed box `text-sm text-text-muted`.

### Save feedback (inline) — `components/profile/ProfileForm.tsx`

- Pending submit: button `disabled:opacity-60` + `LoaderCircle size-4 animate-spin`, label "Saving…".
- Success: `role="status"` `mt-4 flex items-center gap-2 rounded-md border border-success/30 bg-success-lightest px-3 py-2.5 text-sm text-success-foreground` + lucide `CircleCheck size-4`. Error uses the Error banner pattern. Both clear on the next edit.

### Page load error card — `app/(app)/profile/page.tsx`

- Card classes + `flex items-start gap-3`, `role="alert"`, `CircleAlert size-5 text-error`, title `text-base font-semibold`, body `text-sm text-text-secondary`. Used instead of an empty form when a read fails.

### ProfileEditor + extraction — `components/profile/ProfileEditor.tsx`

- Client wrapper owning `ProfileFormData` state; renders `ResumeUpload` → extraction notice → `ProfileForm` (keyed by `formVersion`). The banner stays a Server Component above it.
- Extract button (in the resume file row, which is `flex flex-wrap gap-x-3 gap-y-2`): `inline-flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-muted px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent-light disabled:opacity-60` + lucide `Sparkles size-4`; pending → `LoaderCircle animate-spin` + "Extracting…". Errors reuse the Error banner in the Resume card.
- Notice: `role="status"` `rounded-2xl border border-accent/30 bg-surface p-4 shadow-sm`, `Sparkles text-accent` + text-sm copy; Undo = small secondary button (`px-3 py-1.5` + `Undo2 size-4`); dismiss = `X` icon button `text-text-muted`.

### Generate resume + preview panel — `components/profile/ResumeUpload.tsx`

File: components/profile/ResumeUpload.tsx
Last updated: 2026-12-04 (Feature 08)

| Property         | Class |
| ---------------- | ----- |
| Background       | panel `bg-accent-muted` (inside the Resume card, separated by `border-t border-border pt-6`) |
| Border           | panel `border border-accent/30` |
| Border radius    | panel `rounded-xl` (nested in the `rounded-2xl` card — 2 levels max) |
| Text — primary   | title `text-sm font-semibold text-text-primary` |
| Text — secondary | body `text-sm text-text-secondary`; disabled-reason hint `text-xs text-text-muted` |
| Spacing          | panel `p-4 mt-4`; icon row `gap-3`; links `gap-x-4 gap-y-2`; actions `mt-4 gap-2` |
| Hover state      | text links `text-accent hover:text-accent-dark`; buttons as In-app primary / secondary |
| Shadow           | none on the panel (buttons keep `shadow-sm`) |
| Accent usage     | `FileCheck size-5 text-accent` status icon; link icons `ExternalLink` / `Download size-4` |

**Pattern notes:**

- Generate = In-app primary button + `disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-accent`; pending swaps `FileText` for `LoaderCircle animate-spin` + "Generating…".
- A disabled action explains itself: the reason sits under the prompt text as `text-xs text-text-muted` with an `id`, linked by `aria-describedby` on the button. Reuse for any gated action.
- "Result waiting for a decision" panel (`role="status"`): accent-tinted box → title + body → text links (view/download) → actions right-aligned on `sm+` (`sm:flex-row sm:justify-end`), stacked `flex-col-reverse` on mobile so the primary action is on top. Small buttons `px-3 py-1.5`: Discard = secondary + `X size-4`; keep = primary, label states the consequence ("Replace my resume" when one exists).
- Errors reuse the Error banner in the Resume card.
