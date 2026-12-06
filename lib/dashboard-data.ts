import "server-only";

import { z } from "zod";

import { createInsforgeServer } from "@/lib/insforge-server";
import { formatTimeAgo } from "@/lib/time-ago";
import type { ActivityEntry, ChartPoint, DashboardStats } from "@/types";

// Shape returned by public.get_dashboard_stats() (migration 20261205231919).
const dashboardStatsRowSchema = z.object({
  total_jobs: z.number().int().nonnegative(),
  avg_match_rate: z.number().int().min(0).max(100).nullable(),
  companies_researched: z.number().int().nonnegative(),
  jobs_this_week: z.number().int().nonnegative(),
});

// Feature 15: the four stat-card numbers in one database call. The function runs
// as the signed-in user (SECURITY INVOKER + auth.uid()), so it's scoped by the
// session's JWT — there's no user id to pass. Callers check the session first.
export async function getDashboardStats(): Promise<DashboardStats> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database.rpc("get_dashboard_stats");
  if (error) throw new Error(`Failed to load dashboard stats: ${error.message}`);

  const row = dashboardStatsRowSchema.parse(data);
  return {
    totalJobs: row.total_jobs,
    avgMatchRate: row.avg_match_rate,
    companiesResearched: row.companies_researched,
    jobsThisWeek: row.jobs_this_week,
  };
}

// Rows returned by public.get_recent_activity() (migration 20261205234411), newest first.
const activityRowSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("run"),
    id: z.string(),
    occurred_at: z.coerce.date(),
    jobs_found: z.number().int().nonnegative(),
    job_title: z.string().nullable(),
  }),
  z.object({
    kind: z.literal("research"),
    id: z.string(),
    occurred_at: z.coerce.date(),
    company: z.string(),
  }),
]);

type ActivityRow = z.infer<typeof activityRowSchema>;

function toActivityEntry(row: ActivityRow, now: Date): ActivityEntry {
  const timeLabel = formatTimeAgo(row.occurred_at, now);

  if (row.kind === "research") {
    return {
      id: `research:${row.id}`,
      kind: "company_researched",
      title: `Researched ${row.company}`,
      timeLabel,
      href: `/find-jobs/${row.id}`,
    };
  }

  const count = `${row.jobs_found} ${row.jobs_found === 1 ? "job" : "jobs"}`;
  const jobTitle = row.job_title?.trim();
  return {
    id: `run:${row.id}`,
    kind: "jobs_found",
    title: jobTitle ? `Found ${count} for ${jobTitle}` : `Found ${count}`,
    timeLabel,
  };
}

// Feature 16: completed search runs + company research, merged and sorted in
// the database. Scoped by the session's JWT like getDashboardStats().
export async function getRecentActivity(limit = 5): Promise<ActivityEntry[]> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database.rpc("get_recent_activity", { max_entries: limit });
  if (error) throw new Error(`Failed to load recent activity: ${error.message}`);

  const rows = z.array(activityRowSchema).parse(data);
  const now = new Date();
  return rows.map((row) => toActivityEntry(row, now));
}

// public.get_score_distribution() (migration 20261206001313): six buckets, always all present.
const scoreBucketSchema = z.object({ bucket: z.string(), count: z.number().int().nonnegative() });

// Feature 17: Match Score Distribution from the user's current scored jobs (DB, not
// PostHog — events would count a job once per time it was found). Scoped by the JWT.
export async function getScoreDistribution(): Promise<ChartPoint[]> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database.rpc("get_score_distribution");
  if (error) throw new Error(`Failed to load score distribution: ${error.message}`);

  return z
    .array(scoreBucketSchema)
    .length(6)
    .parse(data)
    .map(({ bucket, count }) => ({ label: bucket, value: count }));
}
