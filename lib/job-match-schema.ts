import { z } from "zod";

// Validates GPT-4o's job-match JSON (agent/matcher.ts). Score and reason are
// required — without them the job is saved unscored. Skill lists are repaired.

const MAX_SKILLS = 10;
const MAX_SKILL_LENGTH = 60;
const MAX_REASON_LENGTH = 1200;

const skillList = z
  .array(z.unknown())
  .catch([])
  .transform((items) => {
    const seen = new Set<string>();
    const skills: string[] = [];
    for (const item of items) {
      if (typeof item !== "string") continue;
      const skill = item.trim().slice(0, MAX_SKILL_LENGTH);
      const key = skill.toLowerCase();
      if (!skill || seen.has(key)) continue;
      seen.add(key);
      skills.push(skill);
    }
    return skills.slice(0, MAX_SKILLS);
  });

export const jobMatchSchema = z.object({
  matchScore: z.coerce
    .number()
    .finite()
    .transform((score) => Math.min(100, Math.max(0, Math.round(score)))),
  matchReason: z
    .string()
    .trim()
    .min(1)
    .transform((reason) => reason.slice(0, MAX_REASON_LENGTH)),
  matchedSkills: skillList,
  missingSkills: skillList,
});

export type JobMatch = z.infer<typeof jobMatchSchema>;
