import OpenAI from "openai";

import { buildProfileContext } from "@/agent/matcher";
import {
  createStagehand,
  isBrowserbaseConfigured,
  launchResearchBrowser,
  type ResearchBrowser,
} from "@/lib/browserbase";
import { createInsforgeServer } from "@/lib/insforge-server";
import { createPostHogServer } from "@/lib/posthog-server";
import {
  domainLookupSchema,
  dossierSchema,
  homepageExtractSchema,
  subPageExtractSchema,
  type DossierContent,
  type HomepageExtract,
  type PageLinkKind,
  type SubPageExtract,
} from "@/lib/research-schema";
import type { AgentLogLevel, CompanyResearch, JobDetail, Profile } from "@/types";

// Company research (Feature 13). One call = one research attempt for one job:
// find the company homepage → browse it + up to 3 sub-pages in a single
// Browserbase session → GPT-4o writes the dossier → save to jobs.company_research.
// Every browser-side failure degrades to a dossier from the job + profile alone.
// Called only from app/api/agent/research.

type InsforgeServer = Awaited<ReturnType<typeof createInsforgeServer>>;

export type ResearchInput = {
  userId: string;
  job: JobDetail;
  profile: Profile;
};

export type ResearchResult =
  | { success: true; researchedAt: string; usedWebsite: boolean }
  | { success: false; reason: "unavailable" | "failed"; error: string };

// Time budget: the whole run must finish well inside the 300s function limit.
const BROWSE_BUDGET_MS = 115_000; // homepage lookup + browsing; synthesis runs after
const MIN_TIME_FOR_PAGE_MS = 25_000; // don't start a page we can't finish
const NAVIGATION_TIMEOUT_MS = 20_000;
const EXTRACT_TIMEOUT_MS = 35_000;
const FETCH_TIMEOUT_MS = 6_000;
const MAX_SUB_PAGES = 3;
const SYNTHESIS_MAX_TOKENS = 1_800;

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

// Job boards / applicant-tracking hosts: a redirect landing here says nothing about the employer's domain.
const NON_EMPLOYER_HOSTS = [
  "adzuna",
  "greenhouse.io",
  "lever.co",
  "myworkdayjobs.com",
  "workday.com",
  "icims.com",
  "smartrecruiters.com",
  "ashbyhq.com",
  "linkedin.com",
  "indeed.com",
  "glassdoor.",
  "ziprecruiter.com",
  "jobvite.com",
  "bamboohr.com",
  "workable.com",
  "recruitee.com",
  "breezy.hr",
  "applytojob.com",
  "taleo.net",
  "successfactors.",
  "dice.com",
  "monster.",
  "totaljobs.com",
  "reed.co.uk",
  "seek.com",
];

// Sub-page preference: understand the company first, careers last.
const LINK_PRIORITY: Record<PageLinkKind, number> = {
  about: 0,
  engineering: 1,
  blog: 2,
  product: 3,
  team: 4,
  careers: 5,
  other: 6,
};

// ---------------------------------------------------------------- logging

async function writeLog(
  insforge: InsforgeServer,
  entry: { userId: string; jobId: string; level: AgentLogLevel; message: string },
): Promise<void> {
  const { error } = await insforge.database.from("agent_logs").insert([
    { user_id: entry.userId, job_id: entry.jobId, run_id: null, level: entry.level, message: entry.message },
  ]);
  // A missing log line must never fail the research
  if (error) console.error("[agent/research] agent_logs insert failed", error.message);
}

// ---------------------------------------------------------------- homepage discovery

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

// jobs.stripe.com → stripe.com · careers.acme.co.uk → acme.co.uk
export function rootDomain(host: string): string {
  const labels = host.replace(/^www\./, "").split(".").filter(Boolean);
  if (labels.length <= 2) return labels.join(".");
  const secondLevel = labels[labels.length - 2];
  const tld = labels[labels.length - 1];
  const keep = tld.length === 2 && ["co", "com", "org", "net", "ac", "gov", "edu"].includes(secondLevel) ? 3 : 2;
  return labels.slice(-keep).join(".");
}

function isEmployerHost(host: string): boolean {
  return !NON_EMPLOYER_HOSTS.some((blocked) => host.includes(blocked));
}

async function fetchWithTimeout(url: string): Promise<Response> {
  return fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": BROWSER_USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
}

// A domain "answers" if it returns any HTTP response short of a server error
// (403/429 are bot walls on real sites). Returns the final origin after redirects.
async function liveOrigin(domain: string): Promise<string | null> {
  try {
    const response = await fetchWithTimeout(`https://${domain}`);
    await response.body?.cancel();
    if (response.status >= 500) return null;
    const host = hostOf(response.url);
    return host && isEmployerHost(host) ? `https://${host}` : null;
  } catch {
    return null;
  }
}

async function domainFromRedirect(sourceUrl: string | null): Promise<string | null> {
  if (!sourceUrl) return null;
  try {
    const response = await fetchWithTimeout(sourceUrl);
    await response.body?.cancel();
    const host = hostOf(response.url);
    return response.ok && host && isEmployerHost(host) ? rootDomain(host) : null;
  } catch {
    return null;
  }
}

async function domainFromModel(openai: OpenAI, job: JobDetail): Promise<string | null> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    temperature: 0,
    max_completion_tokens: 60,
    messages: [
      {
        role: "system",
        content:
          'You identify a company\'s official website domain. Return ONLY JSON: {"domain": string | null, "confident": boolean}. domain is the bare registrable domain (e.g. "stripe.com"), no scheme or path. If you do not clearly recognise this exact company, return {"domain": null, "confident": false}. Never guess from the name alone. Recruiting agencies posting on behalf of a client: return the agency\'s own domain.',
      },
      {
        role: "user",
        content: `Company: ${job.company}\nJob title: ${job.title}\nLocation: ${job.location ?? "Not stated"}\nPosting snippet: ${(job.description ?? "").slice(0, 500)}`,
      },
    ],
  });
  const parsed = domainLookupSchema.safeParse(JSON.parse(response.choices[0]?.message.content ?? "{}"));
  if (!parsed.success || !parsed.data.confident || !parsed.data.domain) return null;
  const domain = parsed.data.domain.replace(/^https?:\/\//, "").split("/")[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) ? domain : null;
}

const LEGAL_SUFFIXES = /\b(inc|llc|ltd|limited|corp|corporation|company|co|plc|gmbh|group|holdings|technologies|technology)\b\.?/g;

function domainFromName(company: string): string | null {
  const slug = company.toLowerCase().replace(LEGAL_SUFFIXES, "").replace(/[^a-z0-9]/g, "");
  return slug.length >= 2 ? `${slug}.com` : null;
}

// redirect → GPT-4o lookup → name guess; each candidate must answer before we browse it.
async function findCompanyHomepage(openai: OpenAI, job: JobDetail): Promise<string | null> {
  const fromRedirect = await domainFromRedirect(job.source_url);
  if (fromRedirect) {
    const origin = await liveOrigin(fromRedirect);
    if (origin) return origin;
  }

  try {
    const fromModel = await domainFromModel(openai, job);
    if (fromModel) {
      const origin = await liveOrigin(fromModel);
      if (origin) return origin;
    }
  } catch (error) {
    console.error("[agent/research] domain lookup failed", error);
  }

  const fromName = domainFromName(job.company);
  return fromName ? liveOrigin(fromName) : null;
}

// ---------------------------------------------------------------- browsing

type WebsiteResearch = {
  homepage: Omit<HomepageExtract, "pageLinks" | "matchesCompany">;
  pages: (SubPageExtract & { url: string })[];
  sources: string[];
};

type BrowseOutcome = { research: WebsiteResearch | null; note: string | null };

function pickSubPages(links: HomepageExtract["pageLinks"], homepageUrl: string): string[] {
  const home = new URL(homepageUrl);
  const homeRoot = rootDomain(home.hostname);
  const seen = new Set<string>([home.origin + home.pathname.replace(/\/$/, "")]);
  const candidates: { url: string; priority: number }[] = [];

  for (const link of links) {
    // Only real links: absolute http(s) URLs or site-relative paths
    if (!/^(https?:\/\/|\/)/i.test(link.url)) continue;
    let url: URL;
    try {
      url = new URL(link.url, home);
    } catch {
      continue;
    }
    if (!["http:", "https:"].includes(url.protocol) || rootDomain(url.hostname) !== homeRoot) continue;
    url.hash = "";
    const key = url.origin + url.pathname.replace(/\/$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ url: url.toString(), priority: LINK_PRIORITY[link.kind] });
  }

  return candidates
    .sort((a, b) => a.priority - b.priority)
    .slice(0, MAX_SUB_PAGES)
    .map((candidate) => candidate.url);
}

async function browseCompany(homepageUrl: string, company: string, deadline: number): Promise<BrowseOutcome> {
  let browser: ResearchBrowser | null = null;
  let stagehand: Awaited<ReturnType<typeof createStagehand>> | null = null;
  try {
    browser = await launchResearchBrowser();
    stagehand = await createStagehand(browser);
    const [page] = await browser.context.pages();
    const remaining = () => deadline - Date.now();

    await page.goto(homepageUrl, { waitUntil: "domcontentloaded", timeout: NAVIGATION_TIMEOUT_MS });
    const { data: homepage } = await stagehand.extract(
      `This is meant to be the homepage of the company "${company}". First decide whether it really is that company's own website. Capture what the company actually does, who it's for, and any concrete signals (funding, customers, scale, mission, recent launches). Then find the internal links most worth visiting to research them as an employer.`,
      homepageExtractSchema,
      { timeout: Math.min(EXTRACT_TIMEOUT_MS, Math.max(5_000, remaining())) },
    );

    if (!homepage.matchesCompany) {
      return { research: null, note: `${homepageUrl} doesn't look like ${company}'s website` };
    }
    if (!homepage.oneLiner.trim() && !homepage.productSummary.trim()) {
      return { research: null, note: `${homepageUrl} had no usable content` };
    }

    const research: WebsiteResearch = {
      homepage: { oneLiner: homepage.oneLiner, productSummary: homepage.productSummary, signals: homepage.signals },
      pages: [],
      sources: [homepageUrl],
    };

    for (const url of pickSubPages(homepage.pageLinks, homepageUrl)) {
      if (remaining() < MIN_TIME_FOR_PAGE_MS) break;
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: NAVIGATION_TIMEOUT_MS });
        const { data } = await stagehand.extract(
          "Extract substance that helps a candidate understand this company before applying: what they do, their values and how they work, the specific technologies and tools they use, notable projects or customers, and how the team operates. Ignore nav, footers, cookie banners, and generic marketing copy.",
          subPageExtractSchema,
          { timeout: Math.min(EXTRACT_TIMEOUT_MS, remaining() - 5_000) },
        );
        research.pages.push({ ...data, url });
        research.sources.push(url);
      } catch (error) {
        console.error("[agent/research] sub-page failed", url, error);
      }
    }
    return { research, note: null };
  } catch (error) {
    console.error("[agent/research] browsing failed", error);
    return { research: null, note: `couldn't browse ${homepageUrl}` };
  } finally {
    await stagehand?.close().catch((error: unknown) => console.error("[agent/research] stagehand close", error));
    await browser?.close().catch((error: unknown) => console.error("[agent/research] browser close", error));
  }
}

// ---------------------------------------------------------------- synthesis

const SYNTHESIS_PROMPT = `You are a sharp career strategist preparing a candidate to apply for a specific role.
You are given (a) research collected from the company's own website, (b) the job posting,
and (c) the candidate's profile. Produce a concise, concrete briefing that gives this
specific candidate an edge for this specific role.

Rules:
- Ground every company claim in the provided research or job posting. Never invent
  funding, customers, headcount, or facts. If research was thin, infer carefully from
  the job posting and say what's inferred.
- Be specific to THIS candidate. Connect their actual skills and past work to this
  company's stack, product, and values. No generic advice that would apply to anyone.
- Turn the candidate's missing skills into a strategy: how to frame the gap honestly
  and what adjacent experience to lean on.
- Talking points and questions must reference real things from the research, the kind
  of detail that signals the candidate did their homework.
- Keep every item tight: one or two sentences. No fluff.

Return ONLY valid JSON:
{
  "companyOverview": string,   // one paragraph
  "techStack": string[],       // technologies the company uses, ONLY as named in the research or job posting; short names. Never list the candidate's skills here. Empty array if none are named
  "culture": string[],         // values and working style
  "whyThisRole": string,       // one paragraph: why this role likely exists
  "yourEdge": string[],        // specific links between THIS candidate and this role
  "gapsToAddress": string[],   // missing skills reframed as strategy
  "smartQuestions": string[],  // questions to ask that show real research
  "interviewPrep": string[]    // topics to prepare for this role
}`;

function workHistory(profile: Profile): string {
  return profile.work_experience
    .filter((role) => role.title || role.company)
    .map((role) => {
      const when = [role.startDate, role.isCurrent ? "present" : role.endDate].filter(Boolean).join(" – ");
      const header = [role.title, role.company].filter(Boolean).join(" at ");
      const details = role.responsibilities?.trim().slice(0, 600);
      return `- ${header}${when ? ` (${when})` : ""}${details ? `: ${details}` : ""}`;
    })
    .join("\n");
}

async function synthesizeDossier(
  openai: OpenAI,
  job: JobDetail,
  profile: Profile,
  research: WebsiteResearch | null,
): Promise<DossierContent> {
  const companyResearch = research
    ? JSON.stringify({ homepage: research.homepage, pages: research.pages })
    : "None — the company's website couldn't be researched. Work from the job posting only, and say what's inferred.";

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    temperature: 0.4,
    max_completion_tokens: SYNTHESIS_MAX_TOKENS,
    messages: [
      { role: "system", content: SYNTHESIS_PROMPT },
      {
        role: "user",
        content: `COMPANY RESEARCH (from their website):\n${companyResearch}\n\nJOB POSTING:\nTitle: ${job.title}\nCompany: ${job.company}\nLocation: ${job.location ?? "Not stated"}\nDescription: ${job.description ?? "Not provided"}\nMatched skills (already computed): ${job.matched_skills.join(", ") || "none"}\nMissing skills (already computed): ${job.missing_skills.join(", ") || "none"}\n\nCANDIDATE PROFILE:\n${buildProfileContext(profile)}\nWork history:\n${workHistory(profile) || "Not provided"}`,
      },
    ],
  });

  const choice = response.choices[0];
  if (choice?.finish_reason === "length") throw new Error("GPT-4o dossier was truncated");
  return dossierSchema.parse(JSON.parse(choice?.message.content ?? ""));
}

// ---------------------------------------------------------------- run

export async function researchCompany(input: ResearchInput): Promise<ResearchResult> {
  const { userId, job, profile } = input;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey || !isBrowserbaseConfigured()) {
    return { success: false, reason: "unavailable", error: "OPENAI_API_KEY or Browserbase keys are not set" };
  }

  const insforge = await createInsforgeServer();
  const openai = new OpenAI({ apiKey: openaiKey });
  const log = (level: AgentLogLevel, message: string) => writeLog(insforge, { userId, jobId: job.id, level, message });
  const deadline = Date.now() + BROWSE_BUDGET_MS;

  await log("info", `Researching ${job.company}.`);

  try {
    // 1–2. Website research — any failure here degrades to job + profile only
    let research: WebsiteResearch | null = null;
    const homepageUrl = await findCompanyHomepage(openai, job);
    if (!homepageUrl) {
      await log("warning", `Couldn't find ${job.company}'s website — using the job posting and your profile.`);
    } else {
      const outcome = await browseCompany(homepageUrl, job.company, deadline);
      research = outcome.research;
      if (!research) {
        await log("warning", `Website research skipped: ${outcome.note} — using the job posting and your profile.`);
      }
    }

    // 3. Synthesis — a failure here is a real error (nothing is saved)
    const content = await synthesizeDossier(openai, job, profile, research);
    const researchedAt = new Date().toISOString();
    const dossier: CompanyResearch = { ...content, sources: research?.sources ?? [], researchedAt };

    const { error: saveError } = await insforge.database
      .from("jobs")
      .update({ company_research: dossier })
      .eq("id", job.id)
      .eq("user_id", userId);
    if (saveError) throw new Error(`jobs update failed: ${saveError.message}`);

    const pages = research?.sources.length ?? 0;
    await log(
      "success",
      pages > 0
        ? `Built a dossier on ${job.company} from ${pages} ${pages === 1 ? "page" : "pages"} of their website.`
        : `Built a dossier on ${job.company} from the job posting and your profile.`,
    );

    const posthog = createPostHogServer();
    if (posthog) {
      posthog.capture({
        distinctId: userId,
        event: "company_researched",
        properties: { userId, jobId: job.id, company: job.company, usedWebsite: pages > 0 },
      });
      await posthog.shutdown().catch((error: unknown) => {
        console.error("[agent/research] PostHog shutdown failed", error);
      });
    }

    return { success: true, researchedAt, usedWebsite: pages > 0 };
  } catch (error) {
    await log("error", `Research on ${job.company} failed.`);
    return { success: false, reason: "failed", error: String(error) };
  }
}
