import { NextResponse } from "next/server";

import { generateResumeText, ResumeGenerationError } from "@/agent/resume-generator";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/lib/profile-data";
import { toProfileFormData } from "@/lib/profile-form";
import { renderResumePdf } from "@/lib/resume-pdf";
import {
  buildRewriteInput,
  canGenerateResume,
  hasRewriteMaterial,
  RESUME_MINIMUM_MESSAGE,
} from "@/lib/resume-generation";

// Generates a one-page resume PDF from the SAVED profile and returns the bytes for
// preview. Never writes storage or the DB: the user decides on "Use as my resume",
// which uploads from the browser and records it via saveResume() (Feature 06 path).
// Success is the PDF itself (application/pdf); errors use the usual JSON shape.
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
    }

    const row = await getProfile(user.id);
    const profile = row ? toProfileFormData(row) : null;
    if (!profile || !canGenerateResume(profile)) {
      return NextResponse.json({ success: false, error: RESUME_MINIMUM_MESSAGE }, { status: 422 });
    }

    // Nothing to rewrite (e.g. name + phone only) → render the facts without GPT
    const input = buildRewriteInput(profile);
    const rewritten = hasRewriteMaterial(input) ? await generateResumeText(input) : null;

    const pdf = await renderResumePdf(profile, user.email, rewritten);

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="resume.pdf"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ResumeGenerationError) {
      console.error("[resume/generate]", error.message, error.cause);
      return NextResponse.json(
        { success: false, error: error.userMessage },
        { status: error.status },
      );
    }
    console.error("[resume/generate]", error);
    return NextResponse.json(
      { success: false, error: "We couldn't generate your resume. Please try again." },
      { status: 500 },
    );
  }
}
