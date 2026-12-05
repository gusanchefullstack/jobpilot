import { z } from "zod";

// Schemas for company research (Feature 13): what Stagehand extracts from the
// company's website, GPT-4o's domain lookup, and the dossier GPT-4o writes.

// ---- Stagehand extraction (sent to the model as the target shape) ----

export const PAGE_LINK_KINDS = ["about", "careers", "blog", "engineering", "product", "team", "other"] as const;
export type PageLinkKind = (typeof PAGE_LINK_KINDS)[number];

export const homepageExtractSchema = z.object({
  matchesCompany: z
    .boolean()
    .describe("true only if this website clearly belongs to the named company (not a different company, a parked domain or a directory)"),
  oneLiner: z.string().describe("What the company does in one sentence"),
  productSummary: z.string().describe("What they build/sell and who it's for"),
  signals: z.array(z.string()).describe("Funding, notable customers, scale, mission, recent news"),
  pageLinks: z
    // z.url() (JSON Schema format "uri") makes Stagehand return real hrefs — a plain string gets element ids
    .array(z.object({ url: z.url(), kind: z.enum(PAGE_LINK_KINDS) }))
    .describe("Internal links worth visiting"),
});
export type HomepageExtract = z.infer<typeof homepageExtractSchema>;

export const subPageExtractSchema = z.object({
  keyPoints: z.array(z.string()),
  technologies: z.array(z.string()).describe("Specific languages, frameworks, tools, platforms"),
  valuesOrCulture: z.array(z.string()).describe("Stated values, working style, team norms"),
  notable: z.array(z.string()).describe("Customers, funding, scale, projects, awards"),
});
export type SubPageExtract = z.infer<typeof subPageExtractSchema>;

// ---- GPT-4o domain lookup ----

export const domainLookupSchema = z.object({
  domain: z.string().trim().toLowerCase().nullable().catch(null),
  confident: z.boolean().catch(false),
});

// ---- Dossier (lenient: repair lists, require the core prose) ----

const MAX_ITEMS = 8;
const MAX_ITEM_LENGTH = 400;
const MAX_TECH_ITEMS = 20;
const MAX_TECH_LENGTH = 60;
const MAX_PARAGRAPH_LENGTH = 1500;

function textList(maxItems: number, maxLength: number) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((items) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const item of items) {
        if (typeof item !== "string") continue;
        const text = item.trim().slice(0, maxLength);
        const key = text.toLowerCase();
        if (!text || seen.has(key)) continue;
        seen.add(key);
        out.push(text);
      }
      return out.slice(0, maxItems);
    });
}

const paragraph = z
  .string()
  .trim()
  .min(1)
  .transform((text) => text.slice(0, MAX_PARAGRAPH_LENGTH));

// `sources` and `researchedAt` are set by the server, never taken from the model.
export const dossierSchema = z.object({
  companyOverview: paragraph,
  techStack: textList(MAX_TECH_ITEMS, MAX_TECH_LENGTH),
  culture: textList(MAX_ITEMS, MAX_ITEM_LENGTH),
  whyThisRole: paragraph,
  yourEdge: textList(MAX_ITEMS, MAX_ITEM_LENGTH),
  gapsToAddress: textList(MAX_ITEMS, MAX_ITEM_LENGTH),
  smartQuestions: textList(MAX_ITEMS, MAX_ITEM_LENGTH),
  interviewPrep: textList(MAX_ITEMS, MAX_ITEM_LENGTH),
});
export type DossierContent = z.infer<typeof dossierSchema>;

// What the client reads back from jobs.company_research (older or hand-edited
// rows must never crash the page — anything invalid renders as "no research").
export const storedDossierSchema = dossierSchema.extend({
  sources: z.array(z.string()).catch([]),
  researchedAt: z.string().catch(""),
});

// ---- API contract (client-safe) ----

export const researchRequestSchema = z.object({ jobId: z.string().trim().min(1).max(64) });

export const researchResponseSchema = z.discriminatedUnion("success", [
  z.object({ success: z.literal(true), data: z.object({ researchedAt: z.string() }) }),
  z.object({ success: z.literal(false), error: z.string() }),
]);
