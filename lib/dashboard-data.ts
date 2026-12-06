import "server-only";

import { z } from "zod";

import { createInsforgeServer } from "@/lib/insforge-server";
import type { DashboardStats } from "@/types";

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
