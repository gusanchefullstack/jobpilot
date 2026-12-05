// Display helpers for job rows — client-safe, no data access.

import type { JobType } from "@/types";

export type ScoreTone = "strong" | "good" | "weak";

// ui-rules → Match Score Bar: 80–100 green, 60–79 blue, below 60 orange.
// (Separate from MATCH_THRESHOLD, which splits High/Low Match at 70.)
export function scoreTone(score: number): ScoreTone {
  if (score >= 80) return "strong";
  if (score >= 60) return "good";
  return "weak";
}

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  fulltime: "Full-time",
  parttime: "Part-time",
  contract: "Contract",
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// "Just now" · "3 hours ago" · "Yesterday" · "4 days ago" · "Nov 3"
export function formatFoundAt(foundAt: string, now: Date): string {
  const then = new Date(foundAt);
  const elapsed = now.getTime() - then.getTime();
  if (Number.isNaN(elapsed)) return "—";

  if (elapsed < HOUR) return "Just now";
  if (elapsed < DAY) {
    const hours = Math.floor(elapsed / HOUR);
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }
  if (elapsed < 2 * DAY) return "Yesterday";
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)} days ago`;

  return then.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(then.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}
