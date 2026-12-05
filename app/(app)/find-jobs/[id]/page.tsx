import { Suspense } from "react";

import { JobDetails, JobDetailsSkeleton } from "@/components/job-details/JobDetails";

// The job (and the session) are read inside <Suspense>; the column is the static shell.
export default function Page({ params, searchParams }: PageProps<"/find-jobs/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-200 flex-col gap-6">
      <Suspense fallback={<JobDetailsSkeleton />}>
        <JobDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
