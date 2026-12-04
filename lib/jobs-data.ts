import "server-only";

import { JOBS_PAGE_SIZE, type JobsQuery } from "@/lib/jobs-query";
import { getMockJobs } from "@/lib/mock-jobs";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { Job } from "@/types";

export type JobsPage = {
  jobs: Job[];
  /** Jobs matching the filters (before paging). */
  total: number;
  /** All of the user's jobs, ignoring filters — tells "no jobs yet" from "no matches". */
  totalUnfiltered: number;
  page: number;
  pageCount: number;
};

function compareJobs(sort: JobsQuery["sort"]) {
  const time = (job: Job) => new Date(job.found_at).getTime();
  return (a: Job, b: Job): number => {
    if (sort === "newest") return time(b) - time(a);
    if (sort === "oldest") return time(a) - time(b);
    // Match Score: highest first, unscored last, newest breaks ties
    const scoreA = a.match_score ?? -1;
    const scoreB = b.match_score ?? -1;
    return scoreB - scoreA || time(b) - time(a);
  };
}

// Feature 09: filters, sorts and pages mock rows in memory.
// Feature 11: same signature, backed by an InsForge query scoped to userId.
export async function getJobsPage(query: JobsQuery, now: Date): Promise<JobsPage> {
  const all = getMockJobs(now);
  const needle = query.q.toLowerCase();

  const filtered = all.filter((job) => {
    if (needle && !`${job.company} ${job.title}`.toLowerCase().includes(needle)) return false;
    if (query.match === "high") return job.match_score !== null && job.match_score >= MATCH_THRESHOLD;
    if (query.match === "low") return job.match_score !== null && job.match_score < MATCH_THRESHOLD;
    return true;
  });

  const sorted = [...filtered].sort(compareJobs(query.sort));
  const pageCount = Math.max(1, Math.ceil(sorted.length / JOBS_PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * JOBS_PAGE_SIZE;

  return {
    jobs: sorted.slice(start, start + JOBS_PAGE_SIZE),
    total: sorted.length,
    totalUnfiltered: all.length,
    page,
    pageCount,
  };
}
