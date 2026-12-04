import { cookies } from "next/headers";
import { createServerClient } from "@insforge/sdk/ssr";

// Per-request server client authenticated with the user's access-token cookie.
export const createInsforgeServer = async () =>
  createServerClient({ cookies: await cookies() });
