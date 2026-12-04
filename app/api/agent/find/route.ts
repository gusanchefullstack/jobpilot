import { NextResponse } from "next/server";

import { discoverJobs } from "@/agent/adzuna";
import { getCurrentUser } from "@/lib/auth";
import { discoveryMessage, findJobsRequestSchema, PROFILE_REQUIRED_MESSAGE } from "@/lib/find-jobs";
import { createPostHogServer } from "@/lib/posthog-server";
import { getProfile } from "@/lib/profile-data";

const GENERIC_ERROR = "We couldn't search for jobs right now. Please try again in a moment.";

// Find Jobs → Adzuna discovery. Synchronous: returns once every job is scored and saved.
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
    }

    const parsed = findJobsRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Enter a job title to search." },
        { status: 400 },
      );
    }
    const { jobTitle, location } = parsed.data;

    // Scores are meaningless without skills — check before creating a run or calling Adzuna
    const profile = await getProfile(user.id);
    if (!profile || profile.skills.length === 0) {
      return NextResponse.json({ success: false, error: PROFILE_REQUIRED_MESSAGE }, { status: 422 });
    }

    const posthog = createPostHogServer();
    if (posthog) {
      posthog.capture({
        distinctId: user.id,
        event: "job_search_started",
        properties: { userId: user.id, jobTitle, location },
      });
      await posthog.shutdown().catch((error: unknown) => {
        console.error("[agent/find] PostHog shutdown failed", error);
      });
    }

    const result = await discoverJobs({ userId: user.id, jobTitle, location, profile });
    if (!result.success) {
      console.error("[agent/find]", result.error);
      const status = result.reason === "unavailable" ? 503 : 500;
      const error =
        result.reason === "unavailable" ? "Job search isn't available right now." : GENERIC_ERROR;
      return NextResponse.json({ success: false, error }, { status });
    }

    const { jobsFound, strongMatches } = result;
    return NextResponse.json({
      success: true,
      data: {
        message: discoveryMessage({ jobTitle, location, jobsFound, strongMatches }),
        jobsFound,
        strongMatches,
      },
    });
  } catch (error) {
    console.error("[agent/find]", error);
    return NextResponse.json({ success: false, error: GENERIC_ERROR }, { status: 500 });
  }
}
