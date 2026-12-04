import type { GeneratedResumeText } from "@/lib/generated-resume-schema";
import type { ProfileFormData } from "@/types";

// Pure helpers for "Generate Resume from Profile" (Feature 08). Shared by the client
// (button gating) and the server route — no server imports here.

// ── Minimum data ─────────────────────────────────────────────────────────────

export const RESUME_MINIMUM_MESSAGE =
  "Add your full name and phone number, then save your profile to generate a resume.";

// Name + phone; email always comes from the session. Run against SAVED data.
export function canGenerateResume(data: Pick<ProfileFormData, "full_name" | "phone">): boolean {
  return Boolean(data.full_name?.trim()) && Boolean(data.phone?.trim());
}

// ── GPT input ────────────────────────────────────────────────────────────────

// summaryContext feeds the summary ONLY; each role's bullets may use only that
// role's own description (kept apart so GPT can't move skills into a role).
export type ResumeRewriteInput = {
  summaryContext: {
    headline: string | null;
    experienceLevel: string | null;
    yearsExperience: number | null;
    skills: string[];
  };
  // Only roles that have a description to rewrite; index = position in work_experience
  roles: {
    index: number;
    title: string;
    company: string;
    isCurrent: boolean;
    description: string;
  }[];
};

export function buildRewriteInput(profile: ProfileFormData): ResumeRewriteInput {
  return {
    summaryContext: {
      headline: profile.current_title?.trim() || null,
      experienceLevel: profile.experience_level,
      yearsExperience: profile.years_experience,
      skills: profile.skills.slice(0, 30),
    },
    roles: profile.work_experience
      .map((role, index) => ({
        index,
        title: role.title.trim(),
        company: role.company.trim(),
        isCurrent: role.isCurrent,
        description: role.responsibilities.trim(),
      }))
      .filter((role) => role.description.length > 0),
  };
}

// GPT is only called when there is real material — otherwise it would have to pad.
// A summary needs either experience descriptions or a headline backed by skills.
export function hasRewriteMaterial(input: ResumeRewriteInput): boolean {
  const { headline, skills } = input.summaryContext;
  return input.roles.length > 0 || (headline !== null && skills.length > 0);
}

// ── Caps (keep the document on one page) ─────────────────────────────────────

export type ResumeCaps = {
  maxBulletsPerRole: number;
  maxBulletChars: number;
  maxSummaryChars: number;
  maxSkills: number;
};

export const DEFAULT_RESUME_CAPS: ResumeCaps = {
  maxBulletsPerRole: 4,
  maxBulletChars: 180,
  maxSummaryChars: 480,
  maxSkills: 24,
};

// Second render if the first one ran past a page — no extra GPT call
export const TIGHT_RESUME_CAPS: ResumeCaps = {
  maxBulletsPerRole: 2,
  maxBulletChars: 130,
  maxSummaryChars: 280,
  maxSkills: 14,
};

// ── Render model ─────────────────────────────────────────────────────────────

export type ResumeContent = {
  fullName: string;
  headline: string | null;
  contact: string[]; // email · phone · location
  links: string[]; // LinkedIn / portfolio
  summary: string | null;
  experience: { title: string; company: string; dates: string; bullets: string[] }[];
  education: { degree: string; institution: string; year: string | null } | null;
  skills: string[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2022-03" → "Mar 2022"; anything else is shown as stored
function formatYearMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${month} ${match[1]}` : value;
}

function formatDates(startDate: string, endDate: string | null, isCurrent: boolean): string {
  const start = startDate ? formatYearMonth(startDate) : "";
  const end = isCurrent ? "Present" : endDate ? formatYearMonth(endDate) : "";
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

// Cut at a word boundary and mark the cut
export function clip(value: string, max: number): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

function formatDegree(education: NonNullable<ProfileFormData["education"]>): string {
  const degree = education.degree.trim();
  const field = education.fieldOfStudy.trim();
  if (degree && field) return `${degree} in ${field}`;
  return degree || field;
}

// Factual fields come straight from the saved profile; GPT text only fills the
// summary and bullets. A role GPT skipped keeps its own description as one bullet.
export function buildResumeContent(
  profile: ProfileFormData,
  email: string,
  rewritten: GeneratedResumeText | null,
  caps: ResumeCaps,
): ResumeContent {
  const bulletsByIndex = new Map(rewritten?.roles.map((role) => [role.index, role.bullets]));

  const experience = profile.work_experience
    .map((role, index) => {
      const description = role.responsibilities.trim();
      const bullets = bulletsByIndex.get(index) ?? (description ? [description] : []);
      return {
        title: role.title.trim(),
        company: role.company.trim(),
        dates: formatDates(role.startDate, role.endDate, role.isCurrent),
        bullets: bullets
          .map((bullet) => bullet.trim())
          .filter(Boolean)
          .slice(0, caps.maxBulletsPerRole)
          .map((bullet) => clip(bullet, caps.maxBulletChars)),
      };
    })
    .filter((role) => role.title || role.company);

  const education = profile.education;
  const hasEducation = education && (education.institution.trim() || formatDegree(education));

  return {
    fullName: profile.full_name?.trim() ?? "",
    headline: profile.current_title?.trim() || null,
    contact: [email, profile.phone?.trim(), profile.location?.trim()].filter(
      (item): item is string => Boolean(item),
    ),
    links: [profile.linkedin_url?.trim(), profile.portfolio_url?.trim()].filter(
      (item): item is string => Boolean(item),
    ),
    summary: rewritten?.summary ? clip(rewritten.summary, caps.maxSummaryChars) : null,
    experience,
    education: hasEducation
      ? {
          degree: formatDegree(education),
          institution: education.institution.trim(),
          year: education.graduationYear ? String(education.graduationYear) : null,
        }
      : null,
    skills: profile.skills.slice(0, caps.maxSkills),
  };
}
