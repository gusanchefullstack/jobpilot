import { Suspense } from "react";

import {
  JobsOverTimeChart,
  ResearchActivityChart,
  ScoreDistributionChart,
} from "@/components/dashboard/AnalyticsCharts";
import { ChartCard, hasChartData } from "@/components/dashboard/ChartCard";
import { ProfileBanner } from "@/components/dashboard/ProfileBanner";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { StatsBar } from "@/components/dashboard/StatsBar";
import {
  MOCK_DASHBOARD_STATS,
  MOCK_JOBS_OVER_TIME,
  MOCK_RECENT_ACTIVITY,
  MOCK_RESEARCH_ACTIVITY,
  MOCK_SCORE_DISTRIBUTION,
} from "@/lib/mock-dashboard";

// Feature 14: the banner reads the session + saved profile (inside <Suspense>,
// no fallback — it just appears). Everything else is mock data in the static shell;
// Features 15–17 swap in real stats, activity and PostHog series.
export default function Page() {
  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="sr-only">Dashboard</h1>

      <Suspense fallback={null}>
        <ProfileBanner />
      </Suspense>

      <StatsBar stats={MOCK_DASHBOARD_STATS} />

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentActivity entries={MOCK_RECENT_ACTIVITY} />
        <ChartCard
          title="Company Research Activity"
          hasData={hasChartData(MOCK_RESEARCH_ACTIVITY)}
          heightClassName="h-80"
        >
          <ResearchActivityChart data={MOCK_RESEARCH_ACTIVITY} />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <ChartCard
          title="Jobs Found Over Time"
          hasData={hasChartData(MOCK_JOBS_OVER_TIME)}
          className="lg:col-span-3"
        >
          <JobsOverTimeChart data={MOCK_JOBS_OVER_TIME} />
        </ChartCard>
        <ChartCard
          title="Match Score Distribution"
          hasData={hasChartData(MOCK_SCORE_DISTRIBUTION)}
          className="lg:col-span-2"
        >
          <ScoreDistributionChart data={MOCK_SCORE_DISTRIBUTION} />
        </ChartCard>
      </div>
    </div>
  );
}
