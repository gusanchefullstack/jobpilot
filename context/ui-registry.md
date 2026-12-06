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
- Links (`components/layout/NavLinks.tsx`, client): `inline-flex items-center gap-2 text-sm font-medium hover:text-accent` + lucide icon `size-4` (`LayoutGrid` / `Search` / `User`); inactive `text-text-dark`, active `text-accent` + `aria-current="page"` (hidden below `md`).
- "Start for free": `rounded-md bg-text-slate px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm hover:bg-overlay-dark`
- Sign out (app variant): `inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary` + lucide `LogOut` (`size-4`)
- Active state = colour change only (ui-rules; the design's underline is not used). A link is active on its path and any sub-path (`/find-jobs/[id]` → Find Jobs). `NavLinks` uses `usePathname`, so Navbar renders it in `<Suspense fallback={<NavLinkList pathname={null} />}>` — the fallback is the same list with nothing active.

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

### Find Jobs page — `app/(app)/find-jobs/page.tsx`

- Column `flex w-full flex-col gap-6` (full width, no max-w like Profile). `SearchControls` is static (in the prerendered shell); `JobsList` reads `requireUser()` + `searchParams` inside `<Suspense>` (skeleton: empty filter-bar card + "Loading your jobs…" card).
- Visually hidden `h1` "Find Jobs" (the design has no visible page title).

### SearchControls — `components/find-jobs/SearchControls.tsx`

File: components/find-jobs/SearchControls.tsx
Last updated: 2026-12-04 (Feature 09)

| Property         | Class |
| ---------------- | ----- |
| Background       | card `bg-surface` |
| Border           | card `border border-border` |
| Border radius    | card `rounded-2xl` |
| Text — primary   | inputs `text-sm text-text-primary` (`inputClassName` + `h-10`) |
| Text — secondary | labels = Field label (`text-xs font-medium tracking-wide text-text-dark uppercase`) |
| Spacing          | card `p-6`; form `flex-col gap-4 md:flex-row md:items-end`; banners `mt-4` |
| Hover state      | button `hover:bg-accent-dark` |
| Shadow           | card `shadow-sm`; button `shadow-sm` |
| Accent usage     | Find Jobs = In-app primary at `h-10` + `Search size-4`; pending `LoaderCircle animate-spin` + "Finding jobs…", inputs disabled |

**Pattern notes:**

- Input with leading icon: wrapper `relative`, icon `pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted`, input `pl-9`.
- Success banner = Save feedback pattern + lucide `Sparkles` (`role="status"` inside an `aria-live="polite"` region). Validation/request errors = Error banner. The error clears on the next title edit.
- Feature 10: a 422 (no saved skills) appends an inline `Link` "Go to your profile" inside the error banner — `font-medium underline underline-offset-2 hover:no-underline` (inherits `text-error`). On success the client calls `router.refresh()` so the server-rendered list shows the new rows.

### JobFilters — `components/find-jobs/JobFilters.tsx`

- Bar card `flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm sm:flex-row sm:items-center`.
- Borderless search input inside the bar: `h-9 w-full rounded-md bg-surface pr-3 pl-9 text-sm placeholder:text-text-muted focus:ring-1 focus:ring-accent focus:outline-none`; leading `Search` icon swaps to `LoaderCircle animate-spin` while the URL transition is pending.
- Divider before the selects: `sm:border-l sm:border-border sm:pl-3`.
- Toolbar select (no empty option, unlike `SelectInput`): `h-9 appearance-none rounded-md border border-border bg-surface py-1.5 pr-9 pl-3 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary` + `ChevronDown` as in SelectInput. `sr-only` labels.
- URL state: values come in as props from the server (no `useSearchParams`). Selects `router.push`, debounced (300ms) text `router.replace`, both `scroll: false` in a transition, always back to page 1.

### Jobs table card — `JobsTable.tsx` / `JobsPagination.tsx` / `JobsEmptyState.tsx`

- Card `overflow-hidden rounded-2xl border border-border bg-surface shadow-sm`; table inside `overflow-x-auto`, `min-w-180 table-fixed` with `colgroup` widths (24/30/18/15/13%) so columns don't jump between pages.
- Header row `bg-surface-secondary`; th `px-6 py-4 text-xs font-medium tracking-wide text-text-secondary uppercase`.
- Rows `relative border-t border-border hover:bg-surface-secondary`; cells `px-6 py-4 text-sm`; company/role/salary `text-text-primary` (company `font-semibold`), date `text-text-secondary`.
- Whole-row link (Feature 12: href = `buildJobDetailsHref(id, query)`, carrying the list state for Back to Jobs): one `Link` on the company name with `after:absolute after:inset-0` (stretched over the `relative` row) + `focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent`; role in an `sr-only` span.
- Company icon tile: `size-9 rounded-md border border-border bg-surface-secondary` + `Building2 size-4 text-text-secondary`.
- `MatchScoreBar`: track `h-1 w-24 rounded-full bg-border`, fill `bg-success` (≥80) / `bg-info` (60–79) / `bg-warning` (<60), `role="meter"`; value `w-10 text-sm font-semibold tabular-nums`. Null score → `text-text-muted` "Not scored". Missing salary → muted "—".
- Pagination footer `border-t border-border bg-surface-secondary px-6 py-4`; "Showing **x** to **y** of **n** results" (`text-text-secondary`, numbers `font-semibold text-text-primary`). Page buttons `h-9 min-w-9 rounded-md border px-3 text-sm font-medium shadow-sm`: idle `border-border bg-surface hover:bg-surface-secondary`, current `border-accent/30 bg-accent-muted text-accent` + `aria-current="page"`, disabled = `span aria-disabled` `text-text-muted cursor-not-allowed`. Gaps "…" `text-text-muted`. Nav hidden when there's one page.
- Empty state (ui-rules → Empty States): `px-6 py-16 text-center`, icon bubble `size-12 rounded-full border border-border bg-surface shadow-sm` + icon `size-5 text-text-muted` (`Briefcase` no jobs / `SearchX` no matches), copy `mt-4 text-sm text-text-muted`, optional secondary "Clear filters" link `mt-4`.
- Adzuna credit under the card: `text-right text-xs text-text-muted`, "Adzuna" link `font-medium text-text-secondary hover:text-accent` (new tab).

### Job details page — `app/(app)/find-jobs/[id]/page.tsx` + `components/job-details/`

File: components/job-details/ (JobDetails, JobHeader, JobInfoCards, MatchReasoning, SkillsComparison, JobDescription, CompanyResearch, ApplyButton, styles.ts)
Last updated: 2026-12-04 (Feature 12)

| Property         | Class |
| ---------------- | ----- |
| Background       | cards `bg-surface` (`detailCardClassName` in `styles.ts`) |
| Border           | cards `border border-border`; Company Research header divider `border-b border-border` |
| Border radius    | cards `rounded-2xl`; icon tiles `rounded-lg` (header logo tile `rounded-xl`); pills/skill badges `rounded-full` |
| Text — primary   | page title `text-2xl font-semibold tracking-tight text-text-primary` (`h1`); card titles `text-lg font-semibold text-text-primary`; long-form body `text-base leading-7 text-text-primary` |
| Text — secondary | eyebrow titles `text-xs font-semibold tracking-wide text-text-secondary uppercase` (`eyebrowTitleClassName`); company `text-base text-text-secondary`; empty/fallback copy `text-sm text-text-muted` |
| Spacing          | column `mx-auto max-w-200 flex-col gap-6`; cards `p-6`; info cards `p-4 gap-3`; card body `mt-4`; skill groups `gap-4`, badges `gap-2` |
| Hover state      | Back link `text-text-secondary hover:text-accent`; buttons as In-app primary / secondary |
| Shadow           | cards `shadow-sm` |
| Accent usage     | Research Company = In-app primary + `Search size-4`; Apply Now = full-width `h-12 rounded-lg bg-accent text-base` primary |

**Pattern notes:**

- **Tinted icon tile** (`iconTileClassName`: `size-8 rounded-lg`, info cards `size-10`) — one soft background + matching icon colour per meaning: salary `bg-success-lightest text-success`, location `bg-info-lightest text-info-dark`, job type / research `bg-accent-muted text-accent`, date / description `bg-surface-secondary text-text-secondary`, match reasoning `bg-success-lightest text-success`. Icons `size-4` (`size-5` on info cards).
- **Match score pill** (`JobHeader`): `rounded-full px-2 py-0.5 text-xs font-medium` coloured by `scoreTone()` — strong `bg-success-lightest text-success-foreground`, good `bg-info-lightest text-info-foreground`, weak `bg-warning/10 text-warning`; unscored `bg-surface-tertiary text-text-secondary` "Not scored". Separated from the company by a `size-1 rounded-full bg-text-muted` dot.
- **Info cards** are a `dl` (`grid sm:grid-cols-2 lg:grid-cols-4 gap-4`): value `text-sm font-semibold text-text-primary truncate` with `title` for the full text, label below `text-xs font-medium tracking-wide text-text-secondary uppercase` (DOM order dt→dd, `flex-col-reverse`). Missing value = muted "—".
- **Skill badges**: `inline-flex gap-1.5 rounded-full px-3 py-1 text-sm font-medium` + icon `size-3.5` — matched `bg-success-lightest text-success-foreground` + `Check`; gaps `bg-accent-muted text-accent` + `X` (follows the design, not the "red tags" in project-overview). Group label `text-sm text-text-secondary`; empty group → muted "None". The card is hidden for unscored jobs.
- **Company Research card**: header row `p-6 border-b` (title + optional `text-xs text-text-muted` "Researched {time}" + action), body is either the ui-rules empty state (`px-6 py-16 text-center`, icon bubble `size-12 rounded-full border bg-surface shadow-sm`, title `text-base font-medium`, copy `text-sm text-text-muted max-w-sm`) or the dossier view (see below). Errors = Error banner at the top of the body; pending swaps the button icon for `LoaderCircle animate-spin` + "Researching…".
- External links (View Job Post, Apply Now) open in a new tab with an `sr-only` "(opens in a new tab)".
- `not-found.tsx` reuses the empty-state block inside a single card (`SearchX`) with a secondary "Back to Jobs" button.

### Company dossier view — `components/job-details/CompanyResearch.tsx`

File: components/job-details/CompanyResearch.tsx
Last updated: 2026-12-04 (Feature 13)

| Property         | Class |
| ---------------- | ----- |
| Background       | body inherits the card's `bg-surface`; "Your edge" panel `bg-accent-muted` |
| Border           | "Your edge" `border border-accent/30`; sources footer `border-t border-border pt-4` |
| Border radius    | "Your edge" `rounded-xl` (nested in the `rounded-2xl` card — 2 levels max); tech tags `rounded-full` |
| Text — primary   | paragraphs `text-base leading-7 text-text-primary`; bullets `text-sm leading-6 text-text-primary` |
| Text — secondary | section titles = `eyebrowTitleClassName`; sources `text-xs text-text-muted`, links `font-medium text-text-secondary` |
| Spacing          | body `p-6 flex-col gap-6`; title → content `mt-2`; bullets `space-y-1.5 pl-5`; tags `gap-2`; panel `p-4` |
| Hover state      | source links `hover:text-accent`; "Research again" = In-app secondary, "Research Company" = In-app primary |
| Shadow           | none inside the card |
| Accent usage     | "Your edge" title `text-xs font-semibold tracking-wide text-accent uppercase` + `Sparkles size-4` |

**Pattern notes:**

- Bulleted lists: `list-disc marker:text-text-muted` — reuse for any AI-generated list content.
- Neutral tag (tech stack): `rounded-full border border-border bg-surface-secondary px-3 py-1 text-sm font-medium text-text-dark` — distinct from the coloured skill badges, which carry meaning (have / gap).
- Highlighted block = accent-tinted inner panel (same recipe as the Generate-resume panel), used once per card for the most important content.
- Empty lists hide their section; the two paragraphs (overview, why this role) are always present.
- Re-run state: the existing content stays; a `role="status"` line (`text-sm text-text-muted` + spinner) sits above it. Action button switches primary → secondary once content exists.
- Sources footer: links show `host/path` with `ExternalLink size-3`; no sources → one muted sentence saying what the content is based on.

### Dashboard page — `app/(app)/dashboard/page.tsx` + `components/dashboard/`

File: `components/dashboard/` (StatsBar, RecentActivity, ChartCard, DashboardCharts, AnalyticsCharts, ProfileBanner, styles.ts)
Last updated: 2026-12-05

| Property         | Class |
| ---------------- | ----- |
| Background       | cards `bg-surface` (`dashboardCardClassName`); page `bg-background` from the app shell |
| Border           | `border border-border`; banner `border-error/30` |
| Border radius    | cards `rounded-2xl`; skeleton bars `rounded-sm`; dots `rounded-full` |
| Text — primary   | card titles `text-base font-semibold text-text-primary` (`dashboardCardTitleClassName`); stat value `text-3xl font-semibold text-text-primary`; activity title `text-sm font-medium text-text-primary` |
| Text — secondary | stat label `text-sm font-medium text-text-secondary`; stat captions / timestamps `text-xs text-text-muted` |
| Spacing          | page `flex-col gap-6`, grids `gap-6`; cards `p-6`; label → value `mt-2`, value → footer `mt-3`; title → chart `mt-6`; activity items `pb-6`, dot → text `gap-4` |
| Hover state      | chart tooltip cursor `var(--color-surface-secondary)` (bars) / `var(--color-border)` line (area); empty-state link `hover:underline` |
| Shadow           | `shadow-sm` on every card |
| Accent usage     | banner CTA = In-app primary + `ArrowRight size-4`; stats error icon `CircleAlert size-5 text-error` |

**Pattern notes:**

- Layout: stats `grid sm:grid-cols-2 xl:grid-cols-4`; row 2 `lg:grid-cols-2` (Recent Activity · Company Research Activity); row 3 `lg:grid-cols-5` with `lg:col-span-3` (Jobs Found Over Time) + `lg:col-span-2` (Match Score Distribution).
- Stat card is a `dl` cell: `dt` label, `dd` value, `dd` caption (`min-h-5 text-xs text-text-muted`). Captions (Feature 15, no trend badges): "All time", "Across scored jobs" / "No scored jobs yet", "Total researched", "Last 7 days". Avg. Match Rate shows "—" when nothing is scored.
- Stats loading (`StatsBarSkeleton`): same grid + card shell, `aria-hidden`, pulsing bars `animate-pulse rounded-sm bg-border` sized like label (`h-5 w-28`), value (`mt-2 h-9 w-16`), caption (`mt-3 h-5 w-20`). Stats error: one card `p-6 flex items-center gap-2 text-sm text-text-secondary`, `role="status"`, `CircleAlert` + "Couldn't load your stats. Refresh the page to try again."

- Recent Activity card: title row `border-b border-border px-6 py-5`, list `p-6`. Dot = 16px ring `size-4 rounded-full border-2 border-surface` with an 8px `size-2` dot. Jobs found: `bg-success-light` / `bg-success-alt`. Company researched: `bg-info-light` / `bg-info`. Connector `w-px bg-border` between items. Empty: muted sentence + "Find jobs" accent link. Researched entries (Feature 16) render the title as a `Link` to `/find-jobs/[id]` with the same `text-sm font-medium text-text-primary` plus `underline-offset-2 hover:underline` (no colour change); jobs-found titles stay a `p`. Loading (`RecentActivitySkeleton`): same card + title row, 5 `aria-hidden` rows with a `size-4 rounded-full` dot and `h-5 w-48` / `mt-0.5 h-4 w-16` bars, all `animate-pulse bg-border`. Error: `p-6 flex items-center gap-2 text-sm text-text-secondary` + `CircleAlert size-5 text-error`, `role="status"`, under the title row.
- ChartCard: title + a fixed-height chart area (`h-72` default, `h-80` beside Recent Activity) so client charts never shift the layout. `status` (Feature 17) picks the body: `ready` → chart; `loading` → `h-full animate-pulse rounded-lg bg-border/60` block (Suspense fallback, `ChartCardSkeleton`); notices are centred `flex-col gap-2` with a `size-6` icon + `text-sm text-text-muted` line — `empty` `BarChart3 text-text-muted` "No data yet", `not_connected` `PlugZap text-text-muted` "Analytics isn't connected yet", `error` `CircleAlert text-error` "Couldn't load this chart" (`role="status"`).
- Chart data (Feature 17): research = 7 bars labelled by UTC weekday ending today; jobs found = 30 daily points labelled "Nov 6" (recharts thins ticks); scores = six buckets `<50` … `90-100`.
- Chart styling: colours are token vars (`var(--color-info)` research bars, `var(--color-success)` score bars, `var(--color-accent)` area with 20%→0 gradient, 3px stroke). Grid is horizontal only, `var(--color-border)` dashed `4 4`. Axes have no lines, ticks `12px var(--color-chart-axis)`. Bars `radius [4,4,0,0]`, `maxBarSize 40`. Tooltip uses a surface background, a border-colour 1px border, 8px radius and 12px text.
- Profile banner (dashboard variant): `rounded-2xl border border-error/30 bg-surface p-6 shadow-sm`, `CircleAlert size-5 text-error` + "Your profile is X% complete", `text-sm text-text-secondary` sentence, CTA on the right. Lighter than the Profile page's `CompletionIndicator` (no missing-field chips or ring).
