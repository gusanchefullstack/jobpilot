import { z } from "zod";

// Find Jobs request/response contract + banner copy (client-safe).

export const findJobsRequestSchema = z.object({
  jobTitle: z.string().trim().min(1).max(100),
  location: z.string().trim().max(100).default(""),
});

export type FindJobsRequest = z.infer<typeof findJobsRequestSchema>;

export const findJobsResponseSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    data: z.object({
      message: z.string(),
      jobsFound: z.number(),
      strongMatches: z.number(),
    }),
  }),
  z.object({ success: z.literal(false), error: z.string() }),
]);

export const PROFILE_REQUIRED_MESSAGE =
  "Add your skills on your profile before searching so we can score jobs for you.";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

// "Found 8 jobs and saved 4 strong matches."
export function discoveryMessage(input: {
  jobTitle: string;
  location: string;
  jobsFound: number;
  strongMatches: number;
}): string {
  const { jobTitle, location, jobsFound, strongMatches } = input;
  if (jobsFound === 0) {
    const where = location ? ` in ${location}` : "";
    return `No jobs found for "${jobTitle}"${where}. Try a broader title or location — we search the US, UK, Canada and Australia.`;
  }
  if (strongMatches === 0) {
    return `Found ${plural(jobsFound, "job", "jobs")} — none are strong matches yet.`;
  }
  return `Found ${plural(jobsFound, "job", "jobs")} and saved ${plural(strongMatches, "strong match", "strong matches")}.`;
}
