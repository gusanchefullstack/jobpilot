import Link from "next/link";
import { SearchX } from "lucide-react";

import { JOBS_PATH } from "@/lib/jobs-query";

// Shown when the job doesn't exist, isn't the user's, or the id is malformed.
export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-200 rounded-2xl border border-border bg-surface px-6 py-16 text-center shadow-sm">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
        <SearchX aria-hidden className="size-5 text-text-muted" />
      </span>
      <h1 className="mt-4 text-base font-semibold text-text-primary">Job not found</h1>
      <p className="mt-1 text-sm text-text-muted">This job may have been removed, or the link is wrong.</p>
      <Link
        href={JOBS_PATH}
        className="mt-6 inline-flex items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary"
      >
        Back to Jobs
      </Link>
    </div>
  );
}
