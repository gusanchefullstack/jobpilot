import { Suspense } from "react";

import {
  ChartCardSkeleton,
  JobsFoundCard,
  ResearchActivityCard,
  ScoreDistributionCard,
} from "@/components/dashboard/DashboardCharts";
import { ProfileBanner } from "@/components/dashboard/ProfileBanner";
import { RecentActivity, RecentActivitySkeleton } from "@/components/dashboard/RecentActivity";
import { StatsBar, StatsBarSkeleton } from "@/components/dashboard/StatsBar";

// Every section reads the session, so each sits in its own <Suspense> and streams in
// independently: banner (14, no fallback), stats (15), recent activity (16) and the
// three charts (17 — two from PostHog, one from the database) over matching skeletons.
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
        <Suspense fallback={<ChartCardSkeleton card="research" />}>
          <ResearchActivityCard />
        </Suspense>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Suspense fallback={<ChartCardSkeleton card="jobsFound" />}>
          <JobsFoundCard />
        </Suspense>
        <Suspense fallback={<ChartCardSkeleton card="scores" />}>
          <ScoreDistributionCard />
        </Suspense>
      </div>
    </div>
  );
}
