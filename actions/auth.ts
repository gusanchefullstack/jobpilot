"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthActions } from "@insforge/sdk/ssr";

import {
  CODE_VERIFIER_COOKIE,
  OAUTH_PROVIDERS,
  type OAuthProvider,
} from "@/lib/auth-constants";

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

export async function signInWithProvider(formData: FormData) {
  const provider = formData.get("provider");
  if (!isOAuthProvider(provider)) redirect("/login?error=oauth_failed");

  const cookieStore = await cookies();
  const auth = createAuthActions({ cookies: cookieStore });

  const { data, error } = await auth.signInWithOAuth(provider, {
    redirectTo: new URL("/api/auth/callback", process.env.NEXT_PUBLIC_APP_URL).toString(),
    skipBrowserRedirect: true,
  });

  if (error || !data.url || !data.codeVerifier) {
    console.error("OAuth init failed", { provider, error: error?.message });
    redirect("/login?error=oauth_failed");
  }

  // PKCE verifier — read back by /api/auth/callback, then deleted.
  cookieStore.set(CODE_VERIFIER_COOKIE, data.codeVerifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  redirect(data.url);
}

export async function signOut() {
  const auth = createAuthActions({ cookies: await cookies() });
  const { error } = await auth.signOut();
  if (error) console.error("Sign out failed", { error: error.message });

  redirect("/");
}
