import Link from "next/link";

import { buildJobsHref, JOBS_PAGE_SIZE, paginationItems, type JobsQuery } from "@/lib/jobs-query";

const buttonClassName =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-3 text-sm font-medium shadow-sm";
const idleClassName = `${buttonClassName} border-border bg-surface text-text-primary hover:bg-surface-secondary`;
const currentClassName = `${buttonClassName} border-accent/30 bg-accent-muted text-accent`;
const disabledClassName = `${buttonClassName} cursor-not-allowed border-border bg-surface text-text-muted`;

type Props = {
  query: JobsQuery;
  page: number;
  pageCount: number;
  total: number;
};

export function JobsPagination({ query, page, pageCount, total }: Props) {
  const from = (page - 1) * JOBS_PAGE_SIZE + 1;
  const to = Math.min(page * JOBS_PAGE_SIZE, total);
  const hrefFor = (target: number) => buildJobsHref({ ...query, page: target });

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-surface-secondary px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-text-secondary">
        Showing <span className="font-semibold text-text-primary">{from}</span> to{" "}
        <span className="font-semibold text-text-primary">{to}</span> of{" "}
        <span className="font-semibold text-text-primary">{total}</span> results
      </p>

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-2">
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className={idleClassName}>
              Previous
            </Link>
          ) : (
            <span aria-disabled="true" className={disabledClassName}>
              Previous
            </span>
          )}

          {paginationItems(page, pageCount).map((item, index) =>
            item === "gap" ? (
              <span key={`gap-${index}`} aria-hidden className="px-1 text-sm text-text-muted">
                …
              </span>
            ) : (
              <Link
                key={item}
                href={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={item === page ? currentClassName : idleClassName}
              >
                {item}
              </Link>
            ),
          )}

          {page < pageCount ? (
            <Link href={hrefFor(page + 1)} className={idleClassName}>
              Next
            </Link>
          ) : (
            <span aria-disabled="true" className={disabledClassName}>
              Next
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
