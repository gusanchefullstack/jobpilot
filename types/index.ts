// Row types for the InsForge tables created in migrations/ (Feature 04).
// Keep in sync with the SQL — nullable columns are `| null`, array columns default to [].
// Timestamps arrive from PostgREST as ISO strings.

// ---------------------------------------------------------------------------
// Shared enums (DB CHECK constraints enforce the job/run/log ones;
// the profile ones are validated in the app)
// ---------------------------------------------------------------------------

export type ExperienceLevel = "junior" | "mid" | "senior" | "lead";
export type RemotePreference = "remote" | "onsite" | "hybrid" | "any";
export type CoverLetterTone = "formal" | "casual" | "enthusiastic";
export type WorkAuthorization = "citizen" | "permanent_resident" | "visa_required";

export type AgentRunStatus = "running" | "completed" | "failed";
export type JobSource = "search" | "url";
export type JobType = "fulltime" | "parttime" | "contract";
export type AgentLogLevel = "info" | "success" | "warning" | "error";

// ---------------------------------------------------------------------------
// profiles
// ---------------------------------------------------------------------------

export type WorkExperience = {
  company: string;
  title: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  responsibilities: string;
};

export type Education = {
  degree: string;
  fieldOfStudy: string;
  institution: string;
  graduationYear: number | null;
};

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  current_title: string | null;
  // Stored as text; values outside the union are possible until validated by the app
  experience_level: ExperienceLevel | null;
  years_experience: number | null;
  skills: string[];
  industries: string[];
  work_experience: WorkExperience[];
  education: Education | null;
  job_titles_seeking: string[];
  remote_preference: RemotePreference | null;
  preferred_locations: string[];
  salary_expectation: string | null;
  cover_letter_tone: CoverLetterTone | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  work_authorization: WorkAuthorization | null;
  resume_pdf_url: string | null;
  resume_pdf_key: string | null;
  is_complete: boolean;
  created_at: string;
  updated_at: string;
};

// ---------------------------------------------------------------------------
// agent_runs
// ---------------------------------------------------------------------------

export type AgentRun = {
  id: string;
  user_id: string;
  status: AgentRunStatus;
  job_title_searched: string | null;
  location_searched: string | null;
  jobs_found: number;
  started_at: string;
  completed_at: string | null;
};

// ---------------------------------------------------------------------------
// jobs
// ---------------------------------------------------------------------------

export type CompanyResearch = {
  companyOverview: string;
  techStack: string[];
  culture: string[];
  whyThisRole: string;
  yourEdge: string[];
  gapsToAddress: string[];
  smartQuestions: string[];
  interviewPrep: string[];
  /** Pages we actually extracted content from — set by the server, empty when the website couldn't be used. */
  sources: string[];
  /** ISO time the dossier was written (Feature 13). */
  researchedAt: string;
};

export type Job = {
  id: string;
  user_id: string;
  run_id: string | null;
  source: JobSource;
  adzuna_id: string | null;
  source_url: string | null;
  external_apply_url: string | null;
  title: string;
  company: string;
  location: string | null;
  salary: string | null;
  job_type: JobType | null;
  description: string | null;
  about_role: string | null;
  responsibilities: string[];
  requirements: string[];
  nice_to_have: string[];
  benefits: string[];
  about_company: string | null;
  match_score: number | null;
  match_reason: string | null;
  matched_skills: string[];
  missing_skills: string[];
  company_research: CompanyResearch | null;
  found_at: string;
  updated_at: string;
};

// The columns the Find Jobs table renders — the list query selects only these.
export type JobListItem = Pick<Job, "id" | "company" | "title" | "match_score" | "salary" | "found_at">;

// The columns the job details page renders (company research arrives in Feature 13).
export type JobDetail = Pick<
  Job,
  | "id"
  | "title"
  | "company"
  | "location"
  | "salary"
  | "job_type"
  | "description"
  | "source_url"
  | "match_score"
  | "match_reason"
  | "matched_skills"
  | "missing_skills"
  | "found_at"
  | "company_research"
>;

// ---------------------------------------------------------------------------
// agent_logs
// ---------------------------------------------------------------------------

export type AgentLog = {
  id: string;
  user_id: string;
  run_id: string | null;
  job_id: string | null;
  message: string;
  level: AgentLogLevel;
  created_at: string;
};

// ---------------------------------------------------------------------------
// Profile form (Feature 05) — the editable subset of a profile row.
// Server-managed columns (id, timestamps, is_complete, resume file) are excluded;
// Feature 06's saveProfile() receives this shape.
// ---------------------------------------------------------------------------

export type ProfileFormData = Omit<
  Profile,
  "id" | "created_at" | "updated_at" | "is_complete" | "resume_pdf_url" | "resume_pdf_key"
>;

export type ProfileFieldUpdater = <K extends keyof ProfileFormData>(
  key: K,
  value: ProfileFormData[K],
) => void;

// ---------------------------------------------------------------------------
// Dashboard (Feature 14 renders mock data; Features 15–17 fill these from the DB / PostHog)
// ---------------------------------------------------------------------------

export type DashboardStats = {
  totalJobs: number;
  /** Average match_score across scored jobs; null when nothing is scored yet. */
  avgMatchRate: number | null;
  companiesResearched: number;
  /** Jobs whose found_at is in the last 7 days (re-discovery refreshes found_at). */
  jobsThisWeek: number;
};

export type ActivityKind = "jobs_found" | "company_researched";

export type ActivityEntry = {
  id: string;
  kind: ActivityKind;
  /** "Found 8 jobs for Frontend Engineer" · "Researched Stripe" */
  title: string;
  /** "10 mins ago" — computed on the server. */
  timeLabel: string;
  /** Where the entry links to — researched entries open the job's details page. */
  href?: string;
};

/** One bar or point: a weekday ("Mon") or a score range ("80-90%"). */
export type ChartPoint = {
  label: string;
  value: number;
};
