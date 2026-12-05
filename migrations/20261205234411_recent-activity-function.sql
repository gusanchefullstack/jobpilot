-- Feature 16 — Recent Activity on real data
-- get_recent_activity(max_entries): the caller's newest activity, both kinds merged, newest first.
--   run      → completed agent_runs, timed by completed_at
--   research → jobs with a dossier, timed by the dossier's own researchedAt
--              (not updated_at: re-discovery upserts touch that too)
-- Returns raw fields only; the app words the entries and computes "time ago".
-- SECURITY INVOKER + auth.uid() filter, like get_dashboard_stats().

CREATE OR REPLACE FUNCTION public.get_recent_activity(max_entries integer DEFAULT 5)
RETURNS json
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT coalesce(json_agg(a ORDER BY a.occurred_at DESC), '[]'::json)
  FROM (
    SELECT *
    FROM (
      SELECT
        'run'::text            AS kind,
        r.id                   AS id,
        r.completed_at         AS occurred_at,
        r.jobs_found           AS jobs_found,
        r.job_title_searched   AS job_title,
        NULL::text             AS company
      FROM public.agent_runs AS r
      WHERE r.user_id = (SELECT auth.uid())
        AND r.status = 'completed'
        AND r.completed_at IS NOT NULL

      UNION ALL

      SELECT
        'research'::text,
        j.id,
        (j.company_research->>'researchedAt')::timestamptz,
        NULL::integer,
        j.title,
        j.company
      FROM public.jobs AS j
      WHERE j.user_id = (SELECT auth.uid())
        AND j.company_research IS NOT NULL
        -- skip dossiers without a usable timestamp instead of failing the cast
        AND j.company_research->>'researchedAt' ~ '^\d{4}-\d{2}-\d{2}T'
    ) AS merged
    ORDER BY merged.occurred_at DESC
    LIMIT least(greatest(coalesce(max_entries, 5), 1), 20)
  ) AS a;
$$;

REVOKE ALL ON FUNCTION public.get_recent_activity(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_recent_activity(integer) TO authenticated;
