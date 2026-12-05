import { CircleAlert } from "lucide-react";

import { dashboardCardClassName } from "@/components/dashboard/styles";
import { requireUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/dashboard-data";
import type { DashboardStats } from "@/types";

const STATS_GRID_CLASS = "grid gap-6 sm:grid-cols-2 xl:grid-cols-4";

type StatCardProps = {
  label: string;
  value: string;
  caption: string;
};

function StatCard({ label, value, caption }: StatCardProps) {
  return (
    <div className={`${dashboardCardClassName} p-6`}>
      <dt className="text-sm font-medium text-text-secondary">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold text-text-primary">{value}</dd>
      <dd className="mt-3 min-h-5 text-xs text-text-muted">{caption}</dd>
    </div>
  );
}

const formatCount = (value: number) => value.toLocaleString("en-US");

function StatsGrid({ stats }: { stats: DashboardStats }) {
  return (
    <dl className={STATS_GRID_CLASS}>
      <StatCard label="Total Jobs Found" value={formatCount(stats.totalJobs)} caption="All time" />
      <StatCard
        label="Avg. Match Rate"
        value={stats.avgMatchRate == null ? "—" : `${stats.avgMatchRate}%`}
        caption={stats.avgMatchRate == null ? "No scored jobs yet" : "Across scored jobs"}
      />
      <StatCard
        label="Companies Researched"
        value={formatCount(stats.companiesResearched)}
        caption="Total researched"
      />
      <StatCard label="Jobs This Week" value={formatCount(stats.jobsThisWeek)} caption="Last 7 days" />
    </dl>
  );
}

// Feature 15: real numbers from public.get_dashboard_stats(). Reads the session,
// so the page renders it in <Suspense fallback={<StatsBarSkeleton />}>.
// A failed read shows a small notice instead of failing the dashboard.
export async function StatsBar() {
  await requireUser();

  let stats: DashboardStats;
  try {
    stats = await getDashboardStats();
  } catch (error) {
    console.error("[dashboard/StatsBar]", error);
    return (
      <p
        role="status"
        className={`${dashboardCardClassName} flex items-center gap-2 p-6 text-sm text-text-secondary`}
      >
        <CircleAlert aria-hidden className="size-5 text-error" />
        Couldn&apos;t load your stats. Refresh the page to try again.
      </p>
    );
  }

  return <StatsGrid stats={stats} />;
}

// Same grid and card shell as StatsBar, with pulsing placeholders for the numbers.
export function StatsBarSkeleton() {
  return (
    <div aria-hidden className={STATS_GRID_CLASS}>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className={`${dashboardCardClassName} p-6`}>
          <div className="h-5 w-28 animate-pulse rounded-sm bg-border" />
          <div className="mt-2 h-9 w-16 animate-pulse rounded-sm bg-border" />
          <div className="mt-3 h-5 w-20 animate-pulse rounded-sm bg-border" />
        </div>
      ))}
    </div>
  );
}
