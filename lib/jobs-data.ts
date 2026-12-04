import "server-only";

import { createInsforgeServer } from "@/lib/insforge-server";
import { JOBS_PAGE_SIZE, type JobsQuery } from "@/lib/jobs-query";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { JobListItem } from "@/types";

export type JobsPage = {
  jobs: JobListItem[];
  /** Jobs matching the filters (before paging). */
  total: number;
  /** All of the user's jobs, ignoring filters — tells "no jobs yet" from "no matches". */
  totalUnfiltered: number;
  page: number;
  pageCount: number;
};

// Safety bound for the in-memory pass below (a search adds at most 10 jobs).
const MAX_JOBS_LOADED = 1000;

function compareJobs(sort: JobsQuery["sort"]) {
  const time = (job: JobListItem) => new Date(job.found_at).getTime();
  return (a: JobListItem, b: JobListItem): number => {
    if (sort === "newest") return time(b) - time(a);
    if (sort === "oldest") return time(a) - time(b);
    // Match Score: highest first, unscored last, newest breaks ties
    const scoreA = a.match_score ?? -1;
    const scoreB = b.match_score ?? -1;
    return scoreB - scoreA || time(b) - time(a);
  };
}

// Feature 10: loads the user's jobs (list columns only) and filters/sorts/pages in memory.
// Feature 11: same signature, with filter/sort/page moved into the query.
export async function getJobsPage(userId: string, query: JobsQuery): Promise<JobsPage> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database
    .from("jobs")
    .select("id, company, title, match_score, salary, found_at")
    .eq("user_id", userId)
    .order("found_at", { ascending: false })
    .limit(MAX_JOBS_LOADED);
  if (error) throw new Error(`Failed to load jobs: ${error.message}`);

  // PostgREST rows are untyped; the shape is guaranteed by the select + migration
  const all: JobListItem[] = data ?? [];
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
