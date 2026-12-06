import { Suspense } from "react";

import {
  JobsOverTimeChart,
  ResearchActivityChart,
  ScoreDistributionChart,
} from "@/components/dashboard/AnalyticsCharts";
import { ChartCard, hasChartData } from "@/components/dashboard/ChartCard";
import { ProfileBanner } from "@/components/dashboard/ProfileBanner";
import { RecentActivity, RecentActivitySkeleton } from "@/components/dashboard/RecentActivity";
import { StatsBar, StatsBarSkeleton } from "@/components/dashboard/StatsBar";
import {
  MOCK_JOBS_OVER_TIME,
  MOCK_RESEARCH_ACTIVITY,
  MOCK_SCORE_DISTRIBUTION,
} from "@/lib/mock-dashboard";

// The banner (14), stats (15) and recent activity (16) read the session, so each sits
// in its own <Suspense>: the banner just appears, stats and activity stream in over
// skeletons. The charts are still mock data in the static shell (Feature 17).
export default function Page() {
  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="sr-only">Dashboard</h1>

      <Suspense fallback={null}>
        <ProfileBanner />
      </Suspense>

      <Suspense fallback={<StatsBarSkeleton />}>
        <StatsBar />
      </Suspense>

      <div className="grid gap-6 lg:grid-cols-2">
        <Suspense fallback={<RecentActivitySkeleton />}>
          <RecentActivity />
        </Suspense>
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
