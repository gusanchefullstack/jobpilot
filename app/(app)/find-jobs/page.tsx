import { Suspense } from "react";

import { JobsList, JobsListSkeleton } from "@/components/find-jobs/JobsList";
import { SearchControls } from "@/components/find-jobs/SearchControls";

// The search card is static (part of the prerendered shell); the list reads the
// session + searchParams, so it streams in inside <Suspense>.
export default function Page({ searchParams }: PageProps<"/find-jobs">) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="sr-only">Find Jobs</h1>
      <SearchControls />
      <Suspense fallback={<JobsListSkeleton />}>
        <JobsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
