import "server-only";

import { z } from "zod";

import type { JobType } from "@/types";

// Adzuna search client + the pure helpers that turn our inputs and its results
// into DB-ready values (library-docs.md → Adzuna API).

export type AdzunaCountry = "us" | "gb" | "au" | "ca";

const RESULTS_PER_PAGE = 10;
const REQUEST_TIMEOUT_MS = 15_000;

// The live API is looser than its docs (salary_is_predicted arrives as "0"/"1",
// company/location can be missing), so every optional field is lenient.
const adzunaJobSchema = z.object({
  id: z.coerce.string(),
  title: z.string(),
  company: z.object({ display_name: z.string().optional() }).optional(),
  location: z.object({ display_name: z.string().optional() }).optional(),
  description: z.string().optional(),
  redirect_url: z.string(),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  salary_is_predicted: z.union([z.string(), z.number()]).optional(),
  contract_type: z.string().optional(),
  contract_time: z.string().optional(),
  created: z.string().optional(),
});

const adzunaResponseSchema = z.object({
  results: z.array(z.unknown()).default([]),
});

export type AdzunaJob = z.infer<typeof adzunaJobSchema>;

export type ParsedLocation = {
  country: AdzunaCountry;
  /** Sent as Adzuna `where`; empty means omit the parameter. */
  where: string;
  /** "Remote" in the location — moved into the `what` query instead. */
  remote: boolean;
};

const REMOTE_PATTERN = /\bremote\b/gi;

// Whole-word, case-insensitive. Checked in order: country names, then
// state/province codes after a comma, then major cities. Anything else is "us".
const COUNTRY_NAMES: Record<AdzunaCountry, string[]> = {
  us: ["usa", "united states", "united states of america", "america"],
  gb: ["uk", "gb", "united kingdom", "great britain", "britain", "england", "scotland", "wales", "northern ireland"],
  ca: ["canada"],
  au: ["australia"],
};

// Only codes that don't clash with another country's (WA, SA, NT, ACT are skipped).
const REGION_CODES: Record<AdzunaCountry, string[]> = {
  us: [
    "al", "ak", "az", "ar", "ca", "co", "ct", "de", "dc", "fl", "ga", "hi", "id", "il", "in", "ia",
    "ks", "ky", "la", "me", "md", "ma", "mi", "mn", "ms", "mo", "mt", "ne", "nv", "nh", "nj", "nm",
    "ny", "nc", "nd", "oh", "ok", "or", "pa", "ri", "sc", "sd", "tn", "tx", "ut", "vt", "va", "wa",
    "wv", "wi", "wy",
  ],
  gb: [],
  ca: ["on", "bc", "ab", "qc", "mb", "sk", "ns", "nb", "nl", "pe"],
  au: ["nsw", "vic", "qld", "tas"],
};

const CITIES: Record<AdzunaCountry, string[]> = {
  us: [],
  gb: [
    "london", "manchester", "birmingham", "edinburgh", "glasgow", "leeds", "bristol", "liverpool",
    "sheffield", "newcastle", "nottingham", "belfast", "cardiff", "oxford", "brighton", "reading",
  ],
  ca: ["toronto", "vancouver", "montreal", "ottawa", "calgary", "edmonton", "winnipeg", "waterloo", "quebec city", "halifax"],
  au: ["sydney", "melbourne", "brisbane", "perth", "adelaide", "canberra", "hobart", "gold coast"],
};

const COUNTRY_ORDER: AdzunaCountry[] = ["us", "gb", "ca", "au"];

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWord(text: string, word: string): boolean {
  return new RegExp(`\\b${escapeRegExp(word)}\\b`, "i").test(text);
}

function detectCountry(text: string): AdzunaCountry {
  for (const country of COUNTRY_ORDER) {
    if (COUNTRY_NAMES[country].some((name) => containsWord(text, name))) return country;
  }
  const regionCode = text.match(/,\s*([a-z]{2,3})\s*$/i)?.[1]?.toLowerCase();
  if (regionCode) {
    for (const country of COUNTRY_ORDER) {
      if (REGION_CODES[country].includes(regionCode)) return country;
    }
  }
  for (const country of COUNTRY_ORDER) {
    if (CITIES[country].some((city) => containsWord(text, city))) return country;
  }
  return "us";
}

// "Remote, London" → { country: "gb", where: "London", remote: true }
export function parseLocation(input: string): ParsedLocation {
  const remote = /\bremote\b/i.test(input);
  const where = input
    .replace(REMOTE_PATTERN, " ")
    .replace(/\b(or|and)\b/gi, " ")
    .replace(/[\s,/|&()-]+$/g, "")
    .replace(/^[\s,/|&()-]+/g, "")
    .replace(/\s*([,/|&-])\s*([,/|&-]\s*)+/g, "$1 ")
    .replace(/\s{2,}/g, " ")
    .trim();

  const country = detectCountry(where);
  // A bare country name as `where` only matches listings whose location is literally
  // "UK" (6 vs hundreds) — the country endpoint already scopes the search.
  const isCountryOnly = COUNTRY_NAMES[country].includes(where.toLowerCase());
  return { country, where: isCountryOnly ? "" : where, remote };
}

export class AdzunaError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AdzunaError";
  }
}

export function isAdzunaConfigured(): boolean {
  return Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

export async function searchJobs(
  jobTitle: string,
  location: ParsedLocation,
): Promise<AdzunaJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) throw new AdzunaError("ADZUNA_APP_ID / ADZUNA_APP_KEY are not set");

  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    what: location.remote ? `${jobTitle} remote` : jobTitle,
    category: "it-jobs", // always filter to IT jobs
    results_per_page: String(RESULTS_PER_PAGE),
    "content-type": "application/json",
  });
  if (location.where) params.set("where", location.where);

  let response: Response;
  try {
    response = await fetch(
      `https://api.adzuna.com/v1/api/jobs/${location.country}/search/1?${params}`,
      { cache: "no-store", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
  } catch (error) {
    // Never include the URL — it carries app_key
    throw new AdzunaError("Adzuna request failed", { cause: error instanceof Error ? error.name : "unknown" });
  }
  if (!response.ok) throw new AdzunaError(`Adzuna API error: ${response.status}`);

  const body = adzunaResponseSchema.safeParse(await response.json().catch(() => null));
  if (!body.success) throw new AdzunaError("Adzuna returned an unexpected response");

  // Drop malformed listings instead of failing the whole search
  return body.data.results.flatMap((result) => {
    const job = adzunaJobSchema.safeParse(result);
    return job.success ? [job.data] : [];
  });
}

// DB CHECK allows only fulltime | parttime | contract (or null).
// contract_type is "permanent" | "contract"; full/part time lives in contract_time.
export function toJobType(job: AdzunaJob): JobType | null {
  if (job.contract_type === "contract") return "contract";
  if (job.contract_time === "full_time") return "fulltime";
  if (job.contract_time === "part_time") return "parttime";
  return null;
}

const CURRENCY: Record<AdzunaCountry, string> = { us: "$", ca: "$", au: "$", gb: "£" };

// Single value when min ≈ max (predicted salaries), either bound alone, null when neither.
export function formatSalary(job: AdzunaJob, country: AdzunaCountry): string | null {
  const symbol = CURRENCY[country];
  const k = (amount: number) => `${symbol}${Math.round(amount / 1000)}k`;
  const { salary_min: min, salary_max: max } = job;
  if (min == null && max == null) return null;
  if (min == null) return max == null ? null : `Up to ${k(max)}`;
  if (max == null || Math.round(min / 1000) === Math.round(max / 1000)) return k(min);
  return `${k(min)} - ${k(max)}`;
}
