// Find Jobs list state lives in the URL: ?q=&match=&sort=&page=
// Client-safe — used by the server page (parse) and the client controls (build).

export const JOBS_PAGE_SIZE = 20;
export const JOBS_PATH = "/find-jobs";

export type MatchFilter = "all" | "high" | "low";
export type JobSort = "score" | "newest" | "oldest";

export type JobsQuery = {
  q: string;
  match: MatchFilter;
  sort: JobSort;
  page: number;
};

export const DEFAULT_JOBS_QUERY: JobsQuery = { q: "", match: "all", sort: "score", page: 1 };

export const MATCH_FILTER_OPTIONS: readonly { value: MatchFilter; label: string }[] = [
  { value: "all", label: "All Matches" },
  { value: "high", label: "High Match" },
  { value: "low", label: "Low Match" },
];

export const JOB_SORT_OPTIONS: readonly { value: JobSort; label: string }[] = [
  { value: "score", label: "Match Score" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

const MAX_QUERY_LENGTH = 100;

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseMatchFilter(value: string | undefined): MatchFilter {
  return MATCH_FILTER_OPTIONS.find((option) => option.value === value)?.value ?? "all";
}

export function parseJobSort(value: string | undefined): JobSort {
  return JOB_SORT_OPTIONS.find((option) => option.value === value)?.value ?? "score";
}

// Unknown or malformed params fall back to defaults — never throw on a bad URL.
export function parseJobsQuery(params: RawSearchParams): JobsQuery {
  const page = Number.parseInt(first(params.page) ?? "", 10);
  return {
    q: (first(params.q) ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    match: parseMatchFilter(first(params.match)),
    sort: parseJobSort(first(params.sort)),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

// Defaults are omitted so the plain page stays `/find-jobs`.
export function buildJobsHref(query: JobsQuery): string {
  const params = new URLSearchParams();
  const q = query.q.trim();
  if (q) params.set("q", q);
  if (query.match !== DEFAULT_JOBS_QUERY.match) params.set("match", query.match);
  if (query.sort !== DEFAULT_JOBS_QUERY.sort) params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `${JOBS_PATH}?${search}` : JOBS_PATH;
}

// Details link that remembers the list state, so "Back to Jobs" returns to it.
export function buildJobDetailsHref(jobId: string, query: JobsQuery): string {
  const listHref = buildJobsHref(query);
  const search = listHref.slice(JOBS_PATH.length); // "" or "?…"
  return `${JOBS_PATH}/${encodeURIComponent(jobId)}${search}`;
}

export function hasActiveFilters(query: JobsQuery): boolean {
  return query.q.trim() !== "" || query.match !== "all";
}

// Page numbers with gaps, e.g. [1, 2, 3, "gap", 8]. First and last always shown.
export function paginationItems(current: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);

  const pages = new Set([1, pageCount, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= pageCount - 2) [pageCount - 3, pageCount - 2, pageCount - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) items.push("gap");
    items.push(page);
  });
  return items;
}
