import type { ProfileFormData } from "@/types";

export type ProfileCompletion = {
  percent: number;
  missing: string[];
};

const hasText = (value: string | null): boolean => Boolean(value?.trim());

// Required fields and how to tell they're filled. Optional fields from the design
// (industries, salary, preferred locations, LinkedIn, portfolio, work authorization,
// cover letter tone) don't count toward completion.
const REQUIRED_FIELDS: { label: string; isFilled: (profile: ProfileFormData) => boolean }[] = [
  { label: "Full name", isFilled: (p) => hasText(p.full_name) },
  { label: "Email", isFilled: (p) => hasText(p.email) },
  { label: "Phone", isFilled: (p) => hasText(p.phone) },
  { label: "Location", isFilled: (p) => hasText(p.location) },
  { label: "Job title", isFilled: (p) => hasText(p.current_title) },
  { label: "Experience level", isFilled: (p) => p.experience_level !== null },
  { label: "Years of experience", isFilled: (p) => p.years_experience !== null },
  { label: "Skills", isFilled: (p) => p.skills.length > 0 },
  {
    label: "Work experience",
    isFilled: (p) => p.work_experience.some((role) => hasText(role.company) && hasText(role.title)),
  },
  {
    label: "Education",
    isFilled: (p) =>
      p.education !== null &&
      hasText(p.education.degree) &&
      hasText(p.education.fieldOfStudy) &&
      hasText(p.education.institution),
  },
  { label: "Job titles seeking", isFilled: (p) => p.job_titles_seeking.length > 0 },
  { label: "Remote preference", isFilled: (p) => p.remote_preference !== null },
];

// Computed, never stored — only profiles.is_complete is persisted (Feature 06).
export function getProfileCompletion(profile: ProfileFormData): ProfileCompletion {
  const missing = REQUIRED_FIELDS.filter((field) => !field.isFilled(profile)).map(
    (field) => field.label,
  );
  const filled = REQUIRED_FIELDS.length - missing.length;
  return { percent: Math.round((filled / REQUIRED_FIELDS.length) * 100), missing };
}
