import { dashboardCardClassName } from "@/components/dashboard/styles";
import type { DashboardStats } from "@/types";

type StatCardProps = {
  label: string;
  value: string;
  /** Week-over-week change in percent → "+12% vs last week". */
  trend?: number | null;
  /** Shown instead of a trend, e.g. "Total researched". */
  caption?: string;
};

function TrendBadge({ change }: { change: number }) {
  const positive = change >= 0;
  return (
    <span
      className={`rounded-sm px-2 py-0.5 text-xs font-medium ${
        positive ? "bg-success-lightest text-success-darker" : "bg-error/10 text-error"
      }`}
    >
      {positive ? "+" : "−"}
      {Math.abs(change)}%
    </span>
  );
}

function StatCard({ label, value, trend, caption }: StatCardProps) {
  return (
    <div className={`${dashboardCardClassName} p-6`}>
      <dt className="text-sm font-medium text-text-secondary">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold text-text-primary">{value}</dd>
      <dd className="mt-3 flex min-h-5 items-center gap-2 text-xs text-text-muted">
        {trend != null ? (
          <>
            <TrendBadge change={trend} />
            vs last week
          </>
        ) : (
          caption
        )}
      </dd>
    </div>
  );
}

const formatCount = (value: number) => value.toLocaleString("en-US");

export function StatsBar({ stats }: { stats: DashboardStats }) {
  return (
    <dl className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total Jobs Found" value={formatCount(stats.totalJobs)} trend={stats.totalJobsTrend} />
      <StatCard
        label="Avg. Match Rate"
        value={stats.avgMatchRate == null ? "—" : `${Math.round(stats.avgMatchRate)}%`}
        trend={stats.avgMatchRateTrend}
        caption={stats.avgMatchRate == null ? "No scored jobs yet" : undefined}
      />
      <StatCard
        label="Companies Researched"
        value={formatCount(stats.companiesResearched)}
        caption="Total researched"
      />
      <StatCard label="Jobs This Week" value={formatCount(stats.jobsThisWeek)} caption="New this week" />
    </dl>
  );
}
