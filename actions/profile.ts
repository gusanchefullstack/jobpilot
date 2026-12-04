"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { createInsforgeServer } from "@/lib/insforge-server";
import { getProfileCompletion } from "@/lib/profile-completion";
import { profileFormSchema } from "@/lib/profile-schema";
import type { ProfileFormData } from "@/types";

type ActionResult = {
  success: boolean;
  error?: string;
};

type ResumeUpload = {
  url: string;
  key: string;
};

// Saves the editable profile fields. Upserts on id so the first save creates the row.
// Only the columns sent are written, so the resume columns are left untouched.
export async function saveProfile(input: ProfileFormData): Promise<ActionResult> {
  // Outside try/catch: redirect() works by throwing and must not be swallowed
  const user = await requireUser();
  try {

    const parsed = profileFormSchema.safeParse(input);
    if (!parsed.success) {
      console.error("[actions/profile] invalid profile payload", parsed.error.issues);
      return { success: false, error: "Some fields look invalid. Please check them and try again." };
    }

    // Email always comes from the session, never from the client
    const profile: ProfileFormData = { ...parsed.data, email: user.email };
    const isComplete = getProfileCompletion(profile).missing.length === 0;

    const insforge = await createInsforgeServer();
    const { error } = await insforge.database
      .from("profiles")
      .upsert([{ id: user.id, ...profile, is_complete: isComplete }], { onConflict: "id" });

    if (error) {
      console.error("[actions/profile] saveProfile failed", error);
      return { success: false, error: "We couldn't save your profile. Please try again." };
    }

    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    console.error("[actions/profile] saveProfile failed", error);
    return { success: false, error: "We couldn't save your profile. Please try again." };
  }
}

// Records a resume the browser already uploaded to resumes/{user_id}/resume.pdf.
// The key check stops a user pointing their profile at any other object.
export async function saveResume(upload: ResumeUpload): Promise<ActionResult> {
  const user = await requireUser();
  try {

    const expectedKey = `${user.id}/resume.pdf`;
    if (upload.key !== expectedKey || typeof upload.url !== "string" || !upload.url) {
      console.error("[actions/profile] saveResume rejected unexpected key", upload.key);
      return { success: false, error: "We couldn't save your resume. Please try again." };
    }

    const insforge = await createInsforgeServer();
    const { error } = await insforge.database.from("profiles").upsert(
      [{ id: user.id, email: user.email, resume_pdf_url: upload.url, resume_pdf_key: upload.key }],
      { onConflict: "id" },
    );

    if (error) {
      console.error("[actions/profile] saveResume failed", error);
      return { success: false, error: "We couldn't save your resume. Please try again." };
    }

    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    console.error("[actions/profile] saveResume failed", error);
    return { success: false, error: "We couldn't save your resume. Please try again." };
  }
}
