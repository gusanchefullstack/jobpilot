import { CircleAlert } from "lucide-react";

import { JobFilters } from "@/components/find-jobs/JobFilters";
import { JobsEmptyState } from "@/components/find-jobs/JobsEmptyState";
import { JobsPagination } from "@/components/find-jobs/JobsPagination";
import { JobsTable } from "@/components/find-jobs/JobsTable";
import { requireUser } from "@/lib/auth";
import { getJobsPage, type JobsPage } from "@/lib/jobs-data";
import { hasActiveFilters, parseJobsQuery } from "@/lib/jobs-query";

export const tableCardClassName = "overflow-hidden rounded-2xl border border-border bg-surface shadow-sm";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Reads the session and URL data — always render inside <Suspense>.
export async function JobsList({ searchParams }: Props) {
  const user = await requireUser();
  const query = parseJobsQuery(await searchParams);
  const now = new Date();

  let result: JobsPage;
  try {
    result = await getJobsPage(user.id, query);
  } catch (error) {
    console.error("[find-jobs/JobsList]", error);
    return (
      <div role="alert" className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-error" />
        <div>
          <h2 className="text-base font-semibold text-text-primary">We couldn&apos;t load your jobs</h2>
          <p className="mt-1 text-sm text-text-secondary">Please refresh the page in a moment.</p>
        </div>
      </div>
    );
  }

  const { jobs, total, totalUnfiltered, page, pageCount } = result;
  // A filtered-out list is "no matches" whenever the user has jobs at all.
  const emptyVariant = totalUnfiltered === 0 && !hasActiveFilters(query) ? "no-jobs" : "no-matches";

  return (
    <section aria-label="Your jobs" className="flex flex-col gap-4">
      <JobFilters query={query} />

      <div className={tableCardClassName}>
        {jobs.length > 0 ? (
          <>
            <JobsTable jobs={jobs} query={{ ...query, page }} now={now} />
            <JobsPagination query={query} page={page} pageCount={pageCount} total={total} />
          </>
        ) : (
          <JobsEmptyState variant={emptyVariant} />
        )}
      </div>

      <p className="text-right text-xs text-text-muted">
        Jobs by{" "}
        <a
          href="https://www.adzuna.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-text-secondary hover:text-accent"
        >
          Adzuna
        </a>
      </p>
    </section>
  );
}

export function JobsListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="h-13 rounded-2xl border border-border bg-surface shadow-sm" />
      <div className={`${tableCardClassName} px-6 py-16 text-center`}>
        <p className="text-sm text-text-muted">Loading your jobs…</p>
      </div>
    </div>
  );
}
