import type {
  CoverLetterTone,
  ExperienceLevel,
  RemotePreference,
  WorkAuthorization,
} from "@/types";

export type Option<T extends string> = {
  value: T;
  label: string;
};

export const WORK_AUTHORIZATION_OPTIONS: readonly Option<WorkAuthorization>[] = [
  { value: "citizen", label: "Citizen" },
  { value: "permanent_resident", label: "Permanent Resident" },
  { value: "visa_required", label: "Visa Required" },
];

export const EXPERIENCE_LEVEL_OPTIONS: readonly Option<ExperienceLevel>[] = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid-level" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
];

export const REMOTE_PREFERENCE_OPTIONS: readonly Option<RemotePreference>[] = [
  { value: "any", label: "Any" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
];

export const COVER_LETTER_TONE_OPTIONS: readonly Option<CoverLetterTone>[] = [
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
  { value: "enthusiastic", label: "Enthusiastic" },
];

// Education.degree is free text in the DB; these are the dropdown choices.
export const DEGREE_OPTIONS: readonly Option<string>[] = [
  { value: "High School", label: "High School" },
  { value: "Associate", label: "Associate" },
  { value: "Bachelor's", label: "Bachelor's" },
  { value: "Master's", label: "Master's" },
  { value: "PhD", label: "PhD" },
];

export const MAX_WORK_EXPERIENCE = 3;

// Narrow a raw <select> value back to the option union — no type assertion needed.
export function parseOption<T extends string>(
  options: readonly Option<T>[],
  raw: string,
): T | null {
  return options.find((option) => option.value === raw)?.value ?? null;
}
