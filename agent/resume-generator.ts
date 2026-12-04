import OpenAI from "openai";

import {
  generatedResumeSchema,
  type GeneratedResumeText,
} from "@/lib/generated-resume-schema";
import type { ResumeRewriteInput } from "@/lib/resume-generation";

// Profile → polished resume text (Feature 08). Called only from app/api/resume/generate.
// GPT rewrites what the user already wrote; it never adds facts.

const GENERATE_ERROR = "We couldn't generate your resume. Please try again.";

// Failure with copy that is safe to show the user, plus the HTTP status to use
export class ResumeGenerationError extends Error {
  constructor(
    public readonly userMessage: string,
    public readonly status: number,
    cause?: unknown,
  ) {
    super(userMessage, { cause });
    this.name = "ResumeGenerationError";
  }
}

const SYSTEM_PROMPT = `You write resume text for a job-hunting app. You receive a candidate's own profile as JSON.
Return ONLY a JSON object:

{
  "summary": string | null,   // 2-3 sentences, under 420 characters, third person without pronouns ("Frontend engineer with…")
  "roles": [                  // one entry per input role, same "index"
    { "index": integer, "bullets": string[] }   // 2-4 bullets, each under 160 characters
  ]
}

Rules:
- Never invent employers, titles, dates, numbers, metrics, technologies, team sizes or achievements.
- A role's bullets may use ONLY facts from that role's own "description". Never move skills, technologies or details from "summaryContext" or from another role into a role's bullets.
- Keep each fact with the details it was stated with. Never merge separate facts into one claim (e.g. don't attach a figure from one year or result to a different one).
- Bullets start with a strong verb: present tense when the role's "isCurrent" is true, past tense otherwise. No ending period.
- Keep every concrete detail the description gives (technologies, scope, results); drop filler.
- If a role's description is too thin for 2 bullets, return 1.
- Summary: built from "summaryContext" and the roles given. Return null if there is not enough to say anything true.
- Plain text only: no markdown, no emoji, no bullet symbols.`;

export async function generateResumeText(input: ResumeRewriteInput): Promise<GeneratedResumeText> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new ResumeGenerationError(
      "Resume generation isn't available right now. Please try again later.",
      503,
      new Error("OPENAI_API_KEY is not set"),
    );
  }

  const openai = new OpenAI({ apiKey });
  let content: string | null;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_completion_tokens: 900,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Candidate profile:\n\n${JSON.stringify(input, null, 2)}` },
      ],
    });
    const choice = response.choices[0];
    if (choice?.finish_reason === "length") {
      throw new Error("GPT-4o response was truncated (max_completion_tokens)");
    }
    content = choice?.message.content ?? null;
  } catch (error) {
    throw new ResumeGenerationError(GENERATE_ERROR, 502, error);
  }

  let json: unknown;
  try {
    json = JSON.parse(content ?? "");
  } catch (error) {
    throw new ResumeGenerationError(GENERATE_ERROR, 502, error);
  }

  const parsed = generatedResumeSchema.safeParse(json);
  if (!parsed.success) {
    throw new ResumeGenerationError(GENERATE_ERROR, 502, parsed.error);
  }

  // Bullets only for roles we sent — a role without a description stays without bullets
  const sentIndexes = new Set(input.roles.map((role) => role.index));
  return {
    summary: parsed.data.summary,
    roles: parsed.data.roles.filter((role) => sentIndexes.has(role.index)),
  };
}
