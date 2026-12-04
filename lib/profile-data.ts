import { createInsforgeServer } from "@/lib/insforge-server";
import type { Profile, ProfileFormData } from "@/types";

// Server-only reads for the profiles table (imports next/headers via insforge-server).

// Returns null when the user has never saved (the row is created lazily by the
// first saveProfile/saveResume upsert). Throws on a real read failure so the page
// shows an error instead of an empty form the user could save over their data.
export async function getProfile(userId: string): Promise<Profile | null> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(`Failed to load profile: ${error.message}`);
  // PostgREST rows are untyped; the shape is guaranteed by the migration (types/index.ts mirrors it)
  return data;
}

// Blank form for a first visit — everything empty except the session email.
export function emptyProfileFormData(email: string): ProfileFormData {
  return {
    full_name: null,
    email,
    phone: null,
    location: null,
    current_title: null,
    experience_level: null,
    years_experience: null,
    skills: [],
    industries: [],
    work_experience: [],
    education: null,
    job_titles_seeking: [],
    remote_preference: null,
    preferred_locations: [],
    salary_expectation: null,
    cover_letter_tone: null,
    linkedin_url: null,
    portfolio_url: null,
    work_authorization: null,
  };
}
