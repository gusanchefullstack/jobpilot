-- Feature 04 — Database Schema
-- Tables: profiles, agent_runs, jobs, agent_logs.
-- Every row is owned by an auth user; RLS restricts each table to its owner.
-- The app writes with the signed-in user's JWT (createInsforgeServer), never an admin key.

-- ---------------------------------------------------------------------------
-- profiles — one row per user, created lazily by the profile save action (upsert)
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           text,
  email               text,
  phone               text,
  location            text,
  current_title       text,
  experience_level    text,                -- junior / mid / senior / lead (validated in app)
  years_experience    integer CHECK (years_experience IS NULL OR years_experience BETWEEN 0 AND 80),
  skills              text[] NOT NULL DEFAULT '{}',
  industries          text[] NOT NULL DEFAULT '{}',
  work_experience     jsonb  NOT NULL DEFAULT '[]'::jsonb,   -- up to 3 roles
  education           jsonb,                                 -- degree, field, institution, year
  job_titles_seeking  text[] NOT NULL DEFAULT '{}',
  remote_preference   text,                -- remote / onsite / hybrid / any (validated in app)
  preferred_locations text[] NOT NULL DEFAULT '{}',
  salary_expectation  text,
  cover_letter_tone   text,                -- formal / casual / enthusiastic (validated in app)
  linkedin_url        text,
  portfolio_url       text,
  work_authorization  text,                -- citizen / permanent_resident / visa_required (validated in app)
  resume_pdf_url      text,                -- storage URL (record only; bucket is private)
  resume_pdf_key      text,                -- storage key in `resumes` — use this to download/sign
  is_complete         boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- agent_runs — one row per Adzuna discovery run
-- ---------------------------------------------------------------------------
CREATE TABLE public.agent_runs (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status             text NOT NULL DEFAULT 'running'
                       CHECK (status IN ('running', 'completed', 'failed')),
  job_title_searched text,
  location_searched  text,
  jobs_found         integer NOT NULL DEFAULT 0 CHECK (jobs_found >= 0),
  started_at         timestamptz NOT NULL DEFAULT now(),
  completed_at       timestamptz,
  -- target for composite FKs so child rows can only point at the same user's run
  UNIQUE (id, user_id)
);

-- ---------------------------------------------------------------------------
-- jobs — discovered jobs, scored against the owner's profile
-- ---------------------------------------------------------------------------
CREATE TABLE public.jobs (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id             uuid,                 -- null when source = 'url' or the run was deleted
  source             text NOT NULL CHECK (source IN ('search', 'url')),
  adzuna_id          text,                 -- Adzuna listing id; dedupes repeat searches
  source_url         text,                 -- Adzuna redirect_url (View Job Post / Apply Now)
  external_apply_url text,                 -- employer page, filled by research later
  title              text NOT NULL,
  company            text NOT NULL,
  location           text,
  salary             text,                 -- display string built from salary_min/max
  job_type           text CHECK (job_type IS NULL OR job_type IN ('fulltime', 'parttime', 'contract')),
  description        text,                 -- raw Adzuna description
  about_role         text,
  responsibilities   text[] NOT NULL DEFAULT '{}',
  requirements       text[] NOT NULL DEFAULT '{}',
  nice_to_have       text[] NOT NULL DEFAULT '{}',
  benefits           text[] NOT NULL DEFAULT '{}',
  about_company      text,
  match_score        integer CHECK (match_score IS NULL OR match_score BETWEEN 0 AND 100),
  match_reason       text,
  matched_skills     text[] NOT NULL DEFAULT '{}',
  missing_skills     text[] NOT NULL DEFAULT '{}',
  company_research   jsonb,                -- dossier from the research agent (Feature 13)
  found_at           timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  UNIQUE (user_id, adzuna_id),
  FOREIGN KEY (run_id, user_id) REFERENCES public.agent_runs (id, user_id)
    ON DELETE SET NULL (run_id)
);

-- ---------------------------------------------------------------------------
-- agent_logs — append-only agent activity (discovery runs and company research)
-- ---------------------------------------------------------------------------
CREATE TABLE public.agent_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_id     uuid,                         -- null for company research logs
  job_id     uuid,
  message    text NOT NULL,
  level      text NOT NULL DEFAULT 'info'
               CHECK (level IN ('info', 'success', 'warning', 'error')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (run_id, user_id) REFERENCES public.agent_runs (id, user_id)
    ON DELETE SET NULL (run_id),
  FOREIGN KEY (job_id, user_id) REFERENCES public.jobs (id, user_id)
    ON DELETE SET NULL (job_id)
);

-- ---------------------------------------------------------------------------
-- Indexes for known query patterns (Features 11, 15, 16)
-- ---------------------------------------------------------------------------
CREATE INDEX jobs_user_found_at_idx     ON public.jobs (user_id, found_at DESC);
CREATE INDEX jobs_user_match_score_idx  ON public.jobs (user_id, match_score DESC);
CREATE INDEX jobs_run_id_idx            ON public.jobs (run_id);
CREATE INDEX agent_runs_user_started_idx ON public.agent_runs (user_id, started_at DESC);
CREATE INDEX agent_logs_run_id_idx      ON public.agent_logs (run_id);
CREATE INDEX agent_logs_job_id_idx      ON public.agent_logs (job_id);
CREATE INDEX agent_logs_user_created_idx ON public.agent_logs (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- updated_at maintenance (InsForge built-in trigger function)
-- ---------------------------------------------------------------------------
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

CREATE TRIGGER jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security — owner-only
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_logs ENABLE ROW LEVEL SECURITY;

-- profiles: select / insert / update (no delete from the app)
CREATE POLICY profiles_owner_select ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_owner_insert ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_owner_update ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- agent_runs: select / insert / update
CREATE POLICY agent_runs_owner_select ON public.agent_runs
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY agent_runs_owner_insert ON public.agent_runs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY agent_runs_owner_update ON public.agent_runs
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- jobs: full CRUD
CREATE POLICY jobs_owner_select ON public.jobs
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY jobs_owner_insert ON public.jobs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY jobs_owner_update ON public.jobs
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY jobs_owner_delete ON public.jobs
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- agent_logs: append-only (select / insert)
CREATE POLICY agent_logs_owner_select ON public.agent_logs
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY agent_logs_owner_insert ON public.agent_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges — revoke InsForge's broad defaults, grant exactly the surface above
-- ---------------------------------------------------------------------------
REVOKE ALL ON public.profiles, public.agent_runs, public.jobs, public.agent_logs
  FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON public.profiles   TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON public.agent_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs       TO authenticated;
GRANT SELECT, INSERT                 ON public.agent_logs TO authenticated;
