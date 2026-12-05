import { FileText } from "lucide-react";

import { detailCardClassName, iconTileClassName } from "@/components/job-details/styles";

// The stored Adzuna snippet, shown as-is (it is usually cut off with "…").
export function JobDescription({ description }: { description: string | null }) {
  return (
    <section aria-labelledby="job-description-title" className={detailCardClassName}>
      <div className="flex items-center gap-3">
        <span className={`${iconTileClassName} bg-surface-secondary text-text-secondary`}>
          <FileText aria-hidden className="size-4" />
        </span>
        <h2 id="job-description-title" className="text-lg font-semibold text-text-primary">
          Job Description
        </h2>
      </div>
      {description ? (
        <p className="mt-4 text-base leading-7 whitespace-pre-line text-text-primary">{description}</p>
      ) : (
        <p className="mt-4 text-sm text-text-muted">No description was provided for this job.</p>
      )}
    </section>
  );
}
