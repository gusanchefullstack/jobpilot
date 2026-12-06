import Link from "next/link";
import { Briefcase, SearchX } from "lucide-react";

import { JOBS_PATH } from "@/lib/jobs-query";

type Props = {
  // "no-jobs": the user has never saved a job. "no-matches": filters hide every job.
  variant: "no-jobs" | "no-matches";
};

export function JobsEmptyState({ variant }: Props) {
  const Icon = variant === "no-jobs" ? Briefcase : SearchX;

  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
        <Icon aria-hidden className="size-5 text-text-muted" />
      </span>
      <p className="mt-4 text-sm text-text-muted">
        {variant === "no-jobs"
          ? "No jobs yet. Search above to find roles matched to your profile."
          : "No jobs match these filters."}
      </p>
      {variant === "no-matches" && (
        <Link
          href={JOBS_PATH}
          scroll={false}
          className="mt-4 inline-flex items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary"
        >
          Clear filters
        </Link>
      )}
    </div>
  );
}
