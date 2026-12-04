import type { ExtractedProfile } from "@/lib/extracted-profile-schema";
import type { ProfileFormData } from "@/types";

export type MergeResult = {
  data: ProfileFormData;
  filledCount: number;
};

const MAX_TAGS = 50;

// Union two tag lists, keeping existing order first, deduped case-insensitively
function unionTags(current: string[], extracted: string[]): string[] {
  const seen = new Set(current.map((tag) => tag.toLowerCase()));
  const added = extracted.filter((tag) => !seen.has(tag.toLowerCase()));
  return [...current, ...added].slice(0, MAX_TAGS);
}

// Resume wins where it found something; empty extraction keeps the user's value.
// Skills/industries are merged; work experience and education are replaced as a whole.
// Email is never touched (it comes from the session).
export function mergeExtractedProfile(
  current: ProfileFormData,
  extracted: ExtractedProfile,
): MergeResult {
  const next: ProfileFormData = { ...current };
  let filledCount = 0;

  const scalarKeys = [
    "full_name",
    "phone",
    "location",
    "current_title",
    "experience_level",
    "years_experience",
    "salary_expectation",
    "cover_letter_tone",
    "linkedin_url",
    "portfolio_url",
    "work_authorization",
    "remote_preference",
  ] as const satisfies readonly (keyof ExtractedProfile & keyof ProfileFormData)[];

  for (const key of scalarKeys) {
    const value = extracted[key];
    if (value !== null) {
      // Each key's extracted type matches its form type; TS can't correlate them across the union
      Object.assign(next, { [key]: value });
      filledCount += 1;
    }
  }

  for (const key of ["skills", "industries"] as const) {
    if (extracted[key].length > 0) {
      next[key] = unionTags(current[key], extracted[key]);
      filledCount += 1;
    }
  }

  for (const key of ["job_titles_seeking", "preferred_locations"] as const) {
    if (extracted[key].length > 0) {
      next[key] = extracted[key];
      filledCount += 1;
    }
  }

  if (extracted.work_experience.length > 0) {
    next.work_experience = extracted.work_experience;
    filledCount += 1;
  }

  if (extracted.education !== null) {
    next.education = extracted.education;
    filledCount += 1;
  }

  return { data: next, filledCount };
}
