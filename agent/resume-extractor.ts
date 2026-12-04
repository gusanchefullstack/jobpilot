import OpenAI from "openai";
import { PDFParse } from "pdf-parse";

import { DEGREE_OPTIONS } from "@/lib/profile-options";
import { extractedProfileSchema, type ExtractedProfile } from "@/lib/extracted-profile-schema";

// Resume → profile extraction (Feature 07). Called only from app/api/resume/extract.

const MIN_TEXT_LENGTH = 100;
// Keeps the prompt bounded for very long resumes (~4 pages of text)
const MAX_TEXT_LENGTH = 12000;

// Failure with copy that is safe to show the user, plus the HTTP status to use
export class ResumeExtractionError extends Error {
  constructor(
    public readonly userMessage: string,
    public readonly status: number,
    cause?: unknown,
  ) {
    super(userMessage, { cause });
    this.name = "ResumeExtractionError";
  }
}

export async function extractTextFromPdf(pdf: Uint8Array): Promise<string> {
  const parser = new PDFParse({ data: pdf });
  try {
    const result = await parser.getText();
    const text = result.text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (text.length < MIN_TEXT_LENGTH) {
      // Usually an image-only / scanned PDF
      throw new ResumeExtractionError(
        "Could not extract text from this PDF. Please try a different file.",
        422,
      );
    }
    return text.slice(0, MAX_TEXT_LENGTH);
  } catch (error) {
    if (error instanceof ResumeExtractionError) throw error;
    throw new ResumeExtractionError(
      "Could not extract text from this PDF. Please try a different file.",
      422,
      error,
    );
  } finally {
    await parser.destroy();
  }
}

const SYSTEM_PROMPT = `You extract structured profile data from a resume for a job-hunting app.
Return ONLY a JSON object with exactly these keys. Use null (or [] for lists) when the resume does not say — never guess or invent.

{
  "full_name": string | null,
  "phone": string | null,
  "location": string | null,            // "City, Country" or "City, State"
  "current_title": string | null,       // most recent job title
  "experience_level": "junior" | "mid" | "senior" | "lead" | null,
  "years_experience": integer | null,   // total professional years
  "skills": string[],                   // technologies, languages, tools — short names, max 30
  "industries": string[],               // e.g. "FinTech", "Healthcare"
  "work_experience": [                  // most recent first, max 3
    {
      "company": string,
      "title": string,
      "startDate": "YYYY-MM" | "",
      "endDate": "YYYY-MM" | null,      // null when current or unknown
      "isCurrent": boolean,
      "responsibilities": string        // 1-3 sentences, under 300 characters
    }
  ],
  "education": {                        // highest degree only, or null
    "degree": ${DEGREE_OPTIONS.map((option) => `"${option.value}"`).join(" | ")} | "",
    "fieldOfStudy": string,
    "institution": string,
    "graduationYear": integer | null
  } | null,
  "job_titles_seeking": string[],       // titles that fit this person's next role, max 3
  "remote_preference": "remote" | "onsite" | "hybrid" | "any" | null,
  "preferred_locations": string[],
  "salary_expectation": string | null,
  "cover_letter_tone": null,
  "linkedin_url": string | null,        // full URL
  "portfolio_url": string | null,       // GitHub or personal site, full URL
  "work_authorization": "citizen" | "permanent_resident" | "visa_required" | null
}`;

export async function extractProfileFromText(resumeText: string): Promise<ExtractedProfile> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new ResumeExtractionError(
      "Resume extraction isn't available right now. Please fill in your profile manually.",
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
      temperature: 0.3,
      max_completion_tokens: 800,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Resume text:\n\n${resumeText}` },
      ],
    });
    const choice = response.choices[0];
    if (choice?.finish_reason === "length") {
      throw new Error("GPT-4o response was truncated (max_completion_tokens)");
    }
    content = choice?.message.content ?? null;
  } catch (error) {
    throw new ResumeExtractionError("We couldn't read your resume. Please try again.", 502, error);
  }

  let json: unknown;
  try {
    json = JSON.parse(content ?? "");
  } catch (error) {
    throw new ResumeExtractionError("We couldn't read your resume. Please try again.", 502, error);
  }

  // Field-by-field repair — only a non-object response fails here
  const parsed = extractedProfileSchema.safeParse(json);
  if (!parsed.success) {
    throw new ResumeExtractionError(
      "We couldn't read your resume. Please try again.",
      502,
      parsed.error,
    );
  }
  return parsed.data;
}
