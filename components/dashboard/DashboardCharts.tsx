import {
  JobsOverTimeChart,
  ResearchActivityChart,
  ScoreDistributionChart,
} from "@/components/dashboard/AnalyticsCharts";
import { ChartCard, type ChartCardStatus, hasChartData } from "@/components/dashboard/ChartCard";
import { requireUser } from "@/lib/auth";
import { getScoreDistribution } from "@/lib/dashboard-data";
import { type EventSeries, getEventSeries, isPostHogQueryConfigured } from "@/lib/posthog-query";
import type { ChartPoint } from "@/types";

// Feature 17: one async server card per chart, each in its own <Suspense> on the page,
// so a slow or failing source only affects its own card. The two event charts share one
// cached PostHog query; the score chart reads the database.

type CardLayout = { heightClassName?: string; className?: string };

const CARDS = {
  research: { title: "Company Research Activity", heightClassName: "h-80" },
  jobsFound: { title: "Jobs Found Over Time", className: "lg:col-span-3" },
  scores: { title: "Match Score Distribution", className: "lg:col-span-2" },
} satisfies Record<string, { title: string } & CardLayout>;

type CardKey = keyof typeof CARDS;

type Loaded = { status: "ready"; data: ChartPoint[] } | { status: Exclude<ChartCardStatus, "ready" | "loading"> };

async function loadEventSeries(pick: (series: EventSeries) => ChartPoint[]): Promise<Loaded> {
  const user = await requireUser();
  if (!isPostHogQueryConfigured()) return { status: "not_connected" };
  try {
    const data = pick(await getEventSeries(user.id));
    return hasChartData(data) ? { status: "ready", data } : { status: "empty" };
  } catch (error) {
    console.error("[dashboard/charts] PostHog series", error);
    return { status: "error" };
  }
}

function renderCard(key: CardKey, loaded: Loaded, Chart: (props: { data: ChartPoint[] }) => React.ReactNode) {
  return (
    <ChartCard {...CARDS[key]} status={loaded.status}>
      {loaded.status === "ready" && <Chart data={loaded.data} />}
    </ChartCard>
  );
}

export async function ResearchActivityCard() {
  return renderCard("research", await loadEventSeries((series) => series.research), ResearchActivityChart);
}

export async function JobsFoundCard() {
  return renderCard("jobsFound", await loadEventSeries((series) => series.jobsFound), JobsOverTimeChart);
}

export async function ScoreDistributionCard() {
  await requireUser();
  let loaded: Loaded;
  try {
    const data = await getScoreDistribution();
    loaded = hasChartData(data) ? { status: "ready", data } : { status: "empty" };
  } catch (error) {
    console.error("[dashboard/charts] score distribution", error);
    loaded = { status: "error" };
  }
  return renderCard("scores", loaded, ScoreDistributionChart);
}

/** Suspense fallback: the same card at the same height, pulsing. */
export function ChartCardSkeleton({ card }: { card: CardKey }) {
  return <ChartCard {...CARDS[card]} status="loading" />;
}
