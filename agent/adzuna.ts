import OpenAI from "openai";

import { buildProfileContext, scoreJob } from "@/agent/matcher";
import {
  formatSalary,
  isAdzunaConfigured,
  parseLocation,
  searchJobs,
  toJobType,
  type AdzunaCountry,
  type AdzunaJob,
} from "@/lib/adzuna";
import { createInsforgeServer } from "@/lib/insforge-server";
import { createPostHogServer } from "@/lib/posthog-server";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { JobMatch } from "@/lib/job-match-schema";
import type { AgentLogLevel, Profile } from "@/types";

// Adzuna job discovery (Feature 10). One call = one agent_runs row: search Adzuna,
// score every result against the saved profile with GPT-4o in parallel, upsert each
// job as soon as it's scored, then close the run. Called only from app/api/agent/find.

type InsforgeServer = Awaited<ReturnType<typeof createInsforgeServer>>;

export type DiscoveryInput = {
  userId: string;
  jobTitle: string;
  location: string;
  profile: Profile;
};

export type DiscoveryResult =
  | { success: true; jobsFound: number; strongMatches: number; country: AdzunaCountry }
  | { success: false; reason: "unavailable" | "failed"; error: string };

type SavedJob = { id: string; matchScore: number | null };

async function writeLog(
  insforge: InsforgeServer,
  entry: { userId: string; runId: string; jobId?: string; level: AgentLogLevel; message: string },
): Promise<void> {
  const { error } = await insforge.database.from("agent_logs").insert([
    {
      user_id: entry.userId,
      run_id: entry.runId,
      job_id: entry.jobId ?? null,
      level: entry.level,
      message: entry.message,
    },
  ]);
  // A missing log line must never fail the run
  if (error) console.error("[agent/adzuna] agent_logs insert failed", error.message);
}

async function finishRun(
  insforge: InsforgeServer,
  userId: string,
  runId: string,
  status: "completed" | "failed",
  jobsFound: number,
): Promise<void> {
  const { error } = await insforge.database
    .from("agent_runs")
    .update({ status, jobs_found: jobsFound, completed_at: new Date().toISOString() })
    .eq("id", runId)
    .eq("user_id", userId);
  if (error) console.error("[agent/adzuna] agent_runs update failed", error.message);
}

function searchLabel(jobTitle: string, location: string): string {
  return location ? `"${jobTitle}" in ${location}` : `"${jobTitle}"`;
}

export async function discoverJobs(input: DiscoveryInput): Promise<DiscoveryResult> {
  const { userId, jobTitle, location, profile } = input;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey || !isAdzunaConfigured()) {
    return { success: false, reason: "unavailable", error: "OPENAI_API_KEY or Adzuna keys are not set" };
  }

  const insforge = await createInsforgeServer();
  const { data: run, error: runError } = await insforge.database
    .from("agent_runs")
    .insert([{ user_id: userId, job_title_searched: jobTitle, location_searched: location || null }])
    .select("id")
    .single();
  if (runError || !run) {
    return { success: false, reason: "failed", error: `agent_runs insert failed: ${runError?.message}` };
  }
  const runId: string = run.id;
  const label = searchLabel(jobTitle, location);

  const posthog = createPostHogServer();
  try {
    await writeLog(insforge, { userId, runId, level: "info", message: `Searching Adzuna for ${label}.` });

    const parsedLocation = parseLocation(location);
    let listings: AdzunaJob[];
    try {
      listings = await searchJobs(jobTitle, parsedLocation);
    } catch (error) {
      await writeLog(insforge, { userId, runId, level: "error", message: "Job search failed — Adzuna didn't respond." });
      await finishRun(insforge, userId, runId, "failed", 0);
      return { success: false, reason: "failed", error: `Adzuna: ${String(error)}` };
    }

    if (listings.length === 0) {
      await writeLog(insforge, { userId, runId, level: "success", message: `Searched ${label} — no jobs found.` });
      await finishRun(insforge, userId, runId, "completed", 0);
      return { success: true, jobsFound: 0, strongMatches: 0, country: parsedLocation.country };
    }

    const openai = new OpenAI({ apiKey: openaiKey });
    const profileContext = buildProfileContext(profile);

    const saveListing = async (listing: AdzunaJob): Promise<SavedJob> => {
      const title = listing.title.trim() || "Untitled role";
      const company = listing.company?.display_name?.trim() || "Unknown company";
      const jobLocation = listing.location?.display_name?.trim() || null;
      const description = listing.description?.trim() ?? "";

      let match: JobMatch | null = null;
      try {
        match = await scoreJob(openai, profileContext, {
          title,
          company,
          location: jobLocation,
          description,
        });
      } catch (error) {
        console.error("[agent/adzuna] scoring failed", listing.id, error);
      }

      const { data: saved, error: saveError } = await insforge.database
        .from("jobs")
        .upsert(
          [
            {
              user_id: userId,
              run_id: runId,
              source: "search",
              adzuna_id: listing.id,
              source_url: listing.redirect_url,
              title,
              company,
              location: jobLocation,
              salary: formatSalary(listing, parsedLocation.country),
              job_type: toJobType(listing),
              description: description || null,
              match_score: match?.matchScore ?? null,
              match_reason: match?.matchReason ?? null,
              matched_skills: match?.matchedSkills ?? [],
              missing_skills: match?.missingSkills ?? [],
              found_at: new Date().toISOString(),
            },
          ],
          { onConflict: "user_id,adzuna_id" },
        )
        .select("id")
        .single();
      if (saveError || !saved) {
        await writeLog(insforge, { userId, runId, level: "error", message: `Couldn't save "${title}" at ${company}.` });
        throw new Error(`jobs upsert failed: ${saveError?.message}`);
      }

      const jobId: string = saved.id;
      if (!match) {
        await writeLog(insforge, {
          userId,
          runId,
          jobId,
          level: "warning",
          message: `Saved "${title}" at ${company} without a match score — scoring failed.`,
        });
      }
      posthog?.capture({
        distinctId: userId,
        event: "job_found",
        properties: { userId, source: "search", matchScore: match?.matchScore ?? null },
      });
      return { id: jobId, matchScore: match?.matchScore ?? null };
    };

    const outcomes = await Promise.allSettled(listings.map(saveListing));
    const savedJobs = outcomes.flatMap((outcome) => {
      if (outcome.status === "fulfilled") return [outcome.value];
      console.error("[agent/adzuna]", outcome.reason);
      return [];
    });

    if (savedJobs.length === 0) {
      await writeLog(insforge, { userId, runId, level: "error", message: `Searched ${label} — no jobs could be saved.` });
      await finishRun(insforge, userId, runId, "failed", 0);
      return { success: false, reason: "failed", error: "every job upsert failed" };
    }

    const strongMatches = savedJobs.filter(
      (job) => job.matchScore !== null && job.matchScore >= MATCH_THRESHOLD,
    ).length;
    await writeLog(insforge, {
      userId,
      runId,
      level: "success",
      message: `Searched ${label} — found ${savedJobs.length} ${savedJobs.length === 1 ? "job" : "jobs"}, ${strongMatches} strong ${strongMatches === 1 ? "match" : "matches"}.`,
    });
    await finishRun(insforge, userId, runId, "completed", savedJobs.length);
    return { success: true, jobsFound: savedJobs.length, strongMatches, country: parsedLocation.country };
  } catch (error) {
    await writeLog(insforge, { userId, runId, level: "error", message: `Job search for ${label} failed.` });
    await finishRun(insforge, userId, runId, "failed", 0);
    return { success: false, reason: "failed", error: String(error) };
  } finally {
    await posthog?.shutdown().catch((error: unknown) => {
      console.error("[agent/adzuna] PostHog shutdown failed", error);
    });
  }
}
