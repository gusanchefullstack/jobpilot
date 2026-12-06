import "server-only";

import { browserbase, Stagehand } from "@browserbasehq/stagehand";

// Browserbase + Stagehand (v4) for company research. One session per research
// run, never in parallel (free plan). Callers must close both handles.

export const BROWSERBASE_SESSION_TIMEOUT_SECONDS = 120;

export function isBrowserbaseConfigured(): boolean {
  return Boolean(process.env.BROWSERBASE_API_KEY && process.env.BROWSERBASE_PROJECT_ID);
}

export type ResearchBrowser = Awaited<ReturnType<typeof browserbase.launch>>;

export async function launchResearchBrowser(): Promise<ResearchBrowser> {
  return browserbase.launch({
    apiKey: process.env.BROWSERBASE_API_KEY ?? "",
    projectId: process.env.BROWSERBASE_PROJECT_ID ?? "",
    // Browserbase ends the session itself after this — a backstop if close() never runs
    api_timeout: BROWSERBASE_SESSION_TIMEOUT_SECONDS,
  });
}

export async function createStagehand(browser: ResearchBrowser): Promise<Stagehand> {
  return Stagehand.create({
    browser,
    model: { modelName: "openai/gpt-4o", apiKey: process.env.OPENAI_API_KEY ?? "" },
    logging: { level: "warn" },
  });
}
