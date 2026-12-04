import { createRefreshAuthRouter } from "@insforge/sdk/ssr";

// Browser client (lib/insforge-client.ts) refreshes the access token here.
export const { POST } = createRefreshAuthRouter();
