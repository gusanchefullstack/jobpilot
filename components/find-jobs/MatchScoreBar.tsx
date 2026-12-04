import { scoreTone, type ScoreTone } from "@/lib/job-display";

const FILL_CLASS: Record<ScoreTone, string> = {
  strong: "bg-success",
  good: "bg-info",
  weak: "bg-warning",
};

type Props = {
  score: number | null;
};

// ui-rules → Match Score Bar: 4px pill, border-coloured track, fill by score band.
export function MatchScoreBar({ score }: Props) {
  if (score === null) {
    return <span className="text-sm text-text-muted">Not scored</span>;
  }

  const value = Math.min(100, Math.max(0, Math.round(score)));

  return (
    <div className="flex items-center gap-3">
      <div
        role="meter"
        aria-label="Match score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-1 w-24 overflow-hidden rounded-full bg-border"
      >
        <div className={`h-full rounded-full ${FILL_CLASS[scoreTone(value)]}`} style={{ width: `${value}%` }} />
      </div>
      <span className="w-10 text-sm font-semibold text-text-primary tabular-nums">{value}%</span>
    </div>
  );
}
