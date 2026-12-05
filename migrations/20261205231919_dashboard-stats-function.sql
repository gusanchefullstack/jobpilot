-- Feature 15 — Stats Bar on real data
-- get_dashboard_stats(): the four dashboard stat-card numbers for the calling user, in one query.
-- SECURITY INVOKER: runs as the caller, so the jobs RLS policies still apply; the explicit
-- auth.uid() filter keeps it scoped even if those policies ever widen.

CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS json
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT json_build_object(
    'total_jobs',           count(*),
    -- avg() skips NULL scores; NULL when no job is scored
    'avg_match_rate',       round(avg(j.match_score))::int,
    'companies_researched', count(*) FILTER (WHERE j.company_research IS NOT NULL),
    -- found_at is "last seen by a search" (re-discovery refreshes it)
    'jobs_this_week',       count(*) FILTER (WHERE j.found_at >= now() - interval '7 days')
  )
  FROM public.jobs AS j
  WHERE j.user_id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;
