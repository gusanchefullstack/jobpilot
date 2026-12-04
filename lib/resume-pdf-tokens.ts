// Style tokens for the generated resume PDF (Feature 08).
//
// Documented exception to the "no hex values" rule: @react-pdf/renderer draws into a
// PDF and cannot read the CSS variables in app/globals.css, so the few colors it needs
// live here — and only here — as literals that mirror context/ui-tokens.md.
// Keep them in sync with the matching --color-* token named in each comment.

export const RESUME_PDF_COLORS = {
  textPrimary: "#101828", // --color-text-primary
  textSecondary: "#6a7282", // --color-text-secondary
  textDark: "#364153", // --color-text-dark
  accent: "#7c5cfc", // --color-accent
  border: "#e7eaf3", // --color-border
} as const;

// Built-in PDF font: no font files to load. Covers Latin-1 (WinAnsi) characters only.
export const RESUME_PDF_FONT = "Helvetica";

// Points (1/72 inch)
export const RESUME_PDF_SIZES = {
  pagePadding: 40,
  name: 20,
  headline: 11,
  sectionTitle: 10,
  body: 9.5,
  meta: 9,
  sectionGap: 14,
  itemGap: 8,
} as const;
