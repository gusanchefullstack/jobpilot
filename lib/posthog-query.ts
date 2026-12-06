import "server-only";

import { cacheLife } from "next/cache";
import { z } from "zod";

import type { ChartPoint } from "@/types";

// Feature 17: read the user's own job_found / company_researched events back from
// PostHog with one HogQL query (POST /api/projects/{id}/query/). Server-only: it uses a
// personal API key (query:read), never the browser project token.

type PostHogQueryConfig = { apiKey: string; projectId: string; host: string };

function readConfig(): PostHogQueryConfig | null {
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY?.trim();
  const projectId = process.env.POSTHOG_PROJECT_ID?.trim();
  const host = process.env.POSTHOG_API_HOST?.trim().replace(/\/+$/, "");
  if (!apiKey || !projectId || !host) return null;
  return { apiKey, projectId, host };
}

/** False → the PostHog charts show "Analytics isn't connected yet". */
export function isPostHogQueryConfigured(): boolean {
  return readConfig() !== null;
}

export type EventSeries = {
  /** job_found per UTC day, last 30 days (oldest → today), zero-filled. */
  jobsFound: ChartPoint[];
  /** company_researched per UTC day, last 7 days (oldest → today), zero-filled. */
  research: ChartPoint[];
};

const JOBS_FOUND_DAYS = 30;
const RESEARCH_DAYS = 7;

// The project timezone is UTC, so toDate(timestamp) is a UTC day. {user_id} is a
// HogQL placeholder: PostHog substitutes it as a constant (never string-spliced).
const EVENT_COUNTS_HOGQL = `
  SELECT event, toString(toDate(timestamp)) AS day, count() AS total
  FROM events
  WHERE event IN ('job_found', 'company_researched')
    AND distinct_id = {user_id}
    AND timestamp >= toStartOfDay(now()) - INTERVAL ${JOBS_FOUND_DAYS - 1} DAY
  GROUP BY event, day
`;

const queryResponseSchema = z.object({
  results: z.array(z.tuple([z.string(), z.string(), z.coerce.number().int().nonnegative()])),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dayKey = (date: Date) => date.toISOString().slice(0, 10);
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

// The last `days` UTC days ending today, oldest first.
function lastDays(now: Date, days: number): Date[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: days }, (_, index) => new Date(today - (days - 1 - index) * 86_400_000));
}

function toSeries(counts: Map<string, number>, days: Date[], label: (date: Date) => string): ChartPoint[] {
  return days.map((date) => ({ label: label(date), value: counts.get(dayKey(date)) ?? 0 }));
}

// Cached per user for ~5 minutes: the query API is slow and rate-limited, and the key
// is a server credential (no cookies), so a per-user entry is safe. Errors are thrown
// (not cached); callers check isPostHogQueryConfigured() first and catch failures.
export async function getEventSeries(userId: string): Promise<EventSeries> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });

  const config = readConfig();
  if (!config) throw new Error("PostHog query API is not configured");
  if (!UUID.test(userId)) throw new Error("Invalid user id for PostHog query");

  const response = await fetch(`${config.host}/api/projects/${encodeURIComponent(config.projectId)}/query/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "jobpilot dashboard event series",
      query: { kind: "HogQLQuery", query: EVENT_COUNTS_HOGQL, values: { user_id: userId } },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    console.error("[lib/posthog-query] query failed", response.status, detail);
    throw new Error(`PostHog query failed with HTTP ${response.status}`);
  }

  const { results } = queryResponseSchema.parse(await response.json());
  const jobsFound = new Map<string, number>();
  const research = new Map<string, number>();
  for (const [event, day, total] of results) {
    (event === "job_found" ? jobsFound : research).set(day, total);
  }

  const now = new Date();
  return {
    jobsFound: toSeries(jobsFound, lastDays(now, JOBS_FOUND_DAYS), (date) => shortDate.format(date)),
    research: toSeries(research, lastDays(now, RESEARCH_DAYS), (date) => weekday.format(date)),
  };
}
