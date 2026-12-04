import type { Profile, ProfileFormData } from "@/types";

// Pick only the user-editable columns — server-managed ones (id, timestamps,
// is_complete, resume file) never enter the form.
export function toProfileFormData(profile: Profile): ProfileFormData {
  return {
    full_name: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    current_title: profile.current_title,
    experience_level: profile.experience_level,
    years_experience: profile.years_experience,
    skills: profile.skills,
    industries: profile.industries,
    work_experience: profile.work_experience,
    education: profile.education,
    job_titles_seeking: profile.job_titles_seeking,
    remote_preference: profile.remote_preference,
    preferred_locations: profile.preferred_locations,
    salary_expectation: profile.salary_expectation,
    cover_letter_tone: profile.cover_letter_tone,
    linkedin_url: profile.linkedin_url,
    portfolio_url: profile.portfolio_url,
    work_authorization: profile.work_authorization,
  };
}
