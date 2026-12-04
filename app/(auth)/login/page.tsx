import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CircleAlert } from "lucide-react";

import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Footer } from "@/components/layout/Footer";
import { Logo } from "@/components/layout/Logo";
import { Navbar } from "@/components/layout/Navbar";
import { getCurrentUser } from "@/lib/auth";
import { LOGIN_ERRORS, type LoginError } from "@/lib/auth-constants";

export const metadata: Metadata = {
  title: "Sign in — JobPilot",
};

function isLoginError(value: unknown): value is LoginError {
  return typeof value === "string" && value in LOGIN_ERRORS;
}

// Request-time part of the page: sends signed-in visitors on to the dashboard
// and shows any OAuth error from the callback. Verified check (not cookie
// presence) so a stale token can't cause a /login <-> /dashboard loop.
async function LoginStatus({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if (await getCurrentUser()) redirect("/dashboard");

  const { error } = await searchParams;
  if (!isLoginError(error)) return null;

  return (
    <div
      role="alert"
      className="mt-6 flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{LOGIN_ERRORS[error]}</p>
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <Navbar />
      <main className="flex flex-1 items-center justify-center bg-glow px-6 py-20">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <Logo />
            <h1 className="mt-6 text-2xl font-semibold tracking-tight text-text-slate">
              Welcome to JobPilot
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Sign in to find matches, research companies, and track your search.
            </p>
          </div>

          <Suspense fallback={null}>
            <LoginStatus searchParams={searchParams} />
          </Suspense>

          <div className="mt-8">
            <OAuthButtons />
          </div>

          <p className="mt-6 text-center text-xs text-text-muted">
            By continuing, you agree to our Terms &amp; Privacy Policy.
          </p>
        </div>
      </main>
      <div className="border-t border-border">
        <Footer />
      </div>
    </div>
  );
}
