import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";

import { ApplyButton } from "@/components/job-details/ApplyButton";
import { CompanyResearch } from "@/components/job-details/CompanyResearch";
import { JobDescription } from "@/components/job-details/JobDescription";
import { JobHeader } from "@/components/job-details/JobHeader";
import { JobInfoCards } from "@/components/job-details/JobInfoCards";
import { MatchReasoning } from "@/components/job-details/MatchReasoning";
import { SkillsComparison } from "@/components/job-details/SkillsComparison";
import { detailCardClassName } from "@/components/job-details/styles";
import { requireUser } from "@/lib/auth";
import { formatFoundAt, JOB_TYPE_LABELS } from "@/lib/job-display";
import { getJob } from "@/lib/jobs-data";
import { buildJobsHref, parseJobsQuery } from "@/lib/jobs-query";
import { storedDossierSchema } from "@/lib/research-schema";
import type { JobDetail } from "@/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Reads the session and URL data — always render inside <Suspense>.
export async function JobDetails({ params, searchParams }: Props) {
  const user = await requireUser();
  const [{ id }, rawSearchParams] = await Promise.all([params, searchParams]);
  // The list state rides along from the table; parse → build keeps it a /find-jobs link
  const backHref = buildJobsHref(parseJobsQuery(rawSearchParams));
  const now = new Date();

  let job: JobDetail | null;
  try {
    job = await getJob(user.id, id);
  } catch (error) {
    console.error("[job-details/JobDetails]", error);
    return (
      <div role="alert" className={`${detailCardClassName} flex items-start gap-3`}>
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-error" />
        <div>
          <h1 className="text-base font-semibold text-text-primary">We couldn&apos;t load this job</h1>
          <p className="mt-1 text-sm text-text-secondary">Please refresh the page in a moment.</p>
        </div>
      </div>
    );
  }
  if (!job) notFound();

  const scored = job.match_score !== null;
  // jsonb is untrusted at read time — an invalid dossier renders as "no research yet"
  const parsedDossier = storedDossierSchema.safeParse(job.company_research);
  const dossier = parsedDossier.success ? parsedDossier.data : null;
  const researchedLabel = dossier?.researchedAt ? formatFoundAt(dossier.researchedAt, now) : null;

  return (
    <>
      <JobHeader
        title={job.title}
        company={job.company}
        matchScore={job.match_score}
        sourceUrl={job.source_url}
        backHref={backHref}
      />
      <JobInfoCards
        salary={job.salary}
        location={job.location}
        jobType={job.job_type ? JOB_TYPE_LABELS[job.job_type] : null}
        foundAtLabel={formatFoundAt(job.found_at, now)}
        foundAt={job.found_at}
      />
      <MatchReasoning reason={job.match_reason} scored={scored} />
      {scored && <SkillsComparison matchedSkills={job.matched_skills} missingSkills={job.missing_skills} />}
      <JobDescription description={job.description} />
      <CompanyResearch jobId={job.id} company={job.company} dossier={dossier} researchedLabel={researchedLabel} />
      <ApplyButton company={job.company} sourceUrl={job.source_url} />
    </>
  );
}

export function JobDetailsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="h-5 w-28 rounded-md bg-border" />
      <div className={`${detailCardClassName} py-10 text-center`}>
        <p className="text-sm text-text-muted">Loading job…</p>
      </div>
    </div>
  );
}
