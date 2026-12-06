import Link from "next/link";
import { Building2, ChevronLeft, ExternalLink } from "lucide-react";

import { detailCardClassName } from "@/components/job-details/styles";
import { scoreTone, type ScoreTone } from "@/lib/job-display";

const PILL_TONE_CLASSES: Record<ScoreTone, string> = {
  strong: "bg-success-lightest text-success-foreground",
  good: "bg-info-lightest text-info-foreground",
  weak: "bg-warning/10 text-warning",
};

const pillClassName = "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap";

function MatchScorePill({ score }: { score: number | null }) {
  if (score === null) {
    return <span className={`${pillClassName} bg-surface-tertiary text-text-secondary`}>Not scored</span>;
  }
  return <span className={`${pillClassName} ${PILL_TONE_CLASSES[scoreTone(score)]}`}>{score}% Match Score</span>;
}

type Props = {
  title: string;
  company: string;
  matchScore: number | null;
  sourceUrl: string | null;
  backHref: string;
};

export function JobHeader({ title, company, matchScore, sourceUrl, backHref }: Props) {
  return (
    <>
      <Link
        href={backHref}
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-text-secondary hover:text-accent"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Back to Jobs
      </Link>

      <header className={`${detailCardClassName} flex flex-col gap-4 sm:flex-row sm:items-start`}>
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-secondary">
          <Building2 aria-hidden className="size-6 text-text-secondary" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">{title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base text-text-secondary">{company}</span>
            <span aria-hidden className="size-1 rounded-full bg-text-muted" />
            <MatchScorePill score={matchScore} />
          </div>
        </div>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary"
          >
            <ExternalLink aria-hidden className="size-4" />
            View Job Post
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </header>
    </>
  );
}
