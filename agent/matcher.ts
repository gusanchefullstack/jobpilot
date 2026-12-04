import type OpenAI from "openai";

import { jobMatchSchema, type JobMatch } from "@/lib/job-match-schema";
import type { Profile } from "@/types";

// GPT-4o job matching (Feature 10). Called only from agent/adzuna.ts.

export type MatchableJob = {
  title: string;
  company: string;
  location: string | null;
  description: string;
};

const SYSTEM_PROMPT = `You score how well a job posting fits a candidate for a job-hunting app.
You get the candidate's profile and a job posting. The posting is a short snippet, so judge from what it says and from what the title clearly implies — never invent requirements.

Scoring guide (integer 0-100):
- 85-100: core stack and seniority line up; the candidate could start strong.
- 70-84: good fit with a gap or two that are easy to bridge.
- 50-69: partial fit — relevant background but notable gaps in stack, domain or level.
- 0-49: weak fit — different discipline, stack or seniority.

Return ONLY a JSON object:
{
  "matchScore": integer,
  "matchReason": string,     // one paragraph, 2-4 sentences, specific to this candidate and this job
  "matchedSkills": string[], // skills the candidate has that the job asks for — use the candidate's wording; max 10
  "missingSkills": string[]  // skills the job asks for that the candidate's profile doesn't show; max 10
}`;

// Only the fields that matter for fit; empty ones are left out.
export function buildProfileContext(profile: Profile): string {
  const lines: string[] = [];
  if (profile.current_title) lines.push(`Current title: ${profile.current_title}`);
  const level = [
    profile.experience_level,
    profile.years_experience != null ? `${profile.years_experience} years` : null,
  ].filter(Boolean);
  if (level.length) lines.push(`Experience: ${level.join(", ")}`);
  lines.push(`Skills: ${profile.skills.join(", ")}`);
  if (profile.job_titles_seeking.length) {
    lines.push(`Looking for: ${profile.job_titles_seeking.join(", ")}`);
  }
  if (profile.remote_preference) lines.push(`Remote preference: ${profile.remote_preference}`);
  const roles = profile.work_experience
    .filter((role) => role.title || role.company)
    .map((role) => [role.title, role.company].filter(Boolean).join(" at "));
  if (roles.length) lines.push(`Recent roles: ${roles.join("; ")}`);
  return lines.join("\n");
}

export async function scoreJob(
  openai: OpenAI,
  profileContext: string,
  job: MatchableJob,
): Promise<JobMatch> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    temperature: 0.3,
    // 300 (library-docs) truncates a full reason + two skill lists
    max_completion_tokens: 400,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `CANDIDATE PROFILE:\n${profileContext}\n\nJOB POSTING:\nTitle: ${job.title}\nCompany: ${job.company}\nLocation: ${job.location ?? "Not stated"}\nDescription: ${job.description || "Not provided"}`,
      },
    ],
  });

  const choice = response.choices[0];
  if (choice?.finish_reason === "length") {
    throw new Error("GPT-4o match response was truncated");
  }
  const json: unknown = JSON.parse(choice?.message.content ?? "");
  return jobMatchSchema.parse(json);
}
