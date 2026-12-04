import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_ACCESS_TOKEN_COOKIE } from "@insforge/sdk/ssr";

import { createInsforgeServer } from "@/lib/insforge-server";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
};

// Data Access Layer for the signed-in user. Reads cookies, so with Cache
// Components every caller must render inside a <Suspense> boundary.
// Deduplicated per request via React cache().
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  if (!cookieStore.get(DEFAULT_ACCESS_TOKEN_COOKIE)?.value) return null;

  // The SDK reads Date.now() (token expiry). With partialPrefetching, cookies()
  // can resolve during a runtime prerender, so mark the rest as request-time IO.
  await io();

  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.auth.getCurrentUser();
  if (error || !data?.user) return null;

  const { id, email, profile } = data.user;
  return { id, email, name: profile?.name ?? null };
});

// Use in every protected page, Server Action, and Route Handler — close to the
// data. proxy.ts is only an optimistic cookie-presence guard.
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
