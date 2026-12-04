import { z } from "zod";

import { DEGREE_OPTIONS, MAX_WORK_EXPERIENCE } from "@/lib/profile-options";

// Lenient parser for GPT-4o resume extraction (Feature 07). Unlike profileFormSchema,
// it never rejects the whole response: every field repairs itself or falls back to
// "not found" (null / [] / ""). Output always fits the form; Save still runs the
// strict profileFormSchema before anything reaches the DB.

const MAX_TAGS = 50;
const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const YEAR_ONLY = /^\d{4}$/;

// Trimmed, length-capped text; anything else → null ("not found")
const text = (max: number) =>
  z
    .string()
    .transform((value) => value.trim().slice(0, max) || null)
    .nullable()
    .catch(null);

// Same as text() but for the non-nullable strings inside roles/education
const plainText = (max: number) =>
  z
    .string()
    .transform((value) => value.trim().slice(0, max))
    .catch("");

const enumOrNull = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .preprocess(
      (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
      z.enum(values),
    )
    .nullable()
    .catch(null);

// Whole number in range; accepts numeric strings, rounds decimals
const wholeNumber = (min: number, max: number) =>
  z
    .preprocess((value) => {
      if (typeof value === "string" && value.trim()) return Math.round(Number(value));
      if (typeof value === "number") return Math.round(value);
      return value;
    }, z.int().min(min).max(max))
    .nullable()
    .catch(null);

// Array (or comma-separated string) of strings → trimmed, deduped, capped
const stringList = (maxLength: number) =>
  z
    .preprocess(
      (value) => (typeof value === "string" ? value.split(",") : value),
      z.array(z.unknown()),
    )
    .catch([])
    .transform((items) => {
      const seen = new Set<string>();
      const result: string[] = [];
      for (const item of items) {
        if (typeof item !== "string") continue;
        const tag = item.trim().slice(0, maxLength);
        const normalized = tag.toLowerCase();
        if (!tag || seen.has(normalized)) continue;
        seen.add(normalized);
        result.push(tag);
      }
      return result.slice(0, MAX_TAGS);
    });

// "2022-01" stays; "2022" → "2022-01"; anything else → ""
const yearMonth = z
  .string()
  .transform((value) => {
    const trimmed = value.trim();
    if (YEAR_MONTH.test(trimmed)) return trimmed;
    if (YEAR_ONLY.test(trimmed)) return `${trimmed}-01`;
    return "";
  })
  .catch("");

const roleSchema = z
  .object({
    company: plainText(120),
    title: plainText(120),
    startDate: yearMonth,
    endDate: yearMonth.nullable().catch(null),
    isCurrent: z.boolean().catch(false),
    responsibilities: plainText(2000),
  })
  .transform((role) => ({
    ...role,
    // Current roles never have an end date; an unreadable end date is "unknown"
    endDate: role.isCurrent || !role.endDate ? null : role.endDate,
  }))
  .nullable()
  .catch(null);

const educationSchema = z
  .object({
    degree: z
      .string()
      .transform(
        (value) =>
          DEGREE_OPTIONS.find((option) => option.value.toLowerCase() === value.trim().toLowerCase())
            ?.value ?? "",
      )
      .catch(""),
    fieldOfStudy: plainText(120),
    institution: plainText(160),
    graduationYear: wholeNumber(1950, 2100),
  })
  .transform((education) =>
    !education.degree && !education.fieldOfStudy && !education.institution
      ? null
      : education,
  )
  .nullable()
  .catch(null);

export const extractedProfileSchema = z.object({
  full_name: text(120),
  phone: text(40),
  location: text(120),
  current_title: text(120),
  experience_level: enumOrNull(["junior", "mid", "senior", "lead"]),
  years_experience: wholeNumber(0, 80),
  skills: stringList(60),
  industries: stringList(60),
  work_experience: z
    .array(roleSchema)
    .catch([])
    .transform((roles) =>
      roles
        .filter(
          (role): role is NonNullable<typeof role> =>
            role !== null && Boolean(role.company || role.title),
        )
        .slice(0, MAX_WORK_EXPERIENCE),
    ),
  education: educationSchema,
  job_titles_seeking: stringList(120),
  remote_preference: enumOrNull(["remote", "onsite", "hybrid", "any"]),
  preferred_locations: stringList(120),
  salary_expectation: text(60),
  cover_letter_tone: enumOrNull(["formal", "casual", "enthusiastic"]),
  linkedin_url: text(300),
  portfolio_url: text(300),
  work_authorization: enumOrNull(["citizen", "permanent_resident", "visa_required"]),
});

export type ExtractedProfile = z.output<typeof extractedProfileSchema>;
