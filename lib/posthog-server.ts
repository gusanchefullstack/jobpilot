import "server-only";

import { PostHog } from "posthog-node";

// Request-scoped PostHog server client. Always `await client.shutdown()` in the same
// function — with flushAt 1 / flushInterval 0 nothing is batched, and shutdown
// waits for in-flight sends. Returns null when PostHog isn't configured.
export function createPostHogServer(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) return null;

  return new PostHog(token, { host, flushAt: 1, flushInterval: 0 });
}
