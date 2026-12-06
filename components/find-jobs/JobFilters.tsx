"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";

import {
  buildJobsHref,
  JOB_SORT_OPTIONS,
  MATCH_FILTER_OPTIONS,
  parseJobSort,
  parseMatchFilter,
  type JobsQuery,
} from "@/lib/jobs-query";

const SEARCH_DEBOUNCE_MS = 300;

const selectClassName =
  "h-9 appearance-none rounded-md border border-border bg-surface py-1.5 pr-9 pl-3 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none";

type Props = {
  // Current URL state, read by the server page — no useSearchParams needed.
  query: JobsQuery;
};

export function JobFilters({ query }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Local text so typing stays instant; the URL is updated after a pause.
  const [text, setText] = useState(query.q);
  const [lastPushedQ, setLastPushedQ] = useState(query.q);
  const [prevQ, setPrevQ] = useState(query.q);

  // URL changed from elsewhere (Clear filters, back/forward) → resync the input.
  // Our own debounced pushes are ignored so later keystrokes aren't overwritten.
  if (query.q !== prevQ) {
    setPrevQ(query.q);
    if (query.q !== lastPushedQ) {
      setText(query.q);
      setLastPushedQ(query.q);
    }
  }

  // Any filter/sort/search change starts again from page 1. Dropdowns push a
  // history entry (back/forward steps through them); debounced typing replaces.
  function navigate(next: Partial<JobsQuery>, mode: "push" | "replace" = "push") {
    const href = buildJobsHref({ ...query, ...next, page: 1 });
    startTransition(() => router[mode](href, { scroll: false }));
  }

  useEffect(() => {
    const q = text.trim();
    if (q === query.q) return;
    const timer = setTimeout(() => {
      setLastPushedQ(q);
      navigate({ q }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // navigate is recreated each render; it only reads `query`, whose fields are listed
    // so a dropdown change during the pause isn't overwritten by a stale closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, query.q, query.match, query.sort]);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <label htmlFor="jobs-filter" className="sr-only">
          Filter by company or role
        </label>
        {isPending ? (
          <LoaderCircle
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-text-muted"
          />
        ) : (
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
          />
        )}
        <input
          id="jobs-filter"
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Filter by company or role..."
          autoComplete="off"
          maxLength={100}
          className="h-9 w-full rounded-md bg-surface pr-3 pl-9 text-sm text-text-primary placeholder:text-text-muted focus:ring-1 focus:ring-accent focus:outline-none"
        />
      </div>

      <div className="flex gap-2 sm:border-l sm:border-border sm:pl-3">
        <div className="relative">
          <label htmlFor="jobs-match" className="sr-only">
            Match filter
          </label>
          <select
            id="jobs-match"
            value={query.match}
            onChange={(event) => navigate({ match: parseMatchFilter(event.target.value) })}
            className={selectClassName}
          >
            {MATCH_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
          />
        </div>

        <div className="relative">
          <label htmlFor="jobs-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="jobs-sort"
            value={query.sort}
            onChange={(event) => navigate({ sort: parseJobSort(event.target.value) })}
            className={selectClassName}
          >
            {JOB_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
          />
        </div>
      </div>
    </div>
  );
}
