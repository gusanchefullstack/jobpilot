import { SeverityNumber } from "@opentelemetry/api-logs";
import { createAuthActions } from "@insforge/sdk/ssr";
import { after, NextResponse, type NextRequest } from "next/server";

import { CODE_VERIFIER_COOKIE } from "@/lib/auth-constants";
import { getPostHogLogger, posthogLogProvider } from "@/instrumentation";

const posthogLogger = getPostHogLogger();

function flushPostHogLogs() {
  after(async () => {
    await posthogLogProvider?.forceFlush().catch(() => {});
  });
}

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
    posthogLogger?.emit({
      body: "oauth_callback_rejected",
      severityNumber: SeverityNumber.WARN,
      attributes: { reason: "oauth_error_or_missing_code" },
    });
    flushPostHogLogs();
    return loginWithError(request, "oauth_failed");
  }

  const codeVerifier = request.cookies.get(CODE_VERIFIER_COOKIE)?.value;
  if (!codeVerifier) {
    posthogLogger?.emit({
      body: "oauth_callback_rejected",
      severityNumber: SeverityNumber.WARN,
      attributes: { reason: "missing_verifier" },
    });
    flushPostHogLogs();
    return loginWithError(request, "missing_verifier");
  }

  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  const auth = createAuthActions({
    requestCookies: request.cookies,
    responseCookies: response.cookies,
  });

  const { data, error } = await auth.exchangeOAuthCode(code, codeVerifier);
  if (error || !data?.user) {
    console.error("OAuth code exchange failed", { error: error?.message });
    posthogLogger?.emit({
      body: "oauth_callback_failed",
      severityNumber: SeverityNumber.ERROR,
      attributes: { step: "code_exchange" },
    });
    flushPostHogLogs();
    return loginWithError(request, "exchange_failed");
  }

  posthogLogger?.emit({
    body: "oauth_callback_completed",
    severityNumber: SeverityNumber.INFO,
    attributes: { destination: "dashboard" },
  });
  flushPostHogLogs();
  response.cookies.delete(CODE_VERIFIER_COOKIE);
  return response;
}
