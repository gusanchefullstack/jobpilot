import type { Profile } from "@/types";

// Feature 05 only — replaced by a profiles-table read in Feature 06.
// Phone, location and education are left empty so the completion banner has something to show.
export const mockProfile: Profile = {
  id: "mock-profile",
  full_name: "Faizan Ali",
  email: null, // filled from the signed-in session
  phone: null,
  location: null,
  current_title: "Frontend Engineer",
  experience_level: "junior",
  years_experience: 4,
  skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  industries: [],
  work_experience: [
    {
      company: "Vercel",
      title: "Frontend Engineer",
      startDate: "2022-01",
      endDate: null,
      isCurrent: true,
      responsibilities: "Built Next.js features and optimized web vitals. Led a team of 3 developers.",
    },
  ],
  education: null,
  job_titles_seeking: ["Frontend Engineer", "React Developer"],
  remote_preference: "any",
  preferred_locations: [],
  salary_expectation: null,
  cover_letter_tone: "formal",
  linkedin_url: "https://linkedin.com/in/faizan",
  portfolio_url: "https://github.com/jsmastery",
  work_authorization: "citizen",
  resume_pdf_url: null,
  resume_pdf_key: null,
  is_complete: false,
  created_at: "2026-12-04T00:00:00.000Z",
  updated_at: "2026-12-04T00:00:00.000Z",
};
