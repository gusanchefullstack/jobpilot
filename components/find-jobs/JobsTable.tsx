import Link from "next/link";
import { Building2 } from "lucide-react";

import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";
import { formatFoundAt } from "@/lib/job-display";
import { buildJobDetailsHref, type JobsQuery } from "@/lib/jobs-query";
import type { JobListItem } from "@/types";

const headerCellClassName =
  "px-6 py-4 text-left text-xs font-medium tracking-wide whitespace-nowrap text-text-secondary uppercase";

type Props = {
  jobs: JobListItem[];
  /** Current list state — carried on row links so "Back to Jobs" returns here. */
  query: JobsQuery;
  now: Date;
};

// ui-rules → Table (Jobs List): white rows, border between rows, hover surface-secondary.
// Each row is one link (stretched over the row) to the job details page.
export function JobsTable({ jobs, query, now }: Props) {
  return (
    <div className="overflow-x-auto">
      {/* Fixed column widths so columns don't jump between pages or filters */}
      <table className="w-full min-w-180 table-fixed border-collapse">
        <colgroup>
          <col className="w-[24%]" />
          <col className="w-[30%]" />
          <col className="w-[18%]" />
          <col className="w-[15%]" />
          <col className="w-[13%]" />
        </colgroup>
        <thead className="bg-surface-secondary">
          <tr>
            <th scope="col" className={headerCellClassName}>
              Company
            </th>
            <th scope="col" className={headerCellClassName}>
              Role
            </th>
            <th scope="col" className={headerCellClassName}>
              Match score
            </th>
            <th scope="col" className={headerCellClassName}>
              Salary est.
            </th>
            <th scope="col" className={headerCellClassName}>
              Date found
            </th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="relative border-t border-border hover:bg-surface-secondary">
              <td className="px-6 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface-secondary">
                    <Building2 aria-hidden className="size-4 text-text-secondary" />
                  </span>
                  <Link
                    href={buildJobDetailsHref(job.id, query)}
                    className="text-sm font-semibold text-text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent focus-visible:after:ring-inset"
                  >
                    {job.company}
                    <span className="sr-only">, {job.title}</span>
                  </Link>
                </div>
              </td>
              <td className="px-6 py-4 text-sm font-medium text-text-primary">{job.title}</td>
              <td className="px-6 py-4">
                <MatchScoreBar score={job.match_score} />
              </td>
              <td className="px-6 py-4 text-sm font-medium whitespace-nowrap text-text-primary">
                {job.salary ?? <span className="text-text-muted">—</span>}
              </td>
              <td className="px-6 py-4 text-sm whitespace-nowrap text-text-secondary">
                <time dateTime={job.found_at}>{formatFoundAt(job.found_at, now)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
