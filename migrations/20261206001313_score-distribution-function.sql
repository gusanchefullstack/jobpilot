-- Feature 17 — Match Score Distribution from the database
-- get_score_distribution(): the caller's scored jobs in six buckets, every bucket present (zeros included).
-- Buckets are lower-inclusive / upper-exclusive (60 → "60-70"); 100 falls in "90-100".
-- Unscored jobs are excluded, the same as the Avg. Match Rate card, so the bars sum to the
-- number of jobs behind that average.
-- SECURITY INVOKER + auth.uid() filter, like get_dashboard_stats().

CREATE OR REPLACE FUNCTION public.get_score_distribution()
RETURNS json
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
  WITH buckets(position, label, low, high) AS (
    VALUES
      (1, '<50',     0,  50),
      (2, '50-60',  50,  60),
      (3, '60-70',  60,  70),
      (4, '70-80',  70,  80),
      (5, '80-90',  80,  90),
      (6, '90-100', 90, 101)
  ),
  scored AS (
    SELECT j.match_score
    FROM public.jobs AS j
    WHERE j.user_id = (SELECT auth.uid())
      AND j.match_score IS NOT NULL
  )
  SELECT json_agg(json_build_object('bucket', b.label, 'count', counts.n) ORDER BY b.position)
  FROM buckets AS b
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS n
    FROM scored AS s
    WHERE s.match_score >= b.low AND s.match_score < b.high
  ) AS counts;
$$;

REVOKE ALL ON FUNCTION public.get_score_distribution() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_score_distribution() TO authenticated;
