import "server-only";

import { createInsforgeServer } from "@/lib/insforge-server";
import { hasActiveFilters, JOBS_PAGE_SIZE, type JobsQuery } from "@/lib/jobs-query";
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

type InsforgeServer = Awaited<ReturnType<typeof createInsforgeServer>>;

const LIST_COLUMNS = "id, company, title, match_score, salary, found_at";

// PostgREST answers a range that starts past the last row with this code.
const RANGE_NOT_SATISFIABLE = "PGRST103";

// Builds a PostgREST `ilike` value meaning "contains `text`", literally:
// 1. SQL LIKE: escape `\`, `%`, `_` so they match themselves.
// 2. PostgREST: drop `*` (its wildcard alias, not escapable), then wrap in
//    double quotes with `\` and `"` escaped so `,` `.` `:` `()` can't break the `or=` list.
export function containsPattern(text: string): string {
  const like = text.replace(/\*/g, "").replace(/[\\%_]/g, (char) => `\\${char}`);
  const quoted = like.replace(/[\\"]/g, (char) => `\\${char}`);
  return `"*${quoted}*"`;
}

// One filtered + sorted query for the list; `count: "exact"` comes back with the page.
function listQuery(insforge: InsforgeServer, userId: string, query: JobsQuery, head = false) {
  let builder = insforge.database
    .from("jobs")
    .select(LIST_COLUMNS, { count: "exact", head })
    .eq("user_id", userId);

  if (query.match === "high") builder = builder.gte("match_score", MATCH_THRESHOLD);
  if (query.match === "low") builder = builder.lt("match_score", MATCH_THRESHOLD);

  const needle = query.q.replace(/\*/g, "").trim();
  if (needle) {
    const pattern = containsPattern(needle);
    builder = builder.or(`company.ilike.${pattern},title.ilike.${pattern}`);
  }

  if (query.sort === "score") {
    // Unscored last, newest breaks ties
    builder = builder
      .order("match_score", { ascending: false, nullsFirst: false })
      .order("found_at", { ascending: false });
  } else {
    builder = builder.order("found_at", { ascending: query.sort === "oldest" });
  }
  // Final tie-breaker keeps pages stable
  return builder.order("id", { ascending: true });
}

async function fetchPage(insforge: InsforgeServer, userId: string, query: JobsQuery, page: number) {
  const from = (page - 1) * JOBS_PAGE_SIZE;
  return listQuery(insforge, userId, query).range(from, from + JOBS_PAGE_SIZE - 1);
}

// Feature 11: filter, sort and page in the database — one query on the normal path.
export async function getJobsPage(userId: string, query: JobsQuery): Promise<JobsPage> {
  const insforge = await createInsforgeServer();

  let page = query.page;
  let result = await fetchPage(insforge, userId, query, page);

  // Stale URL past the last page: count, then quietly show the last page
  if (result.error?.code === RANGE_NOT_SATISFIABLE) {
    const { count, error } = await listQuery(insforge, userId, query, true);
    if (error) throw new Error(`Failed to count jobs: ${error.message}`);
    page = Math.max(1, Math.ceil((count ?? 0) / JOBS_PAGE_SIZE));
    result = await fetchPage(insforge, userId, query, page);
  }
  if (result.error) throw new Error(`Failed to load jobs: ${result.error.message}`);

  const total = result.count ?? 0;
  let totalUnfiltered = total;
  // Only an empty filtered result needs the unfiltered count (which empty state to show)
  if (total === 0 && hasActiveFilters(query)) {
    const { count, error } = await insforge.database
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) throw new Error(`Failed to count jobs: ${error.message}`);
    totalUnfiltered = count ?? 0;
  }

  // PostgREST rows are untyped; the shape is guaranteed by the select + migration
  const jobs: JobListItem[] = result.data ?? [];

  return {
    jobs,
    total,
    totalUnfiltered,
    page: Math.min(page, Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE))),
    pageCount: Math.max(1, Math.ceil(total / JOBS_PAGE_SIZE)),
  };
}
