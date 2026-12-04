import { z } from "zod";

// GPT-4o output for resume generation (Feature 08): only the rewritten text.
// Facts (names, dates, companies, education, skills) never come from GPT.
// Structure is strict — a malformed response fails the request — but text is
// trimmed; buildResumeContent() applies the final length caps.

const sentence = z.string().trim().min(1).max(600);

export const generatedResumeSchema = z.object({
  summary: z
    .string()
    .trim()
    .max(1200)
    .nullable()
    .transform((value) => value || null),
  roles: z
    .array(
      z.object({
        index: z.int().min(0).max(9),
        bullets: z.array(sentence).max(6),
      }),
    )
    .max(10),
});

export type GeneratedResumeText = z.infer<typeof generatedResumeSchema>;
