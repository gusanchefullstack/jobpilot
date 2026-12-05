import Link from "next/link";

import { dashboardCardClassName, dashboardCardTitleClassName } from "@/components/dashboard/styles";
import type { ActivityEntry, ActivityKind } from "@/types";

// ui-tokens "Activity Dots": 16px tinted ring with an 8px dot.
const DOT_CLASSES: Record<ActivityKind, { ring: string; dot: string }> = {
  jobs_found: { ring: "bg-success-light", dot: "bg-success-alt" },
  company_researched: { ring: "bg-info-light", dot: "bg-info" },
};

export function RecentActivity({ entries }: { entries: ActivityEntry[] }) {
  return (
    <section aria-labelledby="recent-activity-title" className={dashboardCardClassName}>
      <h2 id="recent-activity-title" className={`${dashboardCardTitleClassName} border-b border-border px-6 py-5`}>
        Recent Activity
      </h2>

      {entries.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm text-text-muted">No activity yet. Search for jobs to get started.</p>
          <Link
            href="/find-jobs"
            className="mt-3 inline-block text-sm font-medium text-accent underline-offset-2 hover:underline"
          >
            Find jobs
          </Link>
        </div>
      ) : (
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
                  <p className="text-sm font-medium text-text-primary">{entry.title}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{entry.timeLabel}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
