import { NextResponse } from "next/server";

import {
  extractProfileFromText,
  extractTextFromPdf,
  ResumeExtractionError,
} from "@/agent/resume-extractor";
import { getCurrentUser } from "@/lib/auth";
import { getProfile } from "@/lib/profile-data";
import { createInsforgeServer } from "@/lib/insforge-server";

// Reads the user's stored resume (by key, private bucket, user's JWT), extracts the
// text, and asks GPT-4o for profile fields. Returns data for the form — never writes
// to the DB; the user reviews and saves via saveProfile().
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
    }

    const profile = await getProfile(user.id);
    const key = profile?.resume_pdf_key;
    if (!key) {
      return NextResponse.json(
        { success: false, error: "Upload a resume first." },
        { status: 404 },
      );
    }

    const insforge = await createInsforgeServer();
    const { data: blob, error: downloadError } = await insforge.storage
      .from("resumes")
      .download(key);
    if (downloadError || !blob) {
      throw new Error(`Resume download failed: ${downloadError?.message ?? "empty body"}`);
    }

    const text = await extractTextFromPdf(new Uint8Array(await blob.arrayBuffer()));
    const extracted = await extractProfileFromText(text);

    return NextResponse.json({ success: true, data: extracted });
  } catch (error) {
    if (error instanceof ResumeExtractionError) {
      console.error("[resume/extract]", error.message, error.cause);
      return NextResponse.json(
        { success: false, error: error.userMessage },
        { status: error.status },
      );
    }
    console.error("[resume/extract]", error);
    return NextResponse.json(
      { success: false, error: "We couldn't read your resume. Please try again." },
      { status: 500 },
    );
  }
}
