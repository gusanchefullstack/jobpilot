export const OAUTH_PROVIDERS = ["google", "github"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

// httpOnly cookie holding the PKCE verifier between OAuth start and callback.
export const CODE_VERIFIER_COOKIE = "insforge_code_verifier";

export const LOGIN_ERRORS = {
  oauth_failed: "We couldn't start sign-in with that provider. Please try again.",
  missing_verifier: "Your sign-in session expired. Please try again.",
  exchange_failed: "We couldn't finish signing you in. Please try again.",
} as const;
export type LoginError = keyof typeof LOGIN_ERRORS;
