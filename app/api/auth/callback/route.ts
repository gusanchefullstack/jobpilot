import { NextResponse, type NextRequest } from "next/server";
import { createAuthActions } from "@insforge/sdk/ssr";

import { CODE_VERIFIER_COOKIE } from "@/lib/auth-constants";

function loginWithError(request: NextRequest, error: string) {
  const response = NextResponse.redirect(new URL(`/login?error=${error}`, request.url));
  response.cookies.delete(CODE_VERIFIER_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("insforge_code");
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError || !code) {
    if (oauthError) console.warn("OAuth callback failed", { error: oauthError });
    return loginWithError(request, "oauth_failed");
  }

  const codeVerifier = request.cookies.get(CODE_VERIFIER_COOKIE)?.value;
  if (!codeVerifier) return loginWithError(request, "missing_verifier");

  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  const auth = createAuthActions({
    requestCookies: request.cookies,
    responseCookies: response.cookies,
  });

  const { data, error } = await auth.exchangeOAuthCode(code, codeVerifier);
  if (error || !data?.user) {
    console.error("OAuth code exchange failed", { error: error?.message });
    return loginWithError(request, "exchange_failed");
  }

  response.cookies.delete(CODE_VERIFIER_COOKIE);
  return response;
}
