import { NextResponse } from "next/server";

import { researchCompany } from "@/agent/research";
import { getCurrentUser } from "@/lib/auth";
import { PROFILE_REQUIRED_MESSAGE } from "@/lib/find-jobs";
import { getJob } from "@/lib/jobs-data";
import { getProfile } from "@/lib/profile-data";
import { researchRequestSchema } from "@/lib/research-schema";

const GENERIC_ERROR = "We couldn't research this company right now. Please try again in a moment.";

// Research Company → company dossier. Synchronous: returns once the dossier is saved
// (roughly 45–90s; browsing is capped at ~115s, then synthesis).
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
    }

    const parsed = researchRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Missing job." }, { status: 400 });
    }

    const job = await getJob(user.id, parsed.data.jobId);
    if (!job) {
      return NextResponse.json({ success: false, error: "We couldn't find this job." }, { status: 404 });
    }

    // The dossier is written for this candidate — needs a saved profile with skills
    const profile = await getProfile(user.id);
    if (!profile || profile.skills.length === 0) {
      return NextResponse.json({ success: false, error: PROFILE_REQUIRED_MESSAGE }, { status: 422 });
    }

    const result = await researchCompany({ userId: user.id, job, profile });
    if (!result.success) {
      console.error("[agent/research]", result.error);
      const status = result.reason === "unavailable" ? 503 : 500;
      const error =
        result.reason === "unavailable" ? "Company research isn't available right now." : GENERIC_ERROR;
      return NextResponse.json({ success: false, error }, { status });
    }

    return NextResponse.json({ success: true, data: { researchedAt: result.researchedAt } });
  } catch (error) {
    console.error("[agent/research]", error);
    return NextResponse.json({ success: false, error: GENERIC_ERROR }, { status: 500 });
  }
}
