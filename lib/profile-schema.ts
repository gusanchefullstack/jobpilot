import { z } from "zod";

import { MAX_WORK_EXPERIENCE } from "@/lib/profile-options";

// Server-side validation for saveProfile(). The client form already prevents most
// bad input, but a Server Action is a public endpoint — never trust its payload.
// Output must stay assignable to ProfileFormData minus `email` (taken from the
// session); actions/profile.ts fails to compile if the two drift apart.

const MAX_TAGS = 50;
const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// Trim, cap length, and store empty strings as null
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => (value ? value : null));

// Trim, drop blanks, dedupe case-insensitively, cap the count
const stringList = (maxLength: number) =>
  z
    .array(z.string().trim().max(maxLength))
    .max(MAX_TAGS)
    .transform((items) => {
      const seen = new Set<string>();
      return items.filter((item) => {
        const normalized = item.toLowerCase();
        if (!item || seen.has(normalized)) return false;
        seen.add(normalized);
        return true;
      });
    });

const workExperienceSchema = z
  .object({
    company: z.string().trim().max(120),
    title: z.string().trim().max(120),
    startDate: z.union([z.string().regex(YEAR_MONTH), z.literal("")]),
    endDate: z.string().regex(YEAR_MONTH).nullable(),
    isCurrent: z.boolean(),
    responsibilities: z.string().trim().max(2000),
  })
  // A current role never has an end date
  .transform((role) => (role.isCurrent ? { ...role, endDate: null } : role));

const educationSchema = z
  .object({
    degree: z.string().trim().max(60),
    fieldOfStudy: z.string().trim().max(120),
    institution: z.string().trim().max(160),
    graduationYear: z.int().min(1950).max(2100).nullable(),
  })
  .nullable()
  // A completely blank education block is stored as null
  .transform((education) =>
    education &&
    !education.degree &&
    !education.fieldOfStudy &&
    !education.institution &&
    education.graduationYear === null
      ? null
      : education,
  );

export const profileFormSchema = z.object({
  full_name: optionalText(120),
  phone: optionalText(40),
  location: optionalText(120),
  current_title: optionalText(120),
  experience_level: z.enum(["junior", "mid", "senior", "lead"]).nullable(),
  years_experience: z.int().min(0).max(80).nullable(),
  skills: stringList(60),
  industries: stringList(60),
  work_experience: z
    .array(workExperienceSchema)
    .max(MAX_WORK_EXPERIENCE)
    // Drop roles the user added but never filled in
    .transform((roles) => roles.filter((role) => role.company || role.title)),
  education: educationSchema,
  job_titles_seeking: stringList(120),
  remote_preference: z.enum(["remote", "onsite", "hybrid", "any"]).nullable(),
  preferred_locations: stringList(120),
  salary_expectation: optionalText(60),
  cover_letter_tone: z.enum(["formal", "casual", "enthusiastic"]).nullable(),
  linkedin_url: optionalText(300),
  portfolio_url: optionalText(300),
  work_authorization: z.enum(["citizen", "permanent_resident", "visa_required"]).nullable(),
});
