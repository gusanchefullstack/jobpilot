import Link from "next/link";
import { CircleAlert } from "lucide-react";

import { dashboardCardClassName, dashboardCardTitleClassName } from "@/components/dashboard/styles";
import { requireUser } from "@/lib/auth";
import { getRecentActivity } from "@/lib/dashboard-data";
import type { ActivityEntry, ActivityKind } from "@/types";

// ui-tokens "Activity Dots": 16px tinted ring with an 8px dot.
const DOT_CLASSES: Record<ActivityKind, { ring: string; dot: string }> = {
  jobs_found: { ring: "bg-success-light", dot: "bg-success-alt" },
  company_researched: { ring: "bg-info-light", dot: "bg-info" },
};

const ENTRY_TITLE_CLASS = "text-sm font-medium text-text-primary";

// Card shell shared by the list, the skeleton and the error state.
function ActivityCard({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="recent-activity-title" className={dashboardCardClassName}>
      <h2 id="recent-activity-title" className={`${dashboardCardTitleClassName} border-b border-border px-6 py-5`}>
        Recent Activity
      </h2>
      {children}
    </section>
  );
}

function ActivityList({ entries }: { entries: ActivityEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-sm text-text-muted">No activity yet. Search for jobs to get started.</p>
        <Link
          href="/find-jobs"
          className="mt-3 inline-block text-sm font-medium text-accent underline-offset-2 hover:underline"
        >
          Find jobs
        </Link>
      </div>
    );
  }

  return (
    <ol className="p-6">
      {entries.map((entry, index) => {
        const { ring, dot } = DOT_CLASSES[entry.kind];
        const isLast = index === entries.length - 1;
        return (
          <li key={entry.id} className={`relative flex gap-4 ${isLast ? "" : "pb-6"}`}>
            {!isLast && <span aria-hidden className="absolute top-5 bottom-1 left-2 w-px bg-border" />}
            <span
              aria-hidden
              className={`relative mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-surface ${ring}`}
            >
              <span className={`size-2 rounded-full ${dot}`} />
            </span>
            <div>
              {entry.href ? (
                <Link href={entry.href} className={`${ENTRY_TITLE_CLASS} underline-offset-2 hover:underline`}>
                  {entry.title}
                </Link>
              ) : (
                <p className={ENTRY_TITLE_CLASS}>{entry.title}</p>
              )}
              <p className="mt-0.5 text-xs text-text-muted">{entry.timeLabel}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Feature 16: completed searches + company research from public.get_recent_activity().
// Reads the session, so the page renders it in <Suspense fallback={<RecentActivitySkeleton />}>.
// A failed read shows a notice inside the card instead of failing the dashboard.
export async function RecentActivity() {
  await requireUser();

  let entries: ActivityEntry[];
  try {
    entries = await getRecentActivity();
  } catch (error) {
    console.error("[dashboard/RecentActivity]", error);
    return (
      <ActivityCard>
        <p role="status" className="flex items-center gap-2 p-6 text-sm text-text-secondary">
          <CircleAlert aria-hidden className="size-5 text-error" />
          Couldn&apos;t load recent activity. Refresh the page to try again.
        </p>
      </ActivityCard>
    );
  }

  return (
    <ActivityCard>
      <ActivityList entries={entries} />
    </ActivityCard>
  );
}

// Same card with pulsing placeholder rows (dot + title + time) while the data streams in.
export function RecentActivitySkeleton() {
  return (
    <ActivityCard>
      <ol aria-hidden className="p-6">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className={`flex gap-4 ${index === 4 ? "" : "pb-6"}`}>
            <span className="mt-0.5 size-4 shrink-0 animate-pulse rounded-full bg-border" />
            <div>
              <div className="h-5 w-48 animate-pulse rounded-sm bg-border" />
              <div className="mt-0.5 h-4 w-16 animate-pulse rounded-sm bg-border" />
            </div>
          </li>
        ))}
      </ol>
    </ActivityCard>
  );
}
