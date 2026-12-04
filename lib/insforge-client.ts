import { createBrowserClient } from "@insforge/sdk/ssr";

// Browser-only client. Reads the browser-readable access-token cookie and
// refreshes through /api/auth/refresh. Auth surface is read-only — sign-in and
// sign-out run on the server via actions/auth.ts.
export const insforge = createBrowserClient();
